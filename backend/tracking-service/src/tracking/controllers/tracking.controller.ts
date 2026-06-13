import { Controller, Get, Param, UsePipes, ValidationPipe } from '@nestjs/common';
import { TrackingService } from '../services/tracking.service';

@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get(':bookingId')
  @UsePipes(new ValidationPipe({ transform: true }))
  async getTracking(@Param('bookingId') bookingId: string) {
    return this.trackingService.getTrackingState(bookingId);
  }
}
