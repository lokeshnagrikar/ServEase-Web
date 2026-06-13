import { Test, TestingModule } from '@nestjs/testing';
import { BookingsService } from './bookings.service';
import { BookingsRepository } from './bookings.repository';
import { CreateBookingDto, BookingType } from './dto/create-booking.dto';
import { BookingStatus } from '@prisma/client-booking';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { BookingEventEmitter } from './events/booking-event.emitter';
import { CancelledByRole } from './dto/cancel-booking.dto';
import { MatchingService } from './matching.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let repository: BookingsRepository;
  let eventEmitter: BookingEventEmitter;

  const mockBookingsRepository = {
    create: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    checkVendorAvailability: jest.fn(),
    findOverlappingBookings: jest.fn(),
    findOnlineVendorsForSubcategory: jest.fn(),
    updateStatus: jest.fn(),
    updateBookingVendor: jest.fn(),
    processCancellationRefund: jest.fn(),
    processCompletionPayout: jest.fn(),
    prisma: {
      customerAddress: {
        findFirst: jest.fn(),
      },
    },
  };

  const mockEventEmitter = {
    emit: jest.fn(),
  };

  const mockMatchingService = {
    findBestVendor: jest.fn(),
    rankVendors: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: BookingsRepository,
          useValue: mockBookingsRepository,
        },
        {
          provide: BookingEventEmitter,
          useValue: mockEventEmitter,
        },
        {
          provide: MatchingService,
          useValue: mockMatchingService,
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    repository = module.get<BookingsRepository>(BookingsRepository);
    eventEmitter = module.get<BookingEventEmitter>(BookingEventEmitter);

    jest.clearAllMocks();
  });

  describe('createBooking', () => {
    const createDto: CreateBookingDto = {
      customerId: 'customer-uuid-123',
      vendorId: 'vendor-uuid-456',
      subcategoryId: 'subcat-uuid-789',
      bookingType: BookingType.SCHEDULED,
      scheduledDate: '2026-06-12T10:00:00.000Z',
      totalAmount: 500,
      notes: 'Test note',
    };

    it('should throw BadRequestException if vendor has no availability configuration', async () => {
      mockBookingsRepository.checkVendorAvailability.mockResolvedValue([]);

      await expect(service.createBooking(createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw ConflictException if there is an overlapping slot', async () => {
      mockBookingsRepository.checkVendorAvailability.mockResolvedValue([{ id: 'avail-1' }]);
      mockBookingsRepository.findOverlappingBookings.mockResolvedValue([{ id: 'overlap-booking' }]);

      await expect(service.createBooking(createDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should create booking and emit event if availability checks pass', async () => {
      mockBookingsRepository.checkVendorAvailability.mockResolvedValue([{ id: 'avail-1' }]);
      mockBookingsRepository.findOverlappingBookings.mockResolvedValue([]);
      const createdBooking = { id: 'new-booking-uuid', bookingNumber: 'SE-9812' };
      mockBookingsRepository.create.mockResolvedValue(createdBooking);

      const res = await service.createBooking(createDto);
      expect(res).toBeDefined();
      expect(mockBookingsRepository.create).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('booking.created', createdBooking);
    });

    it('should perform Haversine proximity matching for INSTANT bookings', async () => {
      const instantDto = { ...createDto, bookingType: BookingType.INSTANT };
      
      mockBookingsRepository.prisma.customerAddress.findFirst.mockResolvedValue({
        latitude: 12.9716,
        longitude: 77.5946
      });
      
      mockMatchingService.findBestVendor.mockResolvedValue('v-close');
      const createdBooking = { id: 'instant-uuid', vendorId: 'v-close' };
      mockBookingsRepository.create.mockResolvedValue(createdBooking);

      const res = await service.createBooking(instantDto);
      expect(res).toBeDefined();
      expect(mockMatchingService.findBestVendor).toHaveBeenCalledWith({
        subcategoryId: createDto.subcategoryId,
        latitude: 12.9716,
        longitude: 77.5946,
      });
      expect(mockBookingsRepository.create).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('booking.created', createdBooking);
    });

    it('should throw NotFoundException if no online vendors are found for INSTANT bookings', async () => {
      const instantDto = { ...createDto, bookingType: BookingType.INSTANT };
      
      mockBookingsRepository.prisma.customerAddress.findFirst.mockResolvedValue({
        latitude: 12.9716,
        longitude: 77.5946
      });

      mockMatchingService.findBestVendor.mockRejectedValue(new NotFoundException('No active online partners'));

      await expect(service.createBooking(instantDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('assignVendor', () => {
    it('should reassign vendor successfully if booking is in CREATED status', async () => {
      const activeBooking = { id: 'b-1', status: BookingStatus.CREATED, vendorId: 'v-old' };
      mockBookingsRepository.findById.mockResolvedValue(activeBooking);
      const updatedBooking = { ...activeBooking, vendorId: 'v-new' };
      mockBookingsRepository.updateBookingVendor.mockResolvedValue(updatedBooking);

      const res = await service.assignVendor('b-1', { vendorId: 'v-new' });
      expect(res.vendorId).toBe('v-new');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('booking.vendor-assigned', updatedBooking);
    });

    it('should throw BadRequestException if reassigning a vendor on an ongoing accepted job', async () => {
      mockBookingsRepository.findById.mockResolvedValue({ id: 'b-1', status: BookingStatus.ACCEPTED });

      await expect(service.assignVendor('b-1', { vendorId: 'v-new' })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('cancelBooking', () => {
    it('should cancel booking and emit cancel events', async () => {
      const activeBooking = { id: 'b-1', status: BookingStatus.CREATED };
      mockBookingsRepository.findById.mockResolvedValue(activeBooking);
      const cancelledBooking = { ...activeBooking, status: BookingStatus.CANCELLED };
      mockBookingsRepository.processCancellationRefund.mockResolvedValue(cancelledBooking);

      const res = await service.cancelBooking('b-1', { cancelledBy: CancelledByRole.CUSTOMER, remarks: 'Change of plans' });
      expect(res.status).toBe(BookingStatus.CANCELLED);
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('booking.cancelled', cancelledBooking);
    });

    it('should throw BadRequestException if trying to cancel an already completed booking', async () => {
      mockBookingsRepository.findById.mockResolvedValue({ id: 'b-1', status: BookingStatus.COMPLETED });

      await expect(service.cancelBooking('b-1', { cancelledBy: CancelledByRole.CUSTOMER })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('updateBookingStatus', () => {
    it('should throw BadRequestException if status is transitioned out of sequence', async () => {
      mockBookingsRepository.findById.mockResolvedValue({
        id: 'booking-id',
        status: BookingStatus.ACCEPTED,
      });

      await expect(
        service.updateBookingStatus('booking-id', BookingStatus.STARTED),
      ).rejects.toThrow(BadRequestException);
    });

    it('should trigger wallet refund workflows if transitioned to CANCELLED', async () => {
      mockBookingsRepository.findById.mockResolvedValue({
        id: 'booking-id',
        status: BookingStatus.ACCEPTED,
      });
      const cancelled = { id: 'booking-id', status: BookingStatus.CANCELLED };
      mockBookingsRepository.processCancellationRefund.mockResolvedValue(cancelled);

      const res = await service.updateBookingStatus('booking-id', BookingStatus.CANCELLED);
      expect(res.status).toBe(BookingStatus.CANCELLED);
      expect(mockBookingsRepository.processCancellationRefund).toHaveBeenCalledWith('booking-id');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('booking.cancelled', cancelled);
    });

    it('should trigger payout settlements if transitioned to CONFIRMED', async () => {
      mockBookingsRepository.findById.mockResolvedValue({
        id: 'booking-id',
        status: BookingStatus.COMPLETED,
      });
      const confirmed = { id: 'booking-id', status: BookingStatus.CONFIRMED };
      mockBookingsRepository.processCompletionPayout.mockResolvedValue(confirmed);

      const res = await service.updateBookingStatus('booking-id', BookingStatus.CONFIRMED);
      expect(res.status).toBe(BookingStatus.CONFIRMED);
      expect(mockBookingsRepository.processCompletionPayout).toHaveBeenCalledWith('booking-id');
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('booking.confirmed', confirmed);
    });
  });

  describe('rankVendors', () => {
    it('should delegate to MatchingService.rankVendors', async () => {
      const queryDto = { subcategoryId: 'sub-1', latitude: 12.9, longitude: 77.5 };
      mockMatchingService.rankVendors.mockResolvedValue([]);
      await service.rankVendors(queryDto);
      expect(mockMatchingService.rankVendors).toHaveBeenCalledWith(queryDto);
    });
  });
});
