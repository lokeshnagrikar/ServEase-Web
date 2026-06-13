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
    customerProfile: {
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
    it('should return profile if user exists', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
        phone: '+919876543210',
        profile: {
          firstName: 'Lokesh',
          lastName: 'Nagrikar',
          addresses: [],
        },
        wallet: {
          balance: 500.0,
          transactions: [],
        },
        settings: {
          pushNotifications: true,
          emailNotifications: true,
          smsNotifications: false,
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.getProfile('user-123');

      expect(result.id).toBe('user-123');
      expect(result.name).toBe('Lokesh Nagrikar');
      expect(result.walletBalance).toBe(500);
      expect(result.settings.smsNotifications).toBe(false);
      expect(mockPrismaService.user.findUnique).toHaveBeenCalled();
    });

    it('should initialize profile via self-healing if user does not exist', async () => {
      const mockUser = {
        id: 'user-new',
        email: '',
        phone: '',
        profile: {
          firstName: 'Valued',
          lastName: 'Customer',
          addresses: [],
        },
        wallet: {
          balance: 1000.0,
          transactions: [],
        },
        settings: {
          pushNotifications: true,
          emailNotifications: true,
          smsNotifications: true,
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(mockUser);

      const result = await service.getProfile('user-new');

      expect(result.id).toBe('user-new');
      expect(result.name).toBe('Valued Customer');
      expect(result.walletBalance).toBe(1000);
      expect(mockPrismaService.user.create).toHaveBeenCalled();
    });
  });

  describe('updateProfile', () => {
    it('should throw NotFoundException if user is missing', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateProfile('user-missing', { firstName: 'Test' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update and return the fresh profile details', async () => {
      const existingUser = {
        id: 'user-123',
        profile: { firstName: 'OldName', lastName: 'OldLast' },
      };

      const updatedUser = {
        id: 'user-123',
        profile: {
          firstName: 'NewName',
          lastName: 'NewLast',
          addresses: [],
        },
        wallet: { balance: 0, transactions: [] },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(existingUser);
      mockPrismaService.customerProfile.update.mockResolvedValue({});
      // Mock subsequent getProfile lookup
      mockPrismaService.user.findUnique.mockResolvedValueOnce(existingUser); // first check
      mockPrismaService.user.findUnique.mockResolvedValueOnce(updatedUser); // profile refresh call

      const result = await service.updateProfile('user-123', {
        firstName: 'NewName',
        lastName: 'NewLast',
      });

      expect(result.firstName).toBe('NewName');
      expect(mockPrismaService.customerProfile.update).toHaveBeenCalled();
    });
  });
});
