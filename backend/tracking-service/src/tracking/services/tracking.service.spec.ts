import { Test, TestingModule } from '@nestjs/testing';
import { TrackingService } from './tracking.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisCacheService } from './redis-cache.service';
import { BookingStatus } from '@prisma/client-tracking';
import { NotFoundException } from '@nestjs/common';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('TrackingService', () => {
  let service: TrackingService;
  let prisma: PrismaService;
  let cache: RedisCacheService;

  const mockPrismaService = {
    booking: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    vendorLocation: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  const mockCacheService = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrackingService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RedisCacheService, useValue: mockCacheService },
      ],
    }).compile();

    service = module.get<TrackingService>(TrackingService);
    prisma = module.get<PrismaService>(PrismaService);
    cache = module.get<RedisCacheService>(RedisCacheService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updateLocation', () => {
    const dto = {
      bookingId: 'booking-uuid',
      latitude: 12.9141, // HSR Layout
      longitude: 77.6413,
    };

    const mockBooking = {
      id: 'booking-uuid',
      vendorId: 'vendor-uuid',
      status: BookingStatus.EN_ROUTE,
      customer: {
        addresses: [
          {
            latitude: 12.9716, // Bangalore Center (~8.5km away)
            longitude: 77.5946,
            isDefault: true,
          },
        ],
      },
    };

    it('should throw NotFoundException if booking does not exist', async () => {
      mockPrismaService.booking.findUnique.mockResolvedValue(null);

      await expect(service.updateLocation(dto)).rejects.toThrow(NotFoundException);
    });

    it('should calculate location metrics using fallback when Google Maps API key is not set', async () => {
      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockPrismaService.vendorLocation.create.mockResolvedValue({});
      mockCacheService.set.mockResolvedValue(null);

      const result = await service.updateLocation(dto);

      expect(result).toBeDefined();
      expect(result.distanceRemaining).toBeGreaterThan(8);
      expect(result.etaMinutes).toBeGreaterThan(0);
      expect(result.routePath).toHaveLength(6); // 5 steps + start = 6 elements
      expect(mockPrismaService.vendorLocation.create).toHaveBeenCalled();
      expect(mockCacheService.set).toHaveBeenCalled();
    });

    it('should calculate location metrics using Google Maps API when successful', async () => {
      process.env.GOOGLE_MAPS_API_KEY = 'mock-key';
      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockPrismaService.vendorLocation.create.mockResolvedValue({});
      mockCacheService.set.mockResolvedValue(null);

      mockedAxios.get.mockResolvedValue({
        data: {
          rows: [
            {
              elements: [
                {
                  status: 'OK',
                  distance: { value: 8500 }, // 8.5 km
                  duration: { value: 1200 }, // 20 mins
                },
              ],
            },
          ],
        },
      });

      const result = await service.updateLocation(dto);

      expect(result.distanceRemaining).toBe(8.5);
      expect(result.etaMinutes).toBe(20);
      delete process.env.GOOGLE_MAPS_API_KEY;
    });

    it('should trigger geofence arrival when vendor is within 200m of destination', async () => {
      const closeBooking = {
        ...mockBooking,
        customer: {
          addresses: [
            {
              latitude: 12.9142, // extremely close to 12.9141
              longitude: 77.6413,
              isDefault: true,
            },
          ],
        },
      };

      mockPrismaService.booking.findUnique.mockResolvedValue(closeBooking);
      mockPrismaService.vendorLocation.create.mockResolvedValue({});
      mockPrismaService.booking.update.mockResolvedValue({
        ...closeBooking,
        status: BookingStatus.ARRIVED,
      });

      const result = await service.updateLocation(dto);

      expect(result.bookingStatus).toBe(BookingStatus.ARRIVED);
      expect(mockPrismaService.booking.update).toHaveBeenCalledWith({
        where: { id: dto.bookingId },
        data: {
          status: BookingStatus.ARRIVED,
          arrivedAt: expect.any(Date),
        },
      });
    });
  });

  describe('getTrackingState', () => {
    it('should return tracking state from Redis cache if hit', async () => {
      const cachedState = {
        bookingId: 'booking-uuid',
        latitude: 12.9,
        longitude: 77.5,
        distanceRemaining: 2.5,
        etaMinutes: 10,
        routePath: [],
        bookingStatus: BookingStatus.EN_ROUTE,
      };

      mockCacheService.get.mockResolvedValue(JSON.stringify(cachedState));

      const result = await service.getTrackingState('booking-uuid');

      expect(result).toEqual(cachedState);
      expect(mockCacheService.get).toHaveBeenCalledWith('tracking:booking:booking-uuid');
      expect(mockPrismaService.booking.findUnique).not.toHaveBeenCalled();
    });

    it('should fallback to database resolution on cache miss', async () => {
      mockCacheService.get.mockResolvedValue(null);

      const mockBooking = {
        id: 'booking-uuid',
        vendorId: 'vendor-uuid',
        status: BookingStatus.EN_ROUTE,
        customer: {
          addresses: [
            {
              latitude: 12.9716,
              longitude: 77.5946,
              isDefault: true,
            },
          ],
        },
      };

      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockPrismaService.vendorLocation.findFirst.mockResolvedValue({
        latitude: 12.9141,
        longitude: 77.6413,
        recordedAt: new Date(),
      });

      const result = await service.getTrackingState('booking-uuid');

      expect(result.bookingId).toBe('booking-uuid');
      expect(result.distanceRemaining).toBeGreaterThan(0);
      expect(mockPrismaService.booking.findUnique).toHaveBeenCalled();
      expect(mockPrismaService.vendorLocation.findFirst).toHaveBeenCalled();
    });
  });
});
