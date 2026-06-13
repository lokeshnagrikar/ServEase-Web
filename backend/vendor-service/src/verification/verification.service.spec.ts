import { Test, TestingModule } from '@nestjs/testing';
import { VerificationService } from './verification.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProfileService } from '../profile/profile.service';
import { NotFoundException } from '@nestjs/common';

describe('VerificationService', () => {
  let service: VerificationService;
  let prisma: PrismaService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
    vendorProfile: {
      update: jest.fn(),
    },
    vendorDocument: {
      create: jest.fn(),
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
        VerificationService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ProfileService, useValue: mockProfileService },
      ],
    }).compile();

    service = module.get<VerificationService>(VerificationService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('uploadDocument', () => {
    it('should throw NotFoundException if vendor profile is missing', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.uploadDocument('vendor-missing', {
          documentType: 'AADHAAR' as any,
          documentUrl: 'http://doc.url',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should increment verification level and register document details', async () => {
      const mockUser = {
        id: 'vendor-123',
        profile: { id: 'p-123', verificationLevel: 2 },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockProfileService.getProfile.mockResolvedValue({ verificationLevel: 3 });

      const result = await service.uploadDocument('vendor-123', {
        documentType: 'AADHAAR' as any,
        documentUrl: 'http://doc.url',
      });

      expect(result.verificationLevel).toBe(3);
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });
  });
});
