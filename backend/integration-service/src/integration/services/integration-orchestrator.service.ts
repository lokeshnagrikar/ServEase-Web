import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisEventBusService } from './redis-event-bus.service';
import {
  BookingServiceClient,
  ChatServiceClient,
  NotificationServiceClient,
  PaymentServiceClient,
  TrackingServiceClient,
} from '../clients/http-clients';
import { BookingAssignmentDto, BookingLifecycleDto, VendorResponseDto } from '../dto/shared-dto';
import { BookingStatus } from '@prisma/client-integration';

@Injectable()
export class IntegrationOrchestratorService implements OnModuleInit {
  private readonly logger = new Logger(IntegrationOrchestratorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventBus: RedisEventBusService,
    private readonly bookingClient: BookingServiceClient,
    private readonly chatClient: ChatServiceClient,
    private readonly notificationClient: NotificationServiceClient,
    private readonly paymentClient: PaymentServiceClient,
    private readonly trackingClient: TrackingServiceClient,
  ) {}

  async onModuleInit() {
    // Subscribe to cross-service Redis events
    await this.eventBus.subscribe('booking_events', async (event: any) => {
      this.logger.log(`Received booking event via Redis bus: ${JSON.stringify(event)}`);
    });
  }

  /**
   * 1. Booking Assignment workflow
   */
  async assignVendor(dto: BookingAssignmentDto) {
    const { bookingId, vendorId } = dto;
    this.logger.log(`Executing assignment workflow: Booking ${bookingId} -> Vendor ${vendorId}`);

    // Call booking service to assign vendor
    const booking = await this.bookingClient.assignVendor(bookingId, vendorId);

    // Get vendor's user ID to notify them
    const vendorProfile = await this.prisma.vendorProfile.findUnique({
      where: { id: vendorId },
    });

    if (vendorProfile) {
      // Send notification (Push, In-App, SMS)
      await this.notificationClient.sendNotification(
        vendorProfile.userId,
        'BOOKING_CREATED', // Maps to NotificationType
        ['PUSH', 'IN_APP', 'SMS'],
        { bookingId, bookingNumber: booking.bookingNumber || '' }
      );
    }

    // Publish event
    const event = {
      bookingId,
      vendorId,
      timestamp: new Date().toISOString(),
    };
    await this.eventBus.publish('booking.assigned', event);

    return { success: true, booking };
  }

  /**
   * 2. Vendor Response (Acceptance/Rejection) workflow
   */
  async respondToAssignment(dto: VendorResponseDto) {
    const { bookingId, vendorId, accepted, remarks } = dto;
    this.logger.log(`Executing response workflow: Vendor ${vendorId} for Booking ${bookingId} (Accepted: ${accepted})`);

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { customer: true },
    });

    if (!booking) {
      throw new Error(`Booking ${bookingId} not found.`);
    }

    if (accepted) {
      // A. Update booking status to ACCEPTED
      const updatedBooking = await this.bookingClient.updateStatus(
        bookingId,
        BookingStatus.ACCEPTED
      );

      // B. Initialize chat conversation
      await this.chatClient.initializeConversation(
        bookingId,
        booking.customerId,
        vendorId
      );

      // C. Get customer's user ID to notify them
      const customerProfile = await this.prisma.customerProfile.findUnique({
        where: { id: booking.customerId },
      });

      if (customerProfile) {
        await this.notificationClient.sendNotification(
          customerProfile.userId,
          'BOOKING_ACCEPTED',
          ['PUSH', 'IN_APP', 'EMAIL'],
          { bookingId, bookingNumber: booking.bookingNumber }
        );
      }

      // D. Publish accepted event
      const event = {
        bookingId,
        vendorId,
        customerId: booking.customerId,
        timestamp: new Date().toISOString(),
      };
      await this.eventBus.publish('booking.vendor_accepted', event);

      return { success: true, status: BookingStatus.ACCEPTED, booking: updatedBooking };
    } else {
      // A. Rejection: Reset booking status to SEARCHING_VENDOR
      const updatedBooking = await this.bookingClient.updateStatus(
        bookingId,
        BookingStatus.SEARCHING_VENDOR,
        remarks || 'Vendor rejected the request'
      );

      // B. Publish rejected event
      const event = {
        bookingId,
        vendorId,
        timestamp: new Date().toISOString(),
        remarks,
      };
      await this.eventBus.publish('booking.vendor_rejected', event);

      return { success: true, status: BookingStatus.SEARCHING_VENDOR, booking: updatedBooking };
    }
  }

  /**
   * 3. Booking Lifecycle Orchestrations
   */
  async transitionBooking(dto: BookingLifecycleDto) {
    const { bookingId, status, remarks } = dto;
    this.logger.log(`Orchestrating state transition: Booking ${bookingId} -> Status ${status}`);

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new Error(`Booking ${bookingId} not found.`);
    }

    const previousStatus = booking.status;

    // Call booking service to apply database status transition rules
    const updatedBooking = await this.bookingClient.updateStatus(bookingId, status, remarks);

    // Fetch user IDs for alerts
    const customerProfile = await this.prisma.customerProfile.findUnique({
      where: { id: booking.customerId },
    });
    const vendorProfile = await this.prisma.vendorProfile.findUnique({
      where: { id: booking.vendorId },
    });

    // Execute side effects based on target status
    switch (status) {
      case BookingStatus.EN_ROUTE:
        if (customerProfile) {
          await this.notificationClient.sendNotification(
            customerProfile.userId,
            'BOOKING_ACCEPTED', // Maps to booking dispatch alerts
            ['PUSH', 'IN_APP'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        break;

      case BookingStatus.ARRIVED:
        if (customerProfile) {
          await this.notificationClient.sendNotification(
            customerProfile.userId,
            'VENDOR_ARRIVED',
            ['PUSH', 'IN_APP'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        break;

      case BookingStatus.STARTED:
        if (customerProfile) {
          await this.notificationClient.sendNotification(
            customerProfile.userId,
            'WORK_STARTED',
            ['PUSH', 'IN_APP'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        break;

      case BookingStatus.COMPLETED:
        if (customerProfile) {
          await this.notificationClient.sendNotification(
            customerProfile.userId,
            'WORK_COMPLETED',
            ['PUSH', 'IN_APP', 'EMAIL'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        break;

      case BookingStatus.CONFIRMED:
        // Trigger Escrow Payout release to Vendor
        await this.paymentClient.releasePayout(bookingId);

        // Notify both parties
        if (customerProfile) {
          await this.notificationClient.sendNotification(
            customerProfile.userId,
            'PAYMENT_SUCCESS',
            ['PUSH', 'IN_APP'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        if (vendorProfile) {
          await this.notificationClient.sendNotification(
            vendorProfile.userId,
            'PAYMENT_SUCCESS',
            ['PUSH', 'IN_APP'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        break;

      case BookingStatus.CANCELLED:
      case BookingStatus.REFUNDED:
        // Trigger Wallet Refund to Customer
        await this.paymentClient.processRefund(bookingId, remarks);

        // Notify both parties
        if (customerProfile) {
          await this.notificationClient.sendNotification(
            customerProfile.userId,
            'REFUND_ISSUED',
            ['PUSH', 'IN_APP', 'EMAIL'],
            { bookingId, bookingNumber: booking.bookingNumber }
          );
        }
        break;
    }

    // Publish event
    const event = {
      bookingId,
      vendorId: booking.vendorId,
      customerId: booking.customerId,
      previousStatus,
      currentStatus: status,
      timestamp: new Date().toISOString(),
      remarks,
    };
    await this.eventBus.publish('booking.status_changed', event);

    return { success: true, booking: updatedBooking };
  }
}
