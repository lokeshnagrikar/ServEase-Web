import { Test, TestingModule } from '@nestjs/testing';
import { Job } from 'bullmq';
import { NotificationWorker } from './notification.worker';
import { PushService } from '../services/push.service';
import { SmsService } from '../services/sms.service';
import { EmailService } from '../services/email.service';
import { NotificationChannel, NotificationType } from '../dto/send-notification.dto';

describe('NotificationWorker', () => {
  let worker: NotificationWorker;
  let pushService: PushService;
  let smsService: SmsService;
  let emailService: EmailService;

  const mockPushService = {
    sendPushNotification: jest.fn(),
  };

  const mockSmsService = {
    sendSms: jest.fn(),
  };

  const mockEmailService = {
    sendEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationWorker,
        { provide: PushService, useValue: mockPushService },
        { provide: SmsService, useValue: mockSmsService },
        { provide: EmailService, useValue: mockEmailService },
      ],
    }).compile();

    worker = module.get<NotificationWorker>(NotificationWorker);
    pushService = module.get<PushService>(PushService);
    smsService = module.get<SmsService>(SmsService);
    emailService = module.get<EmailService>(EmailService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(worker).toBeDefined();
  });

  describe('process', () => {
    it('should return error status if template is not found', async () => {
      const mockJob = {
        id: 'job-123',
        data: {
          userId: 'user-id-123',
          notificationType: 'INVALID_TYPE' as any,
          channels: [NotificationChannel.SMS],
          data: {},
        },
      } as Job;

      const result = await worker.process(mockJob);
      expect(result).toEqual({ success: false, reason: 'TEMPLATE_NOT_FOUND' });
      expect(smsService.sendSms).not.toHaveBeenCalled();
    });

    it('should process Push channel, interpolating template title and body', async () => {
      const mockJob = {
        id: 'job-123',
        data: {
          userId: 'user-id-123',
          notificationType: NotificationType.BOOKING_CREATED,
          channels: [NotificationChannel.PUSH],
          data: {
            name: 'Alice',
            bookingNumber: 'BK-111',
            serviceName: 'A/C Repair',
          },
        },
      } as Job;

      mockPushService.sendPushNotification.mockResolvedValue({ success: true, messageId: 'fcm-1' });

      const result = await worker.process(mockJob);

      expect(result.success).toBe(true);
      expect(pushService.sendPushNotification).toHaveBeenCalledWith(
        'user-id-123',
        'New Booking Created',
        'Hello Alice, your booking request #BK-111 for A/C Repair has been registered.',
        mockJob.data.data,
      );
    });

    it('should process SMS channel with interpolated body', async () => {
      const mockJob = {
        id: 'job-123',
        data: {
          userId: 'user-id-123',
          notificationType: NotificationType.VENDOR_ARRIVED,
          channels: [NotificationChannel.SMS],
          data: {
            vendorName: 'Bob the Builder',
            bookingNumber: 'BK-222',
          },
        },
      } as Job;

      mockSmsService.sendSms.mockResolvedValue({ success: true, messageId: 'sms-1' });

      const result = await worker.process(mockJob);

      expect(result.success).toBe(true);
      expect(smsService.sendSms).toHaveBeenCalledWith(
        'user-id-123',
        'Your service partner Bob the Builder has arrived at your doorstep for booking #BK-222.',
      );
    });

    it('should process Email channel with interpolated subject and htmlContent', async () => {
      const mockJob = {
        id: 'job-123',
        data: {
          userId: 'user-id-123',
          notificationType: NotificationType.PAYMENT_SUCCESS,
          channels: [NotificationChannel.EMAIL],
          data: {
            amount: '1500',
            bookingNumber: 'BK-333',
          },
        },
      } as Job;

      mockEmailService.sendEmail.mockResolvedValue({ success: true, messageId: 'email-1' });

      const result = await worker.process(mockJob);

      expect(result.success).toBe(true);
      expect(emailService.sendEmail).toHaveBeenCalledWith(
        'user-id-123',
        'ServEase Invoice Payment Success - #BK-333',
        '<h3>Payment Invoice</h3><p>We have processed a transaction of <strong>₹1500</strong> for booking #BK-333.</p><p>Status: Settled/Escrow</p>',
      );
    });

    it('should process multiple channels in a single job', async () => {
      const mockJob = {
        id: 'job-123',
        data: {
          userId: 'user-id-123',
          notificationType: NotificationType.WORK_COMPLETED,
          channels: [NotificationChannel.PUSH, NotificationChannel.EMAIL],
          data: {
            bookingNumber: 'BK-444',
          },
        },
      } as Job;

      mockPushService.sendPushNotification.mockResolvedValue({ success: true, messageId: 'fcm-2' });
      mockEmailService.sendEmail.mockResolvedValue({ success: true, messageId: 'email-2' });

      const result = await worker.process(mockJob);

      expect(result.success).toBe(true);
      expect(pushService.sendPushNotification).toHaveBeenCalled();
      expect(emailService.sendEmail).toHaveBeenCalled();
    });

    it('should throw an error if any of the channel dispatches throw (triggering BullMQ retry)', async () => {
      const mockJob = {
        id: 'job-123',
        data: {
          userId: 'user-id-123',
          notificationType: NotificationType.NEW_MESSAGE,
          channels: [NotificationChannel.SMS],
          data: {
            messagePreview: 'Hello there!',
          },
        },
      } as Job;

      const mockError = new Error('SMS Gateway Down');
      mockSmsService.sendSms.mockRejectedValue(mockError);

      await expect(worker.process(mockJob)).rejects.toThrow(mockError);
    });
  });
});
