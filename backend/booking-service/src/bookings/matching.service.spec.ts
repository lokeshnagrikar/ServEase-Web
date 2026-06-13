import { Test, TestingModule } from '@nestjs/testing';
import { MatchingService } from './matching.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client-booking';

describe('MatchingService', () => {
  let service: MatchingService;
  let prisma: PrismaService;

  const mockPrismaService = {
    vendorProfile: {
      findMany: jest.fn(),
    },
    vendorLocation: {
      findFirst: jest.fn(),
    },
    vendorAvailability: {
      findFirst: jest.fn(),
    },
    booking: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MatchingService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<MatchingService>(MatchingService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateDistance', () => {
    it('should correctly approximate distance using Haversine formula', () => {
      // Distance between Bangalore center (12.9716, 77.5946) and HSR layout (12.9141, 77.6413) is ~8.5km
      const dist = service['calculateDistance'](12.9716, 77.5946, 12.9141, 77.6413);
      expect(dist).toBeGreaterThan(8);
      expect(dist).toBeLessThan(9);
    });
  });

  describe('rankVendors', () => {
    const queryDto = {
      subcategoryId: 'subcat-123',
      latitude: 12.9716,
      longitude: 77.5946,
      maxDistance: 15,
    };

    it('should return empty list if no online vendors are found', async () => {
      mockPrismaService.vendorProfile.findMany.mockResolvedValue([]);

      const result = await service.rankVendors(queryDto);

      expect(result).toEqual([]);
      expect(mockPrismaService.vendorProfile.findMany).toHaveBeenCalled();
    });

    it('should filter out vendors exceeding maxDistance', async () => {
      const mockVendor = {
        id: 'vendor-far',
        businessName: 'Far Away ServEase',
        rating: 4.8,
        completedJobs: 10,
        services: [],
      };
      mockPrismaService.vendorProfile.findMany.mockResolvedValue([mockVendor]);

      // Mock far coordinates (Delhi: ~28.6139, 77.2090)
      mockPrismaService.vendorLocation.findFirst.mockResolvedValue({
        latitude: 28.6139,
        longitude: 77.2090,
      });

      mockPrismaService.booking.findMany.mockResolvedValue([]);

      const result = await service.rankVendors(queryDto);

      expect(result).toHaveLength(0);
    });

    it('should filter out vendors if scheduled date availability is missing', async () => {
      const queryScheduled = {
        ...queryDto,
        scheduledDate: '2026-06-15T10:00:00.000Z', // a Sunday
      };

      const mockVendor = {
        id: 'vendor-no-avail',
        businessName: 'No Sunday Avail',
        rating: 4.5,
        completedJobs: 5,
        services: [],
      };

      mockPrismaService.vendorProfile.findMany.mockResolvedValue([mockVendor]);
      mockPrismaService.vendorAvailability.findFirst.mockResolvedValue(null); // Not available

      const result = await service.rankVendors(queryScheduled);

      expect(result).toHaveLength(0);
      expect(mockPrismaService.vendorAvailability.findFirst).toHaveBeenCalled();
    });

    it('should filter out vendors with overlapping bookings', async () => {
      const queryScheduled = {
        ...queryDto,
        scheduledDate: '2026-06-15T10:00:00.000Z',
      };

      const mockVendor = {
        id: 'vendor-overlap',
        businessName: 'Overlapping Vendor',
        rating: 4.5,
        completedJobs: 5,
        services: [],
      };

      mockPrismaService.vendorProfile.findMany.mockResolvedValue([mockVendor]);
      mockPrismaService.vendorAvailability.findFirst.mockResolvedValue({ id: 'avail-1' }); // Available
      mockPrismaService.booking.findFirst.mockResolvedValue({ id: 'existing-booking-1' }); // Overlap exists

      const result = await service.rankVendors(queryScheduled);

      expect(result).toHaveLength(0);
      expect(mockPrismaService.booking.findFirst).toHaveBeenCalled();
    });

    it('should score and rank multiple vendors in descending matchingScore order', async () => {
      const vendorA = {
        id: 'vendor-good',
        businessName: 'High Rated Partner',
        rating: 5.0,
        completedJobs: 50,
        services: [{ basePrice: 400 }], // cheaper than avg
      };

      const vendorB = {
        id: 'vendor-ok',
        businessName: 'Average Partner',
        rating: 3.0,
        completedJobs: 5,
        services: [{ basePrice: 800 }], // more expensive
      };

      mockPrismaService.vendorProfile.findMany.mockResolvedValue([vendorA, vendorB]);

      // Mock locations close to Bangalore center (A is closer than B)
      mockPrismaService.vendorLocation.findFirst
        .mockResolvedValueOnce({ latitude: 12.9720, longitude: 77.5950 }) // Vendor A: ~0.06km
        .mockResolvedValueOnce({ latitude: 12.9900, longitude: 77.6100 }); // Vendor B: ~2.6km

      // Mock bookings history for performance stats
      mockPrismaService.booking.findMany
        .mockResolvedValueOnce([
          { status: BookingStatus.COMPLETED, acceptedAt: new Date() },
          { status: BookingStatus.CONFIRMED, acceptedAt: new Date() },
        ]) // Vendor A: 100% response, 100% completion
        .mockResolvedValueOnce([
          { status: BookingStatus.CANCELLED, acceptedAt: null },
        ]); // Vendor B: 0% response, 0% completion

      const result = await service.rankVendors(queryDto);

      expect(result).toHaveLength(2);
      expect(result[0].vendorId).toBe('vendor-good');
      expect(result[1].vendorId).toBe('vendor-ok');
      expect(result[0].matchingScore).toBeGreaterThan(result[1].matchingScore);
    });
  });

  describe('findBestVendor', () => {
    it('should throw NotFoundException if no eligible vendors are ranked', async () => {
      mockPrismaService.vendorProfile.findMany.mockResolvedValue([]);

      await expect(
        service.findBestVendor({
          subcategoryId: 'subcat-123',
          latitude: 12.9716,
          longitude: 77.5946,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return the top-ranked vendor ID', async () => {
      const mockVendor = {
        id: 'vendor-best',
        businessName: 'The Best',
        rating: 5.0,
        completedJobs: 100,
        services: [],
      };
      mockPrismaService.vendorProfile.findMany.mockResolvedValue([mockVendor]);
      mockPrismaService.vendorLocation.findFirst.mockResolvedValue({
        latitude: 12.9716,
        longitude: 77.5946,
      });
      mockPrismaService.booking.findMany.mockResolvedValue([]);

      const result = await service.findBestVendor({
        subcategoryId: 'subcat-123',
        latitude: 12.9716,
        longitude: 77.5946,
      });

      expect(result).toBe('vendor-best');
    });
  });
});
