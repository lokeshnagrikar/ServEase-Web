import { Test, TestingModule } from '@nestjs/testing';
import { AdminService } from './admin.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BookingServiceClient, PaymentServiceClient } from '../clients/http-clients';
import { BookingStatus, DisputeStatus, PayoutStatus, UserStatus } from '@prisma/client-integration';
import { NotFoundException } from '@nestjs/common';

describe('AdminService', () => {
  let service: AdminService;
  let prisma: PrismaService;
  let bookingClient: BookingServiceClient;
  let paymentClient: PaymentServiceClient;

  const mockPrismaService = {
    user: {
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    vendorProfile: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    customerProfile: {
      findMany: jest.fn(),
    },
    booking: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
    vendorPayout: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    dispute: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockBookingClient = {
    updateStatus: jest.fn(),
  };

  const mockPaymentClient = {
    releasePayout: jest.fn(),
    processRefund: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: BookingServiceClient, useValue: mockBookingClient },
        { provide: PaymentServiceClient, useValue: mockPaymentClient },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    prisma = module.get<PrismaService>(PrismaService);
    bookingClient = module.get<BookingServiceClient>(BookingServiceClient);
    paymentClient = module.get<PaymentServiceClient>(PaymentServiceClient);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAnalytics', () => {
    it('should calculate and compile system metrics', async () => {
      mockPrismaService.user.count.mockResolvedValue(10);
      mockPrismaService.vendorProfile.count.mockResolvedValue(5);
      mockPrismaService.booking.count.mockResolvedValue(20);
      
      const mockBookings = [
        { totalAmount: 100, platformFee: 15 },
        { totalAmount: 200, platformFee: 30 },
      ];
      mockPrismaService.booking.findMany.mockResolvedValue(mockBookings);
      mockPrismaService.vendorPayout.findMany.mockResolvedValue([{ netAmount: 150 }]);

      const result = await service.getAnalytics();

      expect(result).toBeDefined();
      expect(result.kpis.activeUsers).toBe(10);
      expect(result.kpis.totalVolume).toBe(300);
      expect(result.kpis.totalPlatformFees).toBe(45);
      expect(result.kpis.escrowBalance).toBe(150);
    });
  });

  describe('updateVendor', () => {
    it('should throw NotFoundException if vendor does not exist', async () => {
      mockPrismaService.vendorProfile.findUnique.mockResolvedValue(null);

      await expect(service.updateVendor('vendor-id', {})).rejects.toThrow(NotFoundException);
    });

    it('should update vendor profile and user credentials successfully', async () => {
      const mockVendor = { id: 'vendor-id', userId: 'user-id', businessName: 'Vendor A' };
      mockPrismaService.vendorProfile.findUnique.mockResolvedValue(mockVendor);
      mockPrismaService.vendorProfile.update.mockResolvedValue({
        id: 'vendor-id',
        businessName: 'Vendor A',
        verificationLevel: 3,
        onlineStatus: false,
        user: { status: UserStatus.SUSPENDED },
      });

      const result = await service.updateVendor('vendor-id', { verificationLevel: 3, status: UserStatus.SUSPENDED });

      expect(result).toBeDefined();
      expect(result.verificationLevel).toBe(3);
      expect(result.status).toBe(UserStatus.SUSPENDED);
      expect(mockPrismaService.vendorProfile.update).toHaveBeenCalled();
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-id' },
        data: { status: UserStatus.SUSPENDED },
      });
    });
  });

  describe('resolveDispute', () => {
    const mockDispute = {
      id: 'dispute-id',
      bookingId: 'booking-id',
      customerId: 'customer-id',
      vendorId: 'vendor-id',
    };

    it('should resolve dispute via refund when requested', async () => {
      mockPrismaService.dispute.findUnique.mockResolvedValue(mockDispute);
      mockPrismaService.dispute.update.mockResolvedValue({ status: DisputeStatus.RESOLVED });

      await service.resolveDispute('dispute-id', { resolutionType: 'REFUND' });

      expect(paymentClient.processRefund).toHaveBeenCalledWith('booking-id', 'Dispute Refund');
      expect(bookingClient.updateStatus).toHaveBeenCalledWith(
        'booking-id',
        BookingStatus.REFUNDED,
        'Dispute resolved via Refund'
      );
      expect(mockPrismaService.dispute.update).toHaveBeenCalledWith({
        where: { id: 'dispute-id' },
        data: { status: DisputeStatus.RESOLVED, resolvedAt: expect.any(Date) },
      });
    });

    it('should resolve dispute via release payout when requested', async () => {
      mockPrismaService.dispute.findUnique.mockResolvedValue(mockDispute);
      mockPrismaService.dispute.update.mockResolvedValue({ status: DisputeStatus.RESOLVED });

      await service.resolveDispute('dispute-id', { resolutionType: 'RELEASE_PAYOUT' });

      expect(paymentClient.releasePayout).toHaveBeenCalledWith('booking-id');
      expect(bookingClient.updateStatus).toHaveBeenCalledWith(
        'booking-id',
        BookingStatus.CONFIRMED,
        'Dispute resolved via Payout'
      );
    });
  });
});
