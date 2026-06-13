import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from './payments.service';
import { PaymentsRepository } from './payments.repository';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { PaymentStatus, PayoutStatus, BookingStatus } from '@prisma/client-payment';
import { PaymentEventEmitter } from './events/payment-event.emitter';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let repository: jest.Mocked<PaymentsRepository>;
  let eventEmitter: jest.Mocked<PaymentEventEmitter>;

  const mockPaymentsRepository = {
    findBookingById: jest.fn(),
    createPayment: jest.fn(),
    findPaymentByReference: jest.fn(),
    findPaymentByBookingId: jest.fn(),
    updatePaymentStatus: jest.fn(),
    updateBookingStatus: jest.fn(),
    createVendorPayout: jest.fn(),
    updateVendorPayoutStatus: jest.fn(),
    findPayoutByBookingId: jest.fn(),
    refundToWallet: jest.fn(),
    updatePaymentReference: jest.fn(),
    findWalletByUserId: jest.fn(),
    topUpWallet: jest.fn(),
    findPaymentsByUserId: jest.fn(),
    findPayoutsByVendorUserId: jest.fn(),
    findPaymentHistoryByBooking: jest.fn(),
  };

  const mockEventEmitter = {
    emit: jest.fn(),
    on: jest.fn(),
  };

  beforeEach(async () => {
    // Clear mocks before each run
    jest.clearAllMocks();

    // Set mock environment variables
    process.env.RAZORPAY_KEY_ID = 'mock';
    process.env.RAZORPAY_KEY_SECRET = 'mock';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PaymentsRepository,
          useValue: mockPaymentsRepository,
        },
        {
          provide: PaymentEventEmitter,
          useValue: mockEventEmitter,
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    repository = module.get(PaymentsRepository);
    eventEmitter = module.get(PaymentEventEmitter);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createOrder', () => {
    const createOrderDto = {
      bookingId: 'booking-uuid',
      amount: 1000,
    };

    it('should throw NotFoundException if booking does not exist', async () => {
      repository.findBookingById.mockResolvedValue(null);

      await expect(service.createOrder(createOrderDto)).rejects.toThrow(
        NotFoundException,
      );
      expect(repository.findBookingById).toHaveBeenCalledWith('booking-uuid');
    });

    it('should throw BadRequestException if payment is already successful', async () => {
      repository.findBookingById.mockResolvedValue({ id: 'booking-uuid' } as any);
      repository.findPaymentByBookingId.mockResolvedValue({
        id: 'payment-uuid',
        status: PaymentStatus.SUCCESS,
      } as any);

      await expect(service.createOrder(createOrderDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should create new payment when booking is valid and no payment exists', async () => {
      repository.findBookingById.mockResolvedValue({ id: 'booking-uuid' } as any);
      repository.findPaymentByBookingId.mockResolvedValue(null);
      repository.createPayment.mockResolvedValue({
        id: 'new-payment-uuid',
        paymentReference: 'order_mock_123',
      } as any);

      const result = await service.createOrder(createOrderDto);

      expect(result).toBeDefined();
      expect(result.bookingId).toBe('booking-uuid');
      expect(result.id).toContain('order_mock_');
      expect(repository.createPayment).toHaveBeenCalled();
    });

    it('should update payment reference if a pending payment already exists', async () => {
      repository.findBookingById.mockResolvedValue({ id: 'booking-uuid' } as any);
      repository.findPaymentByBookingId.mockResolvedValue({
        id: 'pending-payment-uuid',
        status: PaymentStatus.PENDING,
      } as any);
      repository.updatePaymentReference.mockResolvedValue({
        id: 'pending-payment-uuid',
        paymentReference: 'order_mock_456',
      } as any);

      const result = await service.createOrder(createOrderDto);

      expect(result).toBeDefined();
      expect(result.id).toContain('order_mock_');
      expect(repository.updatePaymentReference).toHaveBeenCalledWith(
        'pending-payment-uuid',
        expect.stringContaining('order_mock_'),
        1000,
      );
    });
  });

  describe('verifyPayment', () => {
    const verifyDto = {
      razorpayOrderId: 'order_mock_123',
      razorpayPaymentId: 'pay_123',
      razorpaySignature: 'signature_123',
    };

    it('should throw NotFoundException if payment record is not found', async () => {
      repository.findPaymentByReference.mockResolvedValue(null);

      await expect(service.verifyPayment(verifyDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return already verified if payment status is SUCCESS', async () => {
      repository.findPaymentByReference.mockResolvedValue({
        id: 'payment-uuid',
        status: PaymentStatus.SUCCESS,
      } as any);

      const result = await service.verifyPayment(verifyDto);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Payment already verified.');
    });

    it('should verify signature, update status to success, set booking to CONFIRMED and create vendor payout', async () => {
      repository.findPaymentByReference.mockResolvedValue({
        id: 'payment-uuid',
        bookingId: 'booking-uuid',
        status: PaymentStatus.PENDING,
      } as any);
      repository.updatePaymentStatus.mockResolvedValue({
        id: 'payment-uuid',
        status: PaymentStatus.SUCCESS,
      } as any);
      repository.findBookingById.mockResolvedValue({
        id: 'booking-uuid',
        vendorId: 'vendor-uuid',
        totalAmount: 1000,
        platformFee: 150,
        vendorAmount: 850,
      } as any);

      const result = await service.verifyPayment(verifyDto);

      expect(result.success).toBe(true);
      expect(repository.updatePaymentStatus).toHaveBeenCalledWith(
        'payment-uuid',
        PaymentStatus.SUCCESS,
        expect.any(Date),
        'MOCK_METHOD',
      );
      expect(repository.updateBookingStatus).toHaveBeenCalledWith(
        'booking-uuid',
        BookingStatus.CONFIRMED,
      );
      expect(repository.createVendorPayout).toHaveBeenCalledWith({
        vendorId: 'vendor-uuid',
        bookingId: 'booking-uuid',
        grossAmount: 1000,
        platformFee: 150,
        netAmount: 850,
        status: PayoutStatus.PENDING,
      });
    });
  });

  describe('refund', () => {
    const refundDto = {
      bookingId: 'booking-uuid',
      amount: 1000,
    };

    it('should throw NotFoundException if booking does not exist', async () => {
      repository.findBookingById.mockResolvedValue(null);

      await expect(service.refund(refundDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if payment record does not exist', async () => {
      repository.findBookingById.mockResolvedValue({ id: 'booking-uuid' } as any);
      repository.findPaymentByBookingId.mockResolvedValue(null);

      await expect(service.refund(refundDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if payment status is not SUCCESS', async () => {
      repository.findBookingById.mockResolvedValue({ id: 'booking-uuid' } as any);
      repository.findPaymentByBookingId.mockResolvedValue({
        id: 'payment-uuid',
        status: PaymentStatus.PENDING,
      } as any);

      await expect(service.refund(refundDto)).rejects.toThrow(BadRequestException);
    });

    it('should process refund, update payment/booking status to REFUNDED, and trigger wallet deposit', async () => {
      repository.findBookingById.mockResolvedValue({
        id: 'booking-uuid',
        customerId: 'customer-uuid',
        bookingNumber: 'BK-100',
      } as any);
      repository.findPaymentByBookingId.mockResolvedValue({
        id: 'payment-uuid',
        paymentReference: 'order_123',
        amount: 1000,
        status: PaymentStatus.SUCCESS,
      } as any);
      repository.findPayoutByBookingId.mockResolvedValue({
        id: 'payout-uuid',
        status: PayoutStatus.PENDING,
      } as any);
      repository.refundToWallet.mockResolvedValue({
        id: 'wallet-uuid',
        balance: 1000,
      } as any);

      const result = await service.refund(refundDto);

      expect(result.success).toBe(true);
      expect(repository.updatePaymentStatus).toHaveBeenCalledWith(
        'payment-uuid',
        PaymentStatus.REFUNDED,
      );
      expect(repository.updateBookingStatus).toHaveBeenCalledWith(
        'booking-uuid',
        BookingStatus.REFUNDED,
      );
      expect(repository.updateVendorPayoutStatus).toHaveBeenCalledWith(
        'payout-uuid',
        PayoutStatus.FAILED,
        'Refunded',
      );
      expect(repository.refundToWallet).toHaveBeenCalledWith(
        'customer-uuid',
        1000,
        'Refund for cancellation of Booking #BK-100',
      );
    });
  });

  describe('processPayout', () => {
    it('should throw NotFoundException if payout details do not exist', async () => {
      repository.findPayoutByBookingId.mockResolvedValue(null);

      await expect(service.processPayout('booking-uuid')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if payout status is already PAID', async () => {
      repository.findPayoutByBookingId.mockResolvedValue({
        id: 'payout-uuid',
        status: PayoutStatus.PAID,
      } as any);

      await expect(service.processPayout('booking-uuid')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if booking status is not COMPLETED or CONFIRMED', async () => {
      repository.findPayoutByBookingId.mockResolvedValue({
        id: 'payout-uuid',
        status: PayoutStatus.PENDING,
      } as any);
      repository.findBookingById.mockResolvedValue({
        id: 'booking-uuid',
        status: BookingStatus.STARTED,
      } as any);

      await expect(service.processPayout('booking-uuid')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should settle payout when conditions are met', async () => {
      repository.findPayoutByBookingId.mockResolvedValue({
        id: 'payout-uuid',
        status: PayoutStatus.PENDING,
        netAmount: 850,
      } as any);
      repository.findBookingById.mockResolvedValue({
        id: 'booking-uuid',
        status: BookingStatus.COMPLETED,
      } as any);
      repository.updateVendorPayoutStatus.mockResolvedValue({
        id: 'payout-uuid',
        status: PayoutStatus.PAID,
        netAmount: 850,
      } as any);

      const result = await service.processPayout('booking-uuid');

      expect(result.success).toBe(true);
      expect(result.status).toBe(PayoutStatus.PAID);
      expect(repository.updateVendorPayoutStatus).toHaveBeenCalledWith(
        'payout-uuid',
        PayoutStatus.PAID,
        expect.stringContaining('pay_mock_'),
        expect.any(Date),
      );
      expect(eventEmitter.emit).toHaveBeenCalledWith('payout.processed', {
        bookingId: 'booking-uuid',
        vendorId: undefined,
        netAmount: 850,
        payoutRef: expect.stringContaining('pay_mock_'),
      });
    });
  });

  describe('handleWebhook', () => {
    it('should process order.paid / payment.captured webhook and verify payment', async () => {
      const webhookPayload = {
        event: 'order.paid',
        payload: {
          payment: {
            entity: {
              id: 'pay_111',
              order_id: 'order_111',
            },
          },
        },
      };

      repository.findPaymentByReference.mockResolvedValue({
        id: 'payment-111',
        bookingId: 'booking-111',
        status: PaymentStatus.PENDING,
        amount: 500,
      } as any);

      repository.updatePaymentStatus.mockResolvedValue({ id: 'payment-111', status: PaymentStatus.SUCCESS } as any);
      repository.findBookingById.mockResolvedValue({
        id: 'booking-111',
        vendorId: 'vendor-111',
        totalAmount: 500,
      } as any);

      const result = await service.handleWebhook(webhookPayload, 'sig_111');
      expect(result).toEqual({ success: true });
      expect(repository.findPaymentByReference).toHaveBeenCalledWith('order_111');
    });

    it('should process payment.failed webhook and log it', async () => {
      const webhookPayload = {
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_222',
              order_id: 'order_222',
              error_description: 'Card declined',
            },
          },
        },
      };

      repository.findPaymentByReference.mockResolvedValue({
        id: 'payment-222',
        bookingId: 'booking-222',
        status: PaymentStatus.PENDING,
      } as any);

      const result = await service.handleWebhook(webhookPayload, 'sig_222');
      expect(result).toEqual({ success: true });
      expect(repository.updatePaymentStatus).toHaveBeenCalledWith('payment-222', PaymentStatus.FAILED);
      expect(eventEmitter.emit).toHaveBeenCalledWith('payment.failed', {
        bookingId: 'booking-222',
        orderId: 'order_222',
        reason: 'Card declined',
      });
    });
  });

  describe('wallet operations', () => {
    it('should return wallet balance and transactions', async () => {
      const userId = 'user-123';
      repository.findWalletByUserId.mockResolvedValue({
        balance: 150.50,
        transactions: [{ id: 'tx-1', amount: 150.50 }],
      } as any);

      const result = await service.getWalletBalance(userId);
      expect(result.balance).toBe(150.50);
      expect(result.transactions).toHaveLength(1);
    });

    it('should perform wallet top-up successfully', async () => {
      const userId = 'user-123';
      repository.topUpWallet.mockResolvedValue({
        balance: 500.00,
      } as any);

      const result = await service.topUpWallet(userId, 500.00);
      expect(result.success).toBe(true);
      expect(result.balance).toBe(500.00);
      expect(repository.topUpWallet).toHaveBeenCalledWith(
        userId,
        500.00,
        expect.stringContaining('Wallet Top-Up'),
      );
    });
  });

  describe('history queries', () => {
    it('should retrieve payment history for user', async () => {
      const userId = 'user-123';
      repository.findPaymentsByUserId.mockResolvedValue([
        {
          id: 'pay-1',
          bookingId: 'bk-1',
          amount: 250,
          status: PaymentStatus.SUCCESS,
          booking: { bookingNumber: 'BK-001' },
        },
      ] as any);

      const result = await service.getPaymentHistoryByUser(userId);
      expect(result).toHaveLength(1);
      expect(result[0].bookingNumber).toBe('BK-001');
    });

    it('should retrieve payout history for vendor', async () => {
      const vendorUserId = 'vendor-user-123';
      repository.findPayoutsByVendorUserId.mockResolvedValue([
        {
          id: 'payout-1',
          bookingId: 'bk-1',
          grossAmount: 300,
          netAmount: 255,
          status: PayoutStatus.PAID,
          booking: { bookingNumber: 'BK-002' },
        },
      ] as any);

      const result = await service.getPayoutHistoryByVendor(vendorUserId);
      expect(result).toHaveLength(1);
      expect(result[0].bookingNumber).toBe('BK-002');
      expect(result[0].netAmount).toBe(255);
    });
  });
});
