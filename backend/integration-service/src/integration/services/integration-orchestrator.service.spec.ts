import { Test, TestingModule } from '@nestjs/testing';
import { IntegrationOrchestratorService } from './integration-orchestrator.service';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisEventBusService } from './redis-event-bus.service';
import {
  BookingServiceClient,
  ChatServiceClient,
  NotificationServiceClient,
  PaymentServiceClient,
  TrackingServiceClient,
} from '../clients/http-clients';
import { BookingStatus } from '@prisma/client-integration';

describe('IntegrationOrchestratorService', () => {
  let service: IntegrationOrchestratorService;
  let prisma: PrismaService;
  let eventBus: RedisEventBusService;
  let bookingClient: BookingServiceClient;
  let chatClient: ChatServiceClient;
  let notificationClient: NotificationServiceClient;
  let paymentClient: PaymentServiceClient;

  const mockPrismaService = {
    booking: {
      findUnique: jest.fn(),
    },
    vendorProfile: {
      findUnique: jest.fn(),
    },
    customerProfile: {
      findUnique: jest.fn(),
    },
  };

  const mockEventBus = {
    subscribe: jest.fn().mockResolvedValue(null),
    publish: jest.fn().mockResolvedValue(null),
  };

  const mockBookingClient = {
    assignVendor: jest.fn(),
    updateStatus: jest.fn(),
  };

  const mockChatClient = {
    initializeConversation: jest.fn(),
  };

  const mockNotificationClient = {
    sendNotification: jest.fn(),
  };

  const mockPaymentClient = {
    releasePayout: jest.fn(),
    processRefund: jest.fn(),
  };

  const mockTrackingClient = {
    getTracking: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IntegrationOrchestratorService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: RedisEventBusService, useValue: mockEventBus },
        { provide: BookingServiceClient, useValue: mockBookingClient },
        { provide: ChatServiceClient, useValue: mockChatClient },
        { provide: NotificationServiceClient, useValue: mockNotificationClient },
        { provide: PaymentServiceClient, useValue: mockPaymentClient },
        { provide: TrackingServiceClient, useValue: mockTrackingClient },
      ],
    }).compile();

    service = module.get<IntegrationOrchestratorService>(IntegrationOrchestratorService);
    prisma = module.get<PrismaService>(PrismaService);
    eventBus = module.get<RedisEventBusService>(RedisEventBusService);
    bookingClient = module.get<BookingServiceClient>(BookingServiceClient);
    chatClient = module.get<ChatServiceClient>(ChatServiceClient);
    notificationClient = module.get<NotificationServiceClient>(NotificationServiceClient);
    paymentClient = module.get<PaymentServiceClient>(PaymentServiceClient);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('assignVendor', () => {
    it('should assign vendor and trigger notification', async () => {
      const dto = { bookingId: 'booking-id', vendorId: 'vendor-id' };
      const mockBooking = { id: 'booking-id', bookingNumber: 'SE-1234' };
      const mockVendor = { id: 'vendor-id', userId: 'vendor-user-id' };

      mockBookingClient.assignVendor.mockResolvedValue(mockBooking);
      mockPrismaService.vendorProfile.findUnique.mockResolvedValue(mockVendor);

      const result = await service.assignVendor(dto);

      expect(result.success).toBe(true);
      expect(mockBookingClient.assignVendor).toHaveBeenCalledWith('booking-id', 'vendor-id');
      expect(mockNotificationClient.sendNotification).toHaveBeenCalledWith(
        'vendor-user-id',
        'BOOKING_CREATED',
        ['PUSH', 'IN_APP', 'SMS'],
        { bookingId: 'booking-id', bookingNumber: 'SE-1234' }
      );
      expect(mockEventBus.publish).toHaveBeenCalledWith('booking.assigned', expect.any(Object));
    });
  });

  describe('respondToAssignment', () => {
    const acceptDto = {
      bookingId: 'booking-id',
      vendorId: 'vendor-id',
      accepted: true,
    };

    const rejectDto = {
      bookingId: 'booking-id',
      vendorId: 'vendor-id',
      accepted: false,
      remarks: 'No tools available',
    };

    const mockBooking = {
      id: 'booking-id',
      bookingNumber: 'SE-1234',
      customerId: 'customer-id',
      vendorId: 'vendor-id',
    };

    const mockCustomer = {
      id: 'customer-id',
      userId: 'customer-user-id',
    };

    it('should process vendor acceptance successfully', async () => {
      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockBookingClient.updateStatus.mockResolvedValue({ ...mockBooking, status: BookingStatus.ACCEPTED });
      mockChatClient.initializeConversation.mockResolvedValue({ id: 'convo-id' });
      mockPrismaService.customerProfile.findUnique.mockResolvedValue(mockCustomer);

      const result = await service.respondToAssignment(acceptDto);

      expect(result.success).toBe(true);
      expect(result.status).toBe(BookingStatus.ACCEPTED);
      expect(mockBookingClient.updateStatus).toHaveBeenCalledWith('booking-id', BookingStatus.ACCEPTED);
      expect(mockChatClient.initializeConversation).toHaveBeenCalledWith('booking-id', 'customer-id', 'vendor-id');
      expect(mockNotificationClient.sendNotification).toHaveBeenCalledWith(
        'customer-user-id',
        'BOOKING_ACCEPTED',
        ['PUSH', 'IN_APP', 'EMAIL'],
        { bookingId: 'booking-id', bookingNumber: 'SE-1234' }
      );
      expect(mockEventBus.publish).toHaveBeenCalledWith('booking.vendor_accepted', expect.any(Object));
    });

    it('should process vendor rejection successfully', async () => {
      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockBookingClient.updateStatus.mockResolvedValue({ ...mockBooking, status: BookingStatus.SEARCHING_VENDOR });

      const result = await service.respondToAssignment(rejectDto);

      expect(result.success).toBe(true);
      expect(result.status).toBe(BookingStatus.SEARCHING_VENDOR);
      expect(mockBookingClient.updateStatus).toHaveBeenCalledWith(
        'booking-id',
        BookingStatus.SEARCHING_VENDOR,
        'No tools available'
      );
      expect(mockEventBus.publish).toHaveBeenCalledWith('booking.vendor_rejected', expect.any(Object));
    });
  });

  describe('transitionBooking', () => {
    const mockBooking = {
      id: 'booking-id',
      bookingNumber: 'SE-1234',
      customerId: 'customer-id',
      vendorId: 'vendor-id',
      status: BookingStatus.ACCEPTED,
    };

    const mockCustomer = { id: 'customer-id', userId: 'customer-user-id' };
    const mockVendor = { id: 'vendor-id', userId: 'vendor-user-id' };

    beforeEach(() => {
      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockPrismaService.customerProfile.findUnique.mockResolvedValue(mockCustomer);
      mockPrismaService.vendorProfile.findUnique.mockResolvedValue(mockVendor);
    });

    it('should trigger payout on CONFIRMED status', async () => {
      const dto = { bookingId: 'booking-id', status: BookingStatus.CONFIRMED };
      mockBookingClient.updateStatus.mockResolvedValue({ ...mockBooking, status: BookingStatus.CONFIRMED });

      await service.transitionBooking(dto);

      expect(bookingClient.updateStatus).toHaveBeenCalledWith('booking-id', BookingStatus.CONFIRMED, undefined);
      expect(paymentClient.releasePayout).toHaveBeenCalledWith('booking-id');
      expect(notificationClient.sendNotification).toHaveBeenCalledWith(
        'customer-user-id',
        'PAYMENT_SUCCESS',
        ['PUSH', 'IN_APP'],
        expect.any(Object)
      );
      expect(notificationClient.sendNotification).toHaveBeenCalledWith(
        'vendor-user-id',
        'PAYMENT_SUCCESS',
        ['PUSH', 'IN_APP'],
        expect.any(Object)
      );
      expect(mockEventBus.publish).toHaveBeenCalledWith('booking.status_changed', expect.any(Object));
    });

    it('should trigger refund on CANCELLED status', async () => {
      const dto = { bookingId: 'booking-id', status: BookingStatus.CANCELLED, remarks: 'Client request' };
      mockBookingClient.updateStatus.mockResolvedValue({ ...mockBooking, status: BookingStatus.CANCELLED });

      await service.transitionBooking(dto);

      expect(bookingClient.updateStatus).toHaveBeenCalledWith('booking-id', BookingStatus.CANCELLED, 'Client request');
      expect(paymentClient.processRefund).toHaveBeenCalledWith('booking-id', 'Client request');
      expect(notificationClient.sendNotification).toHaveBeenCalledWith(
        'customer-user-id',
        'REFUND_ISSUED',
        ['PUSH', 'IN_APP', 'EMAIL'],
        expect.any(Object)
      );
    });
  });
});
