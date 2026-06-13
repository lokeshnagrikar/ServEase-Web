import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus, PayoutStatus, BookingStatus, TransactionType } from '@prisma/client-payment';

@Injectable()
export class PaymentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findBookingById(bookingId: string) {
    return this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: true,
        vendor: true,
      },
    });
  }

  async createPayment(data: {
    bookingId: string;
    paymentReference: string;
    provider: string;
    amount: number;
    paymentMethod: string;
    status: PaymentStatus;
  }) {
    return this.prisma.payment.create({
      data: {
        bookingId: data.bookingId,
        paymentReference: data.paymentReference,
        provider: data.provider,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        status: data.status,
      },
    });
  }

  async findPaymentByReference(paymentReference: string) {
    return this.prisma.payment.findUnique({
      where: { paymentReference },
    });
  }

  async findPaymentByBookingId(bookingId: string) {
    return this.prisma.payment.findUnique({
      where: { bookingId },
    });
  }

  async updatePaymentStatus(id: string, status: PaymentStatus, paidAt?: Date, paymentMethod?: string) {
    return this.prisma.payment.update({
      where: { id },
      data: {
        status,
        ...(paidAt !== undefined && { paidAt }),
        ...(paymentMethod !== undefined && { paymentMethod }),
      },
    });
  }

  async updatePaymentReference(id: string, paymentReference: string, amount: number) {
    return this.prisma.payment.update({
      where: { id },
      data: {
        paymentReference,
        amount,
        status: PaymentStatus.PENDING,
      },
    });
  }

  // Settle booking status
  async updateBookingStatus(id: string, status: BookingStatus) {
    return this.prisma.booking.update({
      where: { id },
      data: { status },
    });
  }

  // Create vendor payout record
  async createVendorPayout(data: {
    vendorId: string;
    bookingId: string;
    grossAmount: number;
    platformFee: number;
    netAmount: number;
    status: PayoutStatus;
    payoutRef?: string;
  }) {
    return this.prisma.vendorPayout.create({
      data: {
        vendorId: data.vendorId,
        bookingId: data.bookingId,
        grossAmount: data.grossAmount,
        platformFee: data.platformFee,
        netAmount: data.netAmount,
        status: data.status,
        payoutRef: data.payoutRef,
      },
    });
  }

  // Settle payout status
  async updateVendorPayoutStatus(id: string, status: PayoutStatus, payoutRef?: string, paidAt?: Date) {
    return this.prisma.vendorPayout.update({
      where: { id },
      data: {
        status,
        ...(payoutRef && { payoutRef }),
        ...(paidAt && { paidAt }),
      },
    });
  }

  async findPayoutByBookingId(bookingId: string) {
    return this.prisma.vendorPayout.findUnique({
      where: { bookingId },
    });
  }

  // Add refund amount back to customer's wallet
  async refundToWallet(customerId: string, amount: number, description: string) {
    return this.prisma.$transaction(async (tx) => {
      // Find customer profile to resolve user_id
      const customer = await tx.customerProfile.findUnique({
        where: { id: customerId },
      });
      if (!customer) throw new Error('Customer profile not found');

      // Find or create wallet
      let wallet = await tx.wallet.findUnique({
        where: { userId: customer.userId },
      });

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            userId: customer.userId,
            balance: 0.00,
          },
        });
      }

      // Increment balance
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: { increment: amount },
        },
      });

      // Log wallet transaction
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          transactionType: TransactionType.REFUND,
          amount,
          description,
        },
      });

      return updatedWallet;
    });
  }

  async findWalletByUserId(userId: string) {
    return this.prisma.wallet.findUnique({
      where: { userId },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });
  }

  async topUpWallet(userId: string, amount: number, description: string) {
    return this.prisma.$transaction(async (tx) => {
      let wallet = await tx.wallet.findUnique({
        where: { userId },
      });

      if (!wallet) {
        wallet = await tx.wallet.create({
          data: {
            userId,
            balance: 0.00,
          },
        });
      }

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: { increment: amount },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          transactionType: TransactionType.CREDIT,
          amount,
          description,
        },
      });

      return updatedWallet;
    });
  }

  async findPaymentsByUserId(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    if (!customer) return [];

    return this.prisma.payment.findMany({
      where: {
        booking: {
          customerId: customer.id,
        },
      },
      include: {
        booking: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPayoutsByVendorUserId(userId: string) {
    const vendor = await this.prisma.vendorProfile.findUnique({
      where: { userId },
    });
    if (!vendor) return [];

    return this.prisma.vendorPayout.findMany({
      where: { vendorId: vendor.id },
      include: {
        booking: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findPaymentHistoryByBooking(bookingId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { bookingId },
    });
    const payout = await this.prisma.vendorPayout.findUnique({
      where: { bookingId },
    });
    return { payment, payout };
  }
}
