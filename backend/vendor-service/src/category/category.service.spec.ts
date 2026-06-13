import { Test, TestingModule } from '@nestjs/testing';
import { CategoryService } from './category.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('CategoryService', () => {
  let service: CategoryService;
  let prisma: PrismaService;

  const mockPrismaService = {
    serviceCategory: {
      findMany: jest.fn(),
    },
    vendorProfile: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCategories', () => {
    it('should return default categories if database is empty', async () => {
      mockPrismaService.serviceCategory.findMany.mockResolvedValue([]);

      const result = await service.getCategories();

      expect(result).toHaveLength(3);
      expect(result[0].name).toBe('Plumbing');
    });

    it('should return list of categories from database', async () => {
      const mockCategories = [
        {
          id: 'cat-1',
          name: 'Home Help',
          subcategories: [{ id: 'sub-1', name: 'Cooking' }],
        },
      ];
      mockPrismaService.serviceCategory.findMany.mockResolvedValue(mockCategories);

      const result = await service.getCategories();

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Home Help');
      expect(result[0].subcategories).toContain('Cooking');
    });
  });

  describe('getVendorsList', () => {
    it('should return default vendor list if database is empty', async () => {
      mockPrismaService.vendorProfile.findMany.mockResolvedValue([]);

      const result = await service.getVendorsList();

      expect(result).toHaveLength(1);
      expect(result[0].businessName).toBe('Apex Plumbing Solutions');
    });
  });

  describe('getVendorDetails', () => {
    it('should throw NotFoundException if vendor is missing', async () => {
      mockPrismaService.vendorProfile.findFirst.mockResolvedValue(null);

      await expect(service.getVendorDetails('missing')).rejects.toThrow(NotFoundException);
    });

    it('should return detailed vendor profile', async () => {
      const mockVendor = {
        id: 'v-123',
        businessName: 'Apex Plumbing',
        rating: 4.8,
        experienceYears: 5,
        hourlyRate: 150.0,
        completedJobs: 20,
        totalReviews: 5,
        verificationLevel: 2,
        onlineStatus: true,
        availability: [],
      };
      mockPrismaService.vendorProfile.findFirst.mockResolvedValue(mockVendor);

      const result = await service.getVendorDetails('v-123');

      expect(result.id).toBe('v-123');
      expect(result.businessName).toBe('Apex Plumbing');
    });
  });
});
