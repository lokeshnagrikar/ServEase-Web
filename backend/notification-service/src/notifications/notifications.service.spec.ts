import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { NotificationService } from './services/notification.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationChannel, NotificationType } from './dto/send-notification.dto';

describe('NotificationService', () => {
  let service: NotificationService;
  let prisma: PrismaService;
  let queue: any;

  const mockPrismaService = {
    notification: {
      create: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockQueue = {
    add: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: getQueueToken('notifications'), useValue: mockQueue },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
    prisma = module.get<PrismaService>(PrismaService);
    queue = module.get(getQueueToken('notifications'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendNotification', () => {
    it('should throw NotFoundException if notification type template is not defined', async () => {
      const dto = {
        userId: 'user-id-123',
        notificationType: 'INVALID_TYPE' as any,
        channels: [NotificationChannel.IN_APP],
        data: {},
      };

      await expect(service.sendNotification(dto)).rejects.toThrow(NotFoundException);
    });

    it('should create In-App notification synchronously in DB if IN_APP channel is provided', async () => {
      const dto = {
        userId: 'user-id-123',
        notificationType: NotificationType.BOOKING_CREATED,
        channels: [NotificationChannel.IN_APP],
        data: {
          name: 'John Doe',
          bookingNumber: 'BK-999',
          serviceName: 'Deep Cleaning',
          date: 'June 15, 2026',
        },
      };

      mockPrismaService.notification.create.mockResolvedValue({ id: 'notif-id-123' });

      const result = await service.sendNotification(dto);

      expect(result).toEqual({ success: true });
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-id-123',
          title: 'New Booking Created',
          message: 'Hello John Doe, your booking request #BK-999 for Deep Cleaning has been registered.',
          notificationType: NotificationType.BOOKING_CREATED,
          isRead: false,
        },
      });
      expect(queue.add).not.toHaveBeenCalled();
    });

    it('should push non-IN_APP channels to BullMQ', async () => {
      const dto = {
        userId: 'user-id-123',
        notificationType: NotificationType.BOOKING_ACCEPTED,
        channels: [NotificationChannel.PUSH, NotificationChannel.EMAIL],
        data: {
          vendorName: 'Super Cleaner Inc.',
          bookingNumber: 'BK-999',
        },
      };

      const result = await service.sendNotification(dto);

      expect(result).toEqual({ success: true });
      expect(prisma.notification.create).not.toHaveBeenCalled();
      expect(queue.add).toHaveBeenCalledWith(
        'process-channel-notification',
        {
          userId: 'user-id-123',
          notificationType: NotificationType.BOOKING_ACCEPTED,
          channels: [NotificationChannel.PUSH, NotificationChannel.EMAIL],
          data: dto.data,
        },
        {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
        },
      );
    });

    it('should handle both In-App DB log and BullMQ queues if both types exist in payload', async () => {
      const dto = {
        userId: 'user-id-123',
        notificationType: NotificationType.WORK_STARTED,
        channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
        data: {
          bookingNumber: 'BK-555',
        },
      };

      mockPrismaService.notification.create.mockResolvedValue({ id: 'notif-id-456' });

      const result = await service.sendNotification(dto);

      expect(result).toEqual({ success: true });
      expect(prisma.notification.create).toHaveBeenCalled();
      expect(queue.add).toHaveBeenCalledWith(
        'process-channel-notification',
        {
          userId: 'user-id-123',
          notificationType: NotificationType.WORK_STARTED,
          channels: [NotificationChannel.SMS],
          data: dto.data,
        },
        expect.any(Object),
      );
    });
  });

  describe('getUserNotifications', () => {
    it('should return all notifications ordered by createdAt desc', async () => {
      const userId = 'user-id-123';
      const mockNotifications = [
        { id: '1', userId, title: 'Notif 1', createdAt: new Date() },
        { id: '2', userId, title: 'Notif 2', createdAt: new Date() },
      ];
      mockPrismaService.notification.findMany.mockResolvedValue(mockNotifications);

      const result = await service.getUserNotifications(userId);

      expect(result).toEqual(mockNotifications);
      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('markAsRead', () => {
    it('should update notification status isRead to true', async () => {
      const notifId = 'notif-id-789';
      mockPrismaService.notification.update.mockResolvedValue({ id: notifId, isRead: true });

      const result = await service.markAsRead(notifId);

      expect(result).toEqual({ id: notifId, isRead: true });
      expect(prisma.notification.update).toHaveBeenCalledWith({
        where: { id: notifId },
        data: { isRead: true },
      });
    });
  });
});
