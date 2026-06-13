import { Test, TestingModule } from '@nestjs/testing';
import { ProfileService } from './profile.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('ProfileService', () => {
  let service: ProfileService;
  let prisma: PrismaService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    vendorProfile: {
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<ProfileService>(ProfileService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getProfile', () => {
    it('should return profile if vendor exists', async () => {
      const mockVendorUser = {
        id: 'vendor-123',
        profile: {
          id: 'p-123',
          businessName: 'Apex Plumbing',
          bio: 'Expert plumbing',
          experienceYears: 5,
          rating: 4.9,
          totalReviews: 10,
          completedJobs: 40,
          verificationLevel: 2,
          onlineStatus: true,
          hourlyRate: 150.0,
          availability: [],
          documents: [],
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockVendorUser);

      const result = await service.getProfile('vendor-123');

      expect(result.id).toBe('vendor-123');
      expect(result.businessName).toBe('Apex Plumbing');
      expect(result.rating).toBe(4.9);
      expect(mockPrismaService.user.findUnique).toHaveBeenCalled();
    });

    it('should initialize profile via self-healing if vendor does not exist', async () => {
      const mockVendorUser = {
        id: 'vendor-new',
        profile: {
          id: 'p-new',
          businessName: 'Apex Plumbing Solutions',
          experienceYears: 6,
          rating: 4.8,
          availability: [],
          documents: [],
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockVendorUser);

      const result = await service.getProfile('vendor-new');

      expect(result.id).toBe('vendor-new');
      expect(result.businessName).toBe('Apex Plumbing Solutions');
      expect(mockPrismaService.user.create).toHaveBeenCalled();
    });
  });

  describe('updateProfile', () => {
    it('should throw NotFoundException if vendor is missing', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateProfile('vendor-missing', { businessName: 'Test' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update and return the fresh vendor profile details', async () => {
      const existingUser = {
        id: 'vendor-123',
        profile: { id: 'p-123', businessName: 'OldName' },
      };

      const updatedUser = {
        id: 'vendor-123',
        profile: {
          id: 'p-123',
          businessName: 'NewName',
          availability: [],
          documents: [],
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(existingUser);
      mockPrismaService.vendorProfile.update.mockResolvedValue({});
      mockPrismaService.user.findUnique.mockResolvedValueOnce(existingUser);
      mockPrismaService.user.findUnique.mockResolvedValueOnce(updatedUser);

      const result = await service.updateProfile('vendor-123', {
        businessName: 'NewName',
      });

      expect(result.businessName).toBe('NewName');
      expect(mockPrismaService.vendorProfile.update).toHaveBeenCalled();
    });
  });
});
