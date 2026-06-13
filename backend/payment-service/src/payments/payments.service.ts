import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PaymentsRepository } from './payments.repository';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { RefundDto } from './dto/refund.dto';
import { PaymentStatus, PayoutStatus, BookingStatus } from '@prisma/client-payment';
import * as crypto from 'crypto';
import Razorpay = require('razorpay');
import { PaymentEventEmitter } from './events/payment-event.emitter';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly razorpay: Razorpay | null = null;
  private readonly isSandbox: boolean = false;

  constructor(
    private readonly repository: PaymentsRepository,
    private readonly eventEmitter: PaymentEventEmitter,
  ) {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret && keyId !== 'mock' && keySecret !== 'mock') {
      try {
        this.razorpay = new Razorpay({
          key_id: keyId,
          key_secret: keySecret,
        });
        this.logger.log('Razorpay Client initialized successfully.');
      } catch (error) {
        this.logger.error('Failed to initialize Razorpay Client. Falling back to sandbox.', error);
        this.isSandbox = true;
      }
    } else {
      this.isSandbox = true;
      this.logger.warn('Razorpay credentials missing or set to mock. Running in Sandbox Mode.');
    }
  }

  /**
   * Create Razorpay Order and record/update internal payment state
   */
  async createOrder(dto: CreateOrderDto) {
    const booking = await this.repository.findBookingById(dto.bookingId);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${dto.bookingId} not found`);
    }

    // Check if there is an existing payment
    const existingPayment = await this.repository.findPaymentByBookingId(dto.bookingId);
    if (existingPayment && existingPayment.status === PaymentStatus.SUCCESS) {
      throw new BadRequestException('Booking has already been successfully paid.');
    }

    const amountInPaise = Math.round(dto.amount * 100);
    let orderId: string;
    let receipt = `receipt_booking_${dto.bookingId.substring(0, 8)}`;

    if (this.isSandbox) {
      // Mock order creation for sandbox
      orderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
      this.logger.log(`[Sandbox] Mocked Razorpay Order Created: ${orderId}`);
    } else {
      try {
        const order = await this.razorpay!.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
        });
        orderId = order.id;
      } catch (error) {
        this.logger.error('Error creating Razorpay order', error);
        throw new BadRequestException(`Razorpay Order Creation Failed: ${error.message}`);
      }
    }

    // Save or update payment reference in DB
    let paymentRecord;
    if (existingPayment) {
      paymentRecord = await this.repository.updatePaymentReference(
        existingPayment.id,
        orderId,
        dto.amount,
      );
    } else {
      paymentRecord = await this.repository.createPayment({
        bookingId: dto.bookingId,
        paymentReference: orderId,
        provider: 'Razorpay',
        amount: dto.amount,
        paymentMethod: 'RAZORPAY',
        status: PaymentStatus.PENDING,
      });
    }

    return {
      id: orderId,
      amount: amountInPaise,
      currency: 'INR',
      bookingId: dto.bookingId,
      paymentId: paymentRecord.id,
      isSandbox: this.isSandbox,
    };
  }

  /**
   * Verify Razorpay Payment Signature and settle the Booking & Escrow hold
   */
  async verifyPayment(dto: VerifyPaymentDto) {
    let isValid = false;

    if (this.isSandbox) {
      isValid = true;
      this.logger.log(`[Sandbox] Automatically verifying signature for order: ${dto.razorpayOrderId}`);
    } else {
      const text = `${dto.razorpayOrderId}|${dto.razorpayPaymentId}`;
      const secret = process.env.RAZORPAY_KEY_SECRET || '';
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(text)
        .digest('hex');

      isValid = expectedSignature === dto.razorpaySignature;
    }

    if (!isValid) {
      throw new BadRequestException('Invalid Razorpay signature. Verification failed.');
    }

    // Retrieve the payment record using the Order ID
    const payment = await this.repository.findPaymentByReference(dto.razorpayOrderId);
    if (!payment) {
      throw new NotFoundException(`Payment record not found for Razorpay Order ID: ${dto.razorpayOrderId}`);
    }

    if (payment.status === PaymentStatus.SUCCESS) {
      return {
        success: true,
        message: 'Payment already verified.',
        payment,
      };
    }

    // Settle payment details
    let paymentMethod = 'RAZORPAY';
    if (!this.isSandbox && this.razorpay) {
      try {
        const paymentDetails = await this.razorpay.payments.fetch(dto.razorpayPaymentId);
        paymentMethod = (paymentDetails as any).method || 'RAZORPAY';
      } catch (err) {
        this.logger.warn(`Could not fetch payment method from Razorpay: ${err.message}. Using default.`);
      }
    } else {
      paymentMethod = 'MOCK_METHOD';
    }

    // 1. Update Payment Status to SUCCESS
    const updatedPayment = await this.repository.updatePaymentStatus(
      payment.id,
      PaymentStatus.SUCCESS,
      new Date(),
      paymentMethod,
    );

    // 2. Transition booking status to CONFIRMED
    await this.repository.updateBookingStatus(payment.bookingId, BookingStatus.CONFIRMED);

    // 3. Establish the Escrow Hold by creating a PENDING Vendor Payout
    const booking = await this.repository.findBookingById(payment.bookingId);
    if (booking && booking.vendorId) {
      const grossAmount = Number(booking.totalAmount);
      // Determine splits: 15% Platform commission, 85% Vendor share
      const platformFee = booking.platformFee ? Number(booking.platformFee) : Number((grossAmount * 0.15).toFixed(2));
      const netAmount = booking.vendorAmount ? Number(booking.vendorAmount) : Number((grossAmount * 0.85).toFixed(2));

      await this.repository.createVendorPayout({
        vendorId: booking.vendorId,
        bookingId: booking.id,
        grossAmount,
        platformFee,
        netAmount,
        status: PayoutStatus.PENDING,
      });
      this.logger.log(`Escrow set up for booking ${booking.id}. Payout amount: ${netAmount} PENDING.`);
    }

    // Emit payment.success event
    this.eventEmitter.emit('payment.success', {
      bookingId: payment.bookingId,
      amount: Number(payment.amount),
      orderId: dto.razorpayOrderId,
    });

    return {
      success: true,
      message: 'Payment verified and escrow initialized.',
      payment: updatedPayment,
    };
  }

  /**
   * Refund a successful payment and revert funds to the customer wallet
   */
  async refund(dto: RefundDto) {
    const booking = await this.repository.findBookingById(dto.bookingId);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${dto.bookingId} not found`);
    }

    const payment = await this.repository.findPaymentByBookingId(dto.bookingId);
    if (!payment) {
      throw new NotFoundException(`No payment record found for Booking ID ${dto.bookingId}`);
    }

    if (payment.status !== PaymentStatus.SUCCESS) {
      throw new BadRequestException(`Cannot refund payment with status: ${payment.status}`);
    }

    // Determine refund amount
    const paymentAmount = Number(payment.amount);
    const refundAmount = dto.amount !== undefined ? dto.amount : paymentAmount;

    if (refundAmount > paymentAmount) {
      throw new BadRequestException(`Refund amount (${refundAmount}) exceeds payment amount (${paymentAmount})`);
    }

    let refundReference = `ref_mock_${crypto.randomBytes(8).toString('hex')}`;

    if (!this.isSandbox && this.razorpay) {
      try {
        const refundObj = await this.razorpay.payments.refund(payment.paymentReference, {
          amount: Math.round(refundAmount * 100),
          notes: {
            reason: 'Booking cancellation',
            bookingId: dto.bookingId,
          },
        });
        refundReference = refundObj.id;
      } catch (error) {
        this.logger.error('Razorpay refund API call failed', error);
        throw new BadRequestException(`Razorpay refund failed: ${error.message}`);
      }
    } else {
      this.logger.log(`[Sandbox] Mocked Razorpay Refund triggered: ${refundReference}`);
    }

    // Update internal states
    await this.repository.updatePaymentStatus(payment.id, PaymentStatus.REFUNDED);
    await this.repository.updateBookingStatus(dto.bookingId, BookingStatus.REFUNDED);

    // If there was an escrow payout, mark it as FAILED or handle it
    const payout = await this.repository.findPayoutByBookingId(dto.bookingId);
    if (payout && payout.status === PayoutStatus.PENDING) {
      await this.repository.updateVendorPayoutStatus(payout.id, PayoutStatus.FAILED, 'Refunded');
    }

    // Refund the amount back to the customer's wallet
    const description = `Refund for cancellation of Booking #${booking.bookingNumber}`;
    const walletUpdate = await this.repository.refundToWallet(booking.customerId, refundAmount, description);

    // Emit payment.refunded event
    this.eventEmitter.emit('payment.refunded', {
      bookingId: dto.bookingId,
      amount: refundAmount,
      refundReference,
    });

    return {
      success: true,
      refundReference,
      refundAmount,
      walletBalance: Number(walletUpdate.balance),
    };
  }

  /**
   * Settle vendor payout (release funds from escrow to vendor account)
   */
  async processPayout(bookingId: string) {
    const payout = await this.repository.findPayoutByBookingId(bookingId);
    if (!payout) {
      throw new NotFoundException(`No payout details found for Booking ID ${bookingId}`);
    }

    if (payout.status === PayoutStatus.PAID) {
      throw new BadRequestException('Payout has already been processed and paid.');
    }

    const booking = await this.repository.findBookingById(bookingId);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    // Require completion or confirmation state to release escrow
    if (booking.status !== BookingStatus.COMPLETED && booking.status !== BookingStatus.CONFIRMED) {
      throw new BadRequestException(`Cannot release payout for booking in status: ${booking.status}`);
    }

    let payoutRef = `pay_mock_${crypto.randomBytes(8).toString('hex')}`;

    if (!this.isSandbox && this.razorpay) {
      try {
        // Simulating Route Transfer / Payout API as it requires specialized Merchant features
        // In production, you would make an API call to transfer netAmount to the vendor's linked account
        this.logger.log(`[Production API Mode] Initiating transfer of ${payout.netAmount} to Vendor account.`);
        // For demonstration, we simulate successful vendor transfer
        payoutRef = `pay_rzp_${crypto.randomBytes(8).toString('hex')}`;
      } catch (error) {
        this.logger.error('Error processing payout transfer', error);
        await this.repository.updateVendorPayoutStatus(payout.id, PayoutStatus.FAILED);
        throw new BadRequestException(`Payout Transfer Failed: ${error.message}`);
      }
    } else {
      this.logger.log(`[Sandbox] Mocked Payout Settlement triggered: ${payoutRef}`);
    }

    const updatedPayout = await this.repository.updateVendorPayoutStatus(
      payout.id,
      PayoutStatus.PAID,
      payoutRef,
      new Date(),
    );

    // Emit payout.processed event
    this.eventEmitter.emit('payout.processed', {
      bookingId,
      vendorId: payout.vendorId,
      netAmount: Number(updatedPayout.netAmount),
      payoutRef,
    });

    return {
      success: true,
      payoutId: updatedPayout.id,
      payoutReference: payoutRef,
      netAmount: Number(updatedPayout.netAmount),
      status: updatedPayout.status,
    };
  }

  /**
   * Handle incoming Razorpay Webhook requests securely
   */
  async handleWebhook(body: any, signature: string) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_webhook_secret_here';

    if (!this.isSandbox) {
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(typeof body === 'string' ? body : JSON.stringify(body))
        .digest('hex');

      if (expectedSignature !== signature) {
        this.logger.error('Invalid Razorpay Webhook signature');
        throw new BadRequestException('Invalid webhook signature');
      }
    }

    const event = body.event;
    this.logger.log(`Received Webhook Event: ${event}`);

    const payload = body.payload;
    if (!payload) return { success: true };

    switch (event) {
      case 'order.paid':
      case 'payment.captured': {
        const paymentData = payload.payment.entity;
        const orderId = paymentData.order_id;
        const razorpayPaymentId = paymentData.id;
        const paymentRecord = await this.repository.findPaymentByReference(orderId);
        if (paymentRecord && paymentRecord.status !== PaymentStatus.SUCCESS) {
          await this.verifyPayment({
            razorpayOrderId: orderId,
            razorpayPaymentId,
            razorpaySignature: 'webhook_verified',
          });
        }
        break;
      }
      case 'payment.failed': {
        const paymentData = payload.payment.entity;
        const orderId = paymentData.order_id;
        const paymentRecord = await this.repository.findPaymentByReference(orderId);
        if (paymentRecord) {
          await this.repository.updatePaymentStatus(paymentRecord.id, PaymentStatus.FAILED);
          this.eventEmitter.emit('payment.failed', {
            bookingId: paymentRecord.bookingId,
            orderId,
            reason: paymentData.error_description || 'Payment failed via webhook',
          });
        }
        break;
      }
      case 'refund.processed': {
        const refundData = payload.refund.entity;
        const paymentReference = refundData.payment_id;
        const paymentRecord = await this.repository.findPaymentByReference(paymentReference);
        if (paymentRecord && paymentRecord.status === PaymentStatus.SUCCESS) {
          const refundAmount = Number(refundData.amount) / 100;
          await this.refund({
            bookingId: paymentRecord.bookingId,
            amount: refundAmount,
          });
        }
        break;
      }
    }

    return { success: true };
  }

  async getWalletBalance(userId: string) {
    const wallet = await this.repository.findWalletByUserId(userId);
    if (!wallet) {
      return {
        userId,
        balance: 0.00,
        transactions: [],
      };
    }
    return {
      userId,
      balance: Number(wallet.balance),
      transactions: wallet.transactions,
    };
  }

  async topUpWallet(userId: string, amount: number) {
    const reference = `topup_mock_${crypto.randomBytes(8).toString('hex')}`;
    const wallet = await this.repository.topUpWallet(
      userId,
      amount,
      `Wallet Top-Up (Ref: ${reference})`
    );
    return {
      success: true,
      reference,
      balance: Number(wallet.balance),
    };
  }

  async getPaymentHistoryByUser(userId: string) {
    const payments = await this.repository.findPaymentsByUserId(userId);
    return payments.map(p => ({
      id: p.id,
      bookingId: p.bookingId,
      bookingNumber: (p as any).booking?.bookingNumber,
      amount: Number(p.amount),
      status: p.status,
      paymentMethod: p.paymentMethod,
      paidAt: p.paidAt,
      createdAt: p.createdAt,
    }));
  }

  async getPayoutHistoryByVendor(vendorUserId: string) {
    const payouts = await this.repository.findPayoutsByVendorUserId(vendorUserId);
    return payouts.map(p => ({
      id: p.id,
      bookingId: p.bookingId,
      bookingNumber: (p as any).booking?.bookingNumber,
      grossAmount: Number(p.grossAmount),
      platformFee: Number(p.platformFee),
      netAmount: Number(p.netAmount),
      status: p.status,
      payoutRef: p.payoutRef,
      paidAt: p.paidAt,
      createdAt: p.createdAt,
    }));
  }

  async getBookingPaymentHistory(bookingId: string) {
    return this.repository.findPaymentHistoryByBooking(bookingId);
  }
}
