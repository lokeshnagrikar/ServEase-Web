import { Test, TestingModule } from '@nestjs/testing';
import { AddressService } from './address.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('AddressService', () => {
  let service: AddressService;
  let prisma: PrismaService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
    customerAddress: {
      updateMany: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<AddressService>(AddressService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('addAddress', () => {
    it('should throw NotFoundException if user profile is missing', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.addAddress('user-missing', {
          label: 'Home',
          addressLine1: 'Line 1',
          city: 'Bangalore',
          state: 'Karnataka',
          postalCode: '560001',
          latitude: 12.97,
          longitude: 77.59,
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should create address and override default options if isDefault is true', async () => {
      const mockUser = {
        id: 'user-123',
        profile: {
          id: 'profile-123',
        },
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.customerAddress.create.mockResolvedValue({ id: 'addr-new', label: 'Office', isDefault: true });

      const result = await service.addAddress('user-123', {
        label: 'Office',
        addressLine1: 'Line 1',
        city: 'Bangalore',
        state: 'Karnataka',
        postalCode: '560001',
        latitude: 12.97,
        longitude: 77.59,
        isDefault: true,
      });

      expect(result.id).toBe('addr-new');
      expect(mockPrismaService.customerAddress.updateMany).toHaveBeenCalledWith({
        where: { profileId: 'profile-123' },
        data: { isDefault: false },
      });
      expect(mockPrismaService.customerAddress.create).toHaveBeenCalled();
    });
  });
});
