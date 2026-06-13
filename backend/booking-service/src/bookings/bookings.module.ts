import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { BookingsRepository } from './bookings.repository';
import { BookingEventEmitter } from './events/booking-event.emitter';
import { BookingEventListener } from './events/booking-event.listener';
import { MatchingService } from './matching.service';

@Module({
  controllers: [BookingsController],
  providers: [
    BookingsService,
    BookingsRepository,
    BookingEventEmitter,
    BookingEventListener,
    MatchingService,
  ],
  exports: [BookingsService, MatchingService],
})
export class BookingsModule {}
