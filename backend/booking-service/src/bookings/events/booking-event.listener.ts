import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { BookingEventEmitter } from './booking-event.emitter';
import { BookingsRepository } from '../bookings.repository';
import { Booking } from '@prisma/client-booking';

@Injectable()
export class BookingEventListener implements OnModuleInit {
  private readonly logger = new Logger(BookingEventListener.name);

  constructor(
    private readonly eventEmitter: BookingEventEmitter,
    private readonly repository: BookingsRepository,
  ) {}

  onModuleInit() {
    // 1. Listen for booking created
    this.eventEmitter.on('booking.created', async (booking: Booking) => {
      this.logger.log(`Event [booking.created]: Booking #${booking.bookingNumber} registered.`);
    });

    // 2. Listen for booking cancelled (for refund trigger)
    this.eventEmitter.on('booking.cancelled', async (booking: Booking) => {
      this.logger.log(`Event [booking.cancelled]: Processing cancellation refund for #${booking.bookingNumber}`);
      try {
        await this.repository.processCancellationRefund(booking.id);
      } catch (error) {
        this.logger.error(`Failed to process cancellation refund for Booking ${booking.id}: ${error.message}`);
      }
    });

    // 3. Listen for booking confirmed (for payout & status logs)
    this.eventEmitter.on('booking.confirmed', async (booking: Booking) => {
      this.logger.log(`Event [booking.confirmed]: Booking #${booking.bookingNumber} confirmed. Initiating payout release.`);
      try {
        await this.repository.processCompletionPayout(booking.id);
      } catch (error) {
        this.logger.error(`Failed to process completion payout for Booking ${booking.id}: ${error.message}`);
      }
    });
  }
}
