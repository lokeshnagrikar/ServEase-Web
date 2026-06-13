import { Test, TestingModule } from '@nestjs/testing';
import { SettingsService } from './settings.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProfileService } from '../profile/profile.service';

describe('SettingsService', () => {
  let service: SettingsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    userSettings: {
      upsert: jest.fn(),
    },
  };

  const mockProfileService = {
    getProfile: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SettingsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ProfileService, useValue: mockProfileService },
      ],
    }).compile();

    service = module.get<SettingsService>(SettingsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updateSettings', () => {
    it('should upsert notifications preferences', async () => {
      mockPrismaService.userSettings.upsert.mockResolvedValue({ id: 'set-123' });
      mockProfileService.getProfile.mockResolvedValue({ settings: { pushNotifications: false } });

      const result = await service.updateSettings('user-123', { pushNotifications: false });

      expect(result.settings.pushNotifications).toBe(false);
      expect(mockPrismaService.userSettings.upsert).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
        update: {
          pushNotifications: false,
          emailNotifications: undefined,
          smsNotifications: undefined,
        },
        create: {
          userId: 'user-123',
          pushNotifications: false,
          emailNotifications: true,
          smsNotifications: true,
        },
      });
    });
  });
});
