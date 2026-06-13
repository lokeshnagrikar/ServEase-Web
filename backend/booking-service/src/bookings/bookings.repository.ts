import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Booking, BookingStatus, BookingType } from '@prisma/client-booking';

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookingDto, platformFee: number, vendorAmount: number, bookingNumber: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Create booking record
      const booking = await tx.booking.create({
        data: {
          bookingNumber,
          customerId: dto.customerId,
          vendorId: dto.vendorId,
          subcategoryId: dto.subcategoryId,
          bookingType: dto.bookingType as any,
          scheduledDate: new Date(dto.scheduledDate),
          totalAmount: dto.totalAmount,
          platformFee,
          vendorAmount,
          notes: dto.notes,
          status: BookingStatus.CREATED,
        },
      });

      // 2. Create initial status history log
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: booking.id,
          status: BookingStatus.CREATED,
          remarks: 'Booking requested by customer',
        },
      });

      return booking;
    });
  }

  async findById(id: string) {
    return this.prisma.booking.findUnique({
      where: { id },
      include: {
        customer: true,
        vendor: true,
        subcategory: true,
        statusHistory: true,
        payment: true,
      },
    });
  }

  async findAll(filters: { customerId?: string; vendorId?: string }) {
    return this.prisma.booking.findMany({
      where: {
        ...(filters.customerId && { customerId: filters.customerId }),
        ...(filters.vendorId && { vendorId: filters.vendorId }),
      },
      include: {
        customer: true,
        vendor: true,
        subcategory: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Check vendor availability setup
  async checkVendorAvailability(vendorId: string, dayOfWeek: number) {
    return this.prisma.vendorAvailability.findMany({
      where: {
        vendorId,
        dayOfWeek,
        isAvailable: true,
      },
    });
  }

  // Check for any overlapping bookings for vendorId on scheduledDate that are active/started
  async findOverlappingBookings(vendorId: string, scheduledDate: Date) {
    // Check for overlaps within a +/- 1 hour window around scheduledDate
    const rangeStart = new Date(scheduledDate.getTime() - 60 * 60 * 1000);
    const rangeEnd = new Date(scheduledDate.getTime() + 60 * 60 * 1000);

    return this.prisma.booking.findMany({
      where: {
        vendorId,
        scheduledDate: {
          gte: rangeStart,
          lte: rangeEnd,
        },
        status: {
          in: [
            BookingStatus.CREATED,
            BookingStatus.ACCEPTED,
            BookingStatus.EN_ROUTE,
            BookingStatus.ARRIVED,
            BookingStatus.STARTED,
          ],
        },
      },
    });
  }

  // Query online vendors for a specific subcategory
  async findOnlineVendorsForSubcategory(subcategoryId: string) {
    return this.prisma.vendorProfile.findMany({
      where: {
        onlineStatus: true,
        services: {
          some: {
            subcategoryId,
          },
        },
      },
      include: {
        user: true,
      },
    });
  }

  // Update status, SLA timestamp logs, and create history logs
  async updateStatus(
    id: string,
    status: BookingStatus,
    remarks?: string,
    slaFields: Partial<{
      acceptedAt: Date;
      enRouteAt: Date;
      arrivedAt: Date;
      startedAt: Date;
      completedAt: Date;
      confirmedAt: Date;
      cancelledAt: Date;
    }> = {},
  ) {
    return this.prisma.$transaction(async (tx) => {
      // 1. Update status and timings
      const booking = await tx.booking.update({
        where: { id },
        data: {
          status,
          ...slaFields,
        },
      });

      // 2. Add history trace logs
      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          status,
          remarks: remarks || `Status transitioned to ${status}`,
        },
      });

      return booking;
    });
  }

  // Process manual/auto vendor assignment changes
  async updateBookingVendor(id: string, vendorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.update({
        where: { id },
        data: { vendorId },
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId: id,
          status: booking.status,
          remarks: `Assigned new vendor: ${vendorId}`,
        },
      });

      return booking;
    });
  }

  // Cancellation database transaction: refund wallet funds if payment was SUCCESS
  async processCancellationRefund(bookingId: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { payment: true },
      });

      if (!booking) return null;

      // Verify payment details
      if (booking.payment && booking.payment.status === 'SUCCESS') {
        const customerProfile = await tx.customerProfile.findUnique({
          where: { id: booking.customerId },
        });
        if (customerProfile) {
          const userId = customerProfile.userId;

          // Find or create Wallet
          let wallet = await tx.wallet.findUnique({ where: { userId } });
          if (!wallet) {
            wallet = await tx.wallet.create({
              data: { userId, balance: 0.00 },
            });
          }

          // Credit balance
          const refundAmount = booking.totalAmount;
          await tx.wallet.update({
            where: { id: wallet.id },
            data: { balance: { increment: refundAmount } },
          });

          // Wallet Transaction log
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              transactionType: 'REFUND',
              amount: refundAmount,
              description: `Refund for cancelled booking #${booking.bookingNumber}`,
            },
          });

          // Set Payment status to REFUNDED
          await tx.payment.update({
            where: { id: booking.payment.id },
            data: { status: 'REFUNDED' },
          });
        }
      }

      // Final status transitions
      const updated = await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() },
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId,
          status: BookingStatus.CANCELLED,
          remarks: 'Booking request cancelled and voided.',
        },
      });

      return updated;
    });
  }

  // Completion/Confirmation database transaction: settles payout shares & stats
  async processCompletionPayout(bookingId: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) return null;

      const vendorProfile = await tx.vendorProfile.findUnique({
        where: { id: booking.vendorId },
      });

      if (vendorProfile) {
        const userId = vendorProfile.userId;

        // Create Payout Row
        await tx.vendorPayout.create({
          data: {
            vendorId: booking.vendorId,
            bookingId: booking.id,
            grossAmount: booking.totalAmount,
            platformFee: booking.platformFee,
            netAmount: booking.vendorAmount,
            status: 'PAID',
            paidAt: new Date(),
          },
        });

        // Find/Create vendor Wallet
        let wallet = await tx.wallet.findUnique({ where: { userId } });
        if (!wallet) {
          wallet = await tx.wallet.create({
            data: { userId, balance: 0.00 },
          });
        }

        // Credit Payout
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: booking.vendorAmount } },
        });

        // Transaction log
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            transactionType: 'CREDIT',
            amount: booking.vendorAmount,
            description: `Payout settlement for completed job #${booking.bookingNumber}`,
          },
        });

        // Update vendor statistics
        await tx.vendorProfile.update({
          where: { id: booking.vendorId },
          data: { completedJobs: { increment: 1 } },
        });
      }

      const updated = await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CONFIRMED, confirmedAt: new Date() },
      });

      await tx.bookingStatusHistory.create({
        data: {
          bookingId,
          status: BookingStatus.CONFIRMED,
          remarks: 'SLA payout settlement complete and confirmed by customer.',
        },
      });

      return updated;
    });
  }

  async createReview(dto: { bookingId: string; vendorId: string; rating: number; comment: string }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
    });
    if (!booking) {
      throw new Error('Booking not found');
    }

    const review = await this.prisma.review.create({
      data: {
        bookingId: dto.bookingId,
        customerId: booking.customerId,
        vendorId: dto.vendorId,
        rating: dto.rating,
        review: dto.comment,
      },
    });

    const allReviews = await this.prisma.review.findMany({
      where: { vendorId: dto.vendorId },
      select: { rating: true },
    });
    
    const totalReviews = allReviews.length;
    const avgRating = allReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews;

    await this.prisma.vendorProfile.update({
      where: { id: dto.vendorId },
      data: {
        rating: avgRating,
        totalReviews,
      },
    });

    return review;
  }
}
