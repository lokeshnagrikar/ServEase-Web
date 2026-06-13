import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { BookingsRepository } from './bookings.repository';
import { CreateBookingDto, BookingType } from './dto/create-booking.dto';
import { BookingStatus } from '@prisma/client-booking';
import { BookingEventEmitter } from './events/booking-event.emitter';
import { AssignVendorDto } from './dto/assign-vendor.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { MatchingService } from './matching.service';
import { MatchingQueryDto } from './dto/matching-query.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly repository: BookingsRepository,
    private readonly eventEmitter: BookingEventEmitter,
    private readonly matchingService: MatchingService,
  ) {}

  async createBooking(dto: CreateBookingDto) {
    const scheduledDate = new Date(dto.scheduledDate);

    // 1. Validation for SCHEDULED bookings
    if (dto.bookingType === BookingType.SCHEDULED) {
      const dayOfWeek = scheduledDate.getDay(); // 0 = Sunday, 1 = Monday etc.

      // Verify vendor availability configuration slots
      const availability = await this.repository.checkVendorAvailability(dto.vendorId, dayOfWeek);
      if (availability.length === 0) {
        throw new BadRequestException('Vendor is not configured as available on this weekday.');
      }

      // Verify slot overlaps
      const overlaps = await this.repository.findOverlappingBookings(dto.vendorId, scheduledDate);
      if (overlaps.length > 0) {
        throw new ConflictException('Vendor has an overlapping booking during this time slot range.');
      }
    }

    // 2. Assign Vendor for INSTANT bookings
    let targetVendorId = dto.vendorId;

    if (dto.bookingType === BookingType.INSTANT) {
      // Fetch customer default address coordinates
      let customerLat = 12.9716; // default Bangalore center
      let customerLng = 77.5946;

      const customerAddress = await this.repository['prisma'].customerAddress.findFirst({
        where: { customerId: dto.customerId, isDefault: true },
      });

      if (customerAddress) {
        customerLat = Number(customerAddress.latitude);
        customerLng = Number(customerAddress.longitude);
      }

      // Delegate to AI Vendor Matching Engine to automatically find the best vendor
      targetVendorId = await this.matchingService.findBestVendor({
        subcategoryId: dto.subcategoryId,
        latitude: customerLat,
        longitude: customerLng,
      });
    }

    // 3. Financial calculation splits
    const totalAmount = dto.totalAmount;
    const platformFee = Math.round(totalAmount * 0.15 * 100) / 100; // 15% Platform fee
    const vendorAmount = totalAmount - platformFee; // 85% Vendor share

    // 4. Generate booking serial number
    const bookingNumber = `SE-${Math.floor(1000 + Math.random() * 9000)}`;

    const createDtoWithVendor = { ...dto, vendorId: targetVendorId };
    const booking = await this.repository.create(createDtoWithVendor, platformFee, vendorAmount, bookingNumber);

    // Emit event
    this.eventEmitter.emit('booking.created', booking);

    return booking;
  }

  async getBooking(id: string) {
    const booking = await this.repository.findById(id);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found.`);
    }
    return booking;
  }

  async getBookings(filters: { customerId?: string; vendorId?: string }) {
    return this.repository.findAll(filters);
  }

  async assignVendor(id: string, dto: AssignVendorDto) {
    const booking = await this.repository.findById(id);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found.`);
    }

    // Verify if booking is in assignable states
    if (booking.status !== BookingStatus.CREATED && booking.status !== BookingStatus.SEARCHING_VENDOR) {
      throw new BadRequestException(`Cannot re-assign vendor. Booking is already in ${booking.status} status.`);
    }

    const updated = await this.repository.updateBookingVendor(id, dto.vendorId);
    this.eventEmitter.emit('booking.vendor-assigned', updated);
    return updated;
  }

  async cancelBooking(id: string, dto: CancelBookingDto) {
    const booking = await this.repository.findById(id);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found.`);
    }

    // Confirm that the booking is cancelable
    const terminalStates: BookingStatus[] = [BookingStatus.COMPLETED, BookingStatus.CONFIRMED, BookingStatus.CANCELLED, BookingStatus.REFUNDED];
    if (terminalStates.includes(booking.status)) {
      throw new BadRequestException(`Cannot cancel booking. It is already in terminal state: ${booking.status}`);
    }

    const updated = await this.repository.processCancellationRefund(id);
    this.eventEmitter.emit('booking.cancelled', updated);
    return updated;
  }

  async updateBookingStatus(id: string, targetStatus: BookingStatus, remarks?: string) {
    const booking = await this.repository.findById(id);
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${id} not found.`);
    }

    const currentStatus = booking.status;

    // Validate lifecycle transition rules strictly
    this.validateStatusTransition(currentStatus, targetStatus);

    // Track corresponding timing timestamps for SLAs
    const slaFields: any = {};
    const now = new Date();

    switch (targetStatus) {
      case BookingStatus.ACCEPTED:
        slaFields.acceptedAt = now;
        break;
      case BookingStatus.EN_ROUTE:
        slaFields.enRouteAt = now;
        break;
      case BookingStatus.ARRIVED:
        slaFields.arrivedAt = now;
        break;
      case BookingStatus.STARTED:
        slaFields.startedAt = now;
        break;
      case BookingStatus.COMPLETED:
        slaFields.completedAt = now;
        break;
      case BookingStatus.CONFIRMED:
        slaFields.confirmedAt = now;
        break;
      case BookingStatus.CANCELLED:
        slaFields.cancelledAt = now;
        break;
    }

    // Special handlers for cancellations / confirmations
    if (targetStatus === BookingStatus.CANCELLED) {
      const updated = await this.repository.processCancellationRefund(id);
      this.eventEmitter.emit('booking.cancelled', updated);
      return updated;
    }

    if (targetStatus === BookingStatus.CONFIRMED) {
      const updated = await this.repository.processCompletionPayout(id);
      this.eventEmitter.emit('booking.confirmed', updated);
      return updated;
    }

    const updated = await this.repository.updateStatus(id, targetStatus, remarks, slaFields);
    this.eventEmitter.emit('booking.status-updated', updated);

    return updated;
  }

  // Validate status transition state machine
  private validateStatusTransition(current: BookingStatus, target: BookingStatus) {
    // Terminal state constraints
    if (current === BookingStatus.CANCELLED || current === BookingStatus.REFUNDED) {
      throw new BadRequestException(`Cannot update status. Booking is already in terminal state: ${current}`);
    }

    if (current === BookingStatus.CONFIRMED) {
      throw new BadRequestException(`Cannot update status. Booking is already locked as completed and confirmed.`);
    }

    // Allowed transition mapping
    const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
      [BookingStatus.CREATED]: [BookingStatus.SEARCHING_VENDOR, BookingStatus.ACCEPTED, BookingStatus.CANCELLED],
      [BookingStatus.SEARCHING_VENDOR]: [BookingStatus.ACCEPTED, BookingStatus.CANCELLED],
      [BookingStatus.ACCEPTED]: [BookingStatus.EN_ROUTE, BookingStatus.CANCELLED],
      [BookingStatus.EN_ROUTE]: [BookingStatus.ARRIVED, BookingStatus.CANCELLED],
      [BookingStatus.ARRIVED]: [BookingStatus.STARTED, BookingStatus.CANCELLED],
      [BookingStatus.STARTED]: [BookingStatus.COMPLETED],
      [BookingStatus.COMPLETED]: [BookingStatus.CONFIRMED, BookingStatus.REFUNDED],
      [BookingStatus.CONFIRMED]: [],
      [BookingStatus.CANCELLED]: [],
      [BookingStatus.REFUNDED]: [],
    };

    const allowed = allowedTransitions[current] || [];
    if (!allowed.includes(target)) {
      throw new BadRequestException(`Invalid status transition. Cannot update booking from ${current} to ${target}`);
    }
  }

  // Helper distance calculations: Haversine equation
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  async rankVendors(dto: MatchingQueryDto) {
    return this.matchingService.rankVendors(dto);
  }

  async createReview(dto: { bookingId: string; vendorId: string; rating: number; comment: string }) {
    try {
      const review = await this.repository.createReview(dto);
      return {
        success: true,
        data: review,
      };
    } catch (err) {
      throw new NotFoundException(err.message);
    }
  }
}
