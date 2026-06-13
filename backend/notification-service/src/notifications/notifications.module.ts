import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsController } from './notifications.controller';
import { NotificationService } from './services/notification.service';
import { NotificationWorker } from './workers/notification.worker';
import { PushService } from './services/push.service';
import { SmsService } from './services/sms.service';
import { EmailService } from './services/email.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'notifications',
    }),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationService,
    NotificationWorker,
    PushService,
    SmsService,
    EmailService,
  ],
  exports: [NotificationService],
})
export class NotificationsModule {}
