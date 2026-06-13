import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { SendNotificationDto, NotificationChannel } from '../dto/send-notification.dto';
import { NOTIFICATION_TEMPLATES, interpolateTemplate } from '../templates/notification.templates';

@Injectable()
export class NotificationService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('notifications') private readonly notificationQueue: Queue,
  ) {}

  async sendNotification(dto: SendNotificationDto) {
    const template = NOTIFICATION_TEMPLATES[dto.notificationType];
    if (!template) {
      throw new NotFoundException(`Notification template for type ${dto.notificationType} not defined.`);
    }

    // 1. Process In-App channel synchronously
    if (dto.channels.includes(NotificationChannel.IN_APP)) {
      const interpolatedTitle = interpolateTemplate(template.title, dto.data);
      const interpolatedBody = interpolateTemplate(template.body, dto.data);

      await this.prisma.notification.create({
        data: {
          userId: dto.userId,
          title: interpolatedTitle,
          message: interpolatedBody,
          notificationType: dto.notificationType,
          isRead: false,
        },
      });
    }

    // 2. Queue other channels asynchronously via BullMQ
    const asyncChannels = dto.channels.filter(ch => ch !== NotificationChannel.IN_APP);
    if (asyncChannels.length > 0) {
      await this.notificationQueue.add(
        'process-channel-notification',
        {
          userId: dto.userId,
          notificationType: dto.notificationType,
          channels: asyncChannels,
          data: dto.data,
        },
        {
          attempts: 3, // retry 3 times on failure
          backoff: {
            type: 'exponential',
            delay: 5000, // wait 5 seconds before retrying, doubling each attempt
          },
        },
      );
    }

    return { success: true };
  }

  // Database helper queries
  async getUserNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async markAsRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }
}
