import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { PushService } from '../services/push.service';
import { SmsService } from '../services/sms.service';
import { EmailService } from '../services/email.service';
import { NotificationChannel, NotificationType } from '../dto/send-notification.dto';
import { NOTIFICATION_TEMPLATES, interpolateTemplate } from '../templates/notification.templates';

@Processor('notifications')
@Injectable()
export class NotificationWorker extends WorkerHost {
  private readonly logger = new Logger(NotificationWorker.name);

  constructor(
    private readonly pushService: PushService,
    private readonly smsService: SmsService,
    private readonly emailService: EmailService,
  ) {
    super();
  }

  async process(job: Job<{
    userId: string;
    notificationType: NotificationType;
    channels: NotificationChannel[];
    data?: Record<string, string>;
  }>): Promise<any> {
    const { userId, notificationType, channels, data = {} } = job.data;
    
    this.logger.log(`Processing Notification Job ${job.id} (Type: ${notificationType}) for User ${userId}`);
    const template = NOTIFICATION_TEMPLATES[notificationType];

    if (!template) {
      this.logger.error(`Template for type ${notificationType} not found. Terminating job.`);
      return { success: false, reason: 'TEMPLATE_NOT_FOUND' };
    }

    const results: Record<string, any> = {};

    for (const channel of channels) {
      try {
        switch (channel) {
          case NotificationChannel.PUSH: {
            const title = interpolateTemplate(template.title, data);
            const body = interpolateTemplate(template.body, data);
            results.push = await this.pushService.sendPushNotification(userId, title, body, data);
            break;
          }
          case NotificationChannel.SMS: {
            const body = interpolateTemplate(template.body, data);
            results.sms = await this.smsService.sendSms(userId, body);
            break;
          }
          case NotificationChannel.EMAIL: {
            const subject = interpolateTemplate(template.emailSubject, data);
            const htmlContent = interpolateTemplate(template.emailHtml, data);
            results.email = await this.emailService.sendEmail(userId, subject, htmlContent);
            break;
          }
          default:
            this.logger.warn(`Unsupported channel ${channel} processed in worker.`);
        }
      } catch (err) {
        this.logger.error(`Failed to deliver on channel ${channel} for Job ${job.id}: ${err.message}`);
        // Rethrowing will trigger BullMQ's automatic retry backoff loop
        throw err;
      }
    }

    return { success: true, results };
  }
}
