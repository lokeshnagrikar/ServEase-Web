import { Controller, Post, Get, Patch, Body, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { AssignVendorDto } from './dto/assign-vendor.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { MatchingQueryDto } from './dto/matching-query.dto';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @UsePipes(new ValidationPipe({ transform: true }))
  async create(@Body() createBookingDto: CreateBookingDto) {
    return this.bookingsService.createBooking(createBookingDto);
  }

  @Post('matching/rank')
  @UsePipes(new ValidationPipe({ transform: true }))
  async rank(@Body() matchingQueryDto: MatchingQueryDto) {
    return this.bookingsService.rankVendors(matchingQueryDto);
  }

  @Get()
  async findAll(
    @Query('customerId') customerId?: string,
    @Query('vendorId') vendorId?: string,
  ) {
    return this.bookingsService.getBookings({ customerId, vendorId });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.bookingsService.getBooking(id);
  }

  @Patch(':id/status')
  @UsePipes(new ValidationPipe({ transform: true }))
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateStatusDto,
  ) {
    return this.bookingsService.updateBookingStatus(
      id,
      updateStatusDto.status as any,
      updateStatusDto.remarks,
    );
  }

  @Post(':id/assign')
  @UsePipes(new ValidationPipe({ transform: true }))
  async assignVendor(
    @Param('id') id: string,
    @Body() assignVendorDto: AssignVendorDto,
  ) {
    return this.bookingsService.assignVendor(id, assignVendorDto);
  }

  @Post(':id/cancel')
  @UsePipes(new ValidationPipe({ transform: true }))
  async cancelBooking(
    @Param('id') id: string,
    @Body() cancelBookingDto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelBooking(id, cancelBookingDto);
  }

  @Post('reviews')
  async createReview(
    @Body() dto: { bookingId: string; vendorId: string; rating: number; comment: string },
  ) {
    return this.bookingsService.createReview(dto);
  }
}
