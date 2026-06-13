import { Test, TestingModule } from '@nestjs/testing';
import { AvailabilityService } from './availability.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProfileService } from '../profile/profile.service';
import { NotFoundException } from '@nestjs/common';

describe('AvailabilityService', () => {
  let service: AvailabilityService;
  let prisma: PrismaService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
    vendorAvailability: {
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
    vendorProfile: {
      update: jest.fn(),
    },
    $transaction: jest.fn((promises) => Promise.all(promises)),
  };

  const mockProfileService = {
    getProfile: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ProfileService, useValue: mockProfileService },
      ],
    }).compile();

    service = module.get<AvailabilityService>(AvailabilityService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updateAvailability', () => {
    it('should throw NotFoundException if vendor profile is missing', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateAvailability('vendor-missing', {
          availability: [],
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should replace slots and update vacation mode flag in database transaction', async () => {
      const mockUser = {
        id: 'vendor-123',
        profile: { id: 'p-123', vacationMode: false },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockProfileService.getProfile.mockResolvedValue({ vacationMode: true });

      const result = await service.updateAvailability('vendor-123', {
        availability: [
          { day: 1, slots: ['08:00', '17:00'] },
        ],
        vacationMode: true,
      });

      expect(result.vacationMode).toBe(true);
      expect(mockPrismaService.vendorAvailability.deleteMany).toHaveBeenCalled();
      expect(mockPrismaService.vendorAvailability.createMany).toHaveBeenCalled();
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });
  });
});
