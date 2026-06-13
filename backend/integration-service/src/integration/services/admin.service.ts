import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BookingStatus, DisputeStatus, PayoutStatus, UserStatus } from '@prisma/client-integration';
import { BookingServiceClient, PaymentServiceClient } from '../clients/http-clients';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly bookingClient: BookingServiceClient,
    private readonly paymentClient: PaymentServiceClient,
  ) {}

  /**
   * Fetch Dashboard Analytics Overview
   */
  async getAnalytics() {
    const activeUsers = await this.prisma.user.count({
      where: { role: 'CUSTOMER', status: UserStatus.ACTIVE },
    });

    const registeredVendors = await this.prisma.vendorProfile.count();
    
    const verifiedVendors = await this.prisma.vendorProfile.count({
      where: { verificationLevel: { gte: 3 } },
    });

    const totalBookings = await this.prisma.booking.count();

    // Volume and fees from completed bookings
    const completedBookings = await this.prisma.booking.findMany({
      where: {
        status: { in: [BookingStatus.COMPLETED, BookingStatus.CONFIRMED] },
      },
      select: {
        totalAmount: true,
        platformFee: true,
      },
    });

    const totalVolume = completedBookings.reduce((sum, b) => sum + Number(b.totalAmount), 0);
    const totalPlatformFees = completedBookings.reduce((sum, b) => sum + Number(b.platformFee), 0);

    const pendingPayouts = await this.prisma.vendorPayout.findMany({
      where: { status: PayoutStatus.PENDING },
      select: { netAmount: true },
    });

    const escrowBalance = pendingPayouts.reduce((sum, p) => sum + Number(p.netAmount), 0);

    // Group bookings by category for graph
    const bookings = await this.prisma.booking.findMany({
      include: {
        subcategory: {
          include: { category: true },
        },
      },
    });

    const categoryCounts: Record<string, number> = {};
    bookings.forEach((b) => {
      const catName = b.subcategory?.category?.name || 'Other';
      categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
    });

    const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({
      name,
      value,
    }));

    // Generate monthly revenue logs
    const monthlyRevenue = [
      { name: 'Jan', bookings: 5, revenue: 1500, fees: 225 },
      { name: 'Feb', bookings: 8, revenue: 2400, fees: 360 },
      { name: 'Mar', bookings: 12, revenue: 3800, fees: 570 },
      { name: 'Apr', bookings: 19, revenue: 5900, fees: 885 },
      { name: 'May', bookings: 25, revenue: 8400, fees: 1260 },
      { name: 'Jun', bookings: totalBookings, revenue: totalVolume, fees: totalPlatformFees },
    ];

    return {
      kpis: {
        activeUsers,
        registeredVendors,
        verifiedVendors,
        totalBookings,
        totalVolume,
        totalPlatformFees,
        escrowBalance,
      },
      monthlyRevenue,
      categoryData,
    };
  }

  /**
   * Fetch All Vendors list
   */
  async getVendors() {
    const list = await this.prisma.vendorProfile.findMany({
      include: {
        user: {
          select: { status: true, email: true, phone: true },
        },
      },
    });

    return list.map((v) => ({
      id: v.id,
      businessName: v.businessName,
      firstName: v.businessName.split(' ')[0] || '',
      lastName: v.businessName.split(' ').slice(1).join(' ') || '',
      category: 'Home Services',
      subcategory: 'General',
      rating: Number(v.rating),
      experienceYears: v.experienceYears,
      hourlyRate: v.hourlyRate ? Number(v.hourlyRate) : 0,
      totalReviews: v.totalReviews,
      completedJobs: v.completedJobs,
      verificationLevel: v.verificationLevel,
      onlineStatus: v.onlineStatus,
      profileImage: v.profileImage || '',
      bio: v.bio || '',
      status: v.user?.status || UserStatus.ACTIVE,
      email: v.user?.email || '',
      phone: v.user?.phone || '',
      documents: [
        { type: 'AADHAAR', status: v.verificationLevel >= 2 ? 'APPROVED' : 'PENDING', url: '#' },
        { type: 'PAN', status: v.verificationLevel >= 3 ? 'APPROVED' : 'PENDING', url: '#' },
      ],
    }));
  }

  /**
   * Update Vendor status / verificationLevel
   */
  async updateVendor(id: string, body: any) {
    const vendor = await this.prisma.vendorProfile.findUnique({
      where: { id },
    });

    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found.`);
    }

    // Update Vendor Profile fields
    const profileData: any = {};
    if (body.verificationLevel !== undefined) {
      profileData.verificationLevel = body.verificationLevel;
    }
    if (body.businessName !== undefined) {
      profileData.businessName = body.businessName;
    }

    const updatedVendor = await this.prisma.vendorProfile.update({
      where: { id },
      data: profileData,
      include: {
        user: true,
      },
    });

    // Update User credentials status (if changed)
    if (body.status !== undefined) {
      await this.prisma.user.update({
        where: { id: vendor.userId },
        data: { status: body.status },
      });
      updatedVendor.user.status = body.status;
    }

    return {
      id: updatedVendor.id,
      businessName: updatedVendor.businessName,
      verificationLevel: updatedVendor.verificationLevel,
      onlineStatus: updatedVendor.onlineStatus,
      status: updatedVendor.user?.status,
    };
  }

  /**
   * Fetch All Users list
   */
  async getUsers() {
    const customers = await this.prisma.customerProfile.findMany({
      include: {
        user: {
          select: { status: true, email: true, phone: true, createdAt: true },
        },
      },
    });

    return customers.map((c) => ({
      id: c.userId, // use userId to match frontend expectations
      name: `${c.firstName} ${c.lastName}`,
      email: c.user?.email || '',
      phone: c.user?.phone || '',
      role: 'CUSTOMER',
      status: c.user?.status || UserStatus.ACTIVE,
      walletBalance: 0,
      walletTransactions: [],
      createdAt: c.user?.createdAt.toISOString() || new Date().toISOString(),
    }));
  }

  /**
   * Update User Status
   */
  async updateUser(id: string, body: any) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found.`);
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { status: body.status },
    });

    return {
      id: updatedUser.id,
      status: updatedUser.status,
    };
  }

  /**
   * Fetch All Bookings
   */
  async getBookings() {
    const list = await this.prisma.booking.findMany({
      include: {
        customer: true,
        vendor: true,
        subcategory: {
          include: { category: true },
        },
      },
    });

    return list.map((b) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      vendorId: b.vendorId,
      vendorName: b.vendor?.businessName || 'General Vendor',
      vendorImage: b.vendor?.profileImage || '',
      customerId: b.customerId,
      customerName: b.customer ? `${b.customer.firstName} ${b.customer.lastName}` : 'Customer',
      category: b.subcategory?.category?.name || 'Home Services',
      subcategory: b.subcategory?.name || 'General',
      scheduledDate: b.scheduledDate.toISOString().split('T')[0],
      scheduledTime: b.scheduledDate.toISOString().split('T')[1]?.substring(0, 5) || '10:00',
      status: b.status,
      totalAmount: Number(b.totalAmount),
      platformFee: Number(b.platformFee),
      notes: b.notes || '',
      createdAt: b.createdAt.toISOString(),
      tracking: {
        lat: 12.9716,
        lng: 77.5946,
        etaMinutes: 15,
      },
    }));
  }

  /**
   * Fetch Payout Ledger
   */
  async getPayouts() {
    const payouts = await this.prisma.vendorPayout.findMany({
      include: {
        vendor: true,
        booking: true,
      },
    });

    return payouts.map((p) => ({
      id: p.id,
      bookingId: p.bookingId,
      bookingNumber: p.booking?.bookingNumber || 'SE-0000',
      vendorId: p.vendorId,
      vendorName: p.vendor?.businessName || 'Vendor',
      grossAmount: Number(p.grossAmount),
      platformFee: Number(p.platformFee),
      netAmount: Number(p.netAmount),
      status: p.status,
      payoutRef: p.payoutRef || '',
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
    }));
  }

  /**
   * Manually settle a payout
   */
  async settlePayout(id: string) {
    const payout = await this.prisma.vendorPayout.findUnique({
      where: { id },
    });

    if (!payout) {
      throw new NotFoundException(`Payout ID ${id} not found.`);
    }

    // Call payment service trigger
    const result = await this.paymentClient.releasePayout(payout.bookingId);
    
    // Update local DB representation
    const updated = await this.prisma.vendorPayout.update({
      where: { id },
      data: {
        status: PayoutStatus.PAID,
        paidAt: new Date(),
        payoutRef: `pay_rzp_manual_${Math.random().toString(36).substring(2, 10)}`,
      },
    });

    return updated;
  }

  /**
   * Fetch All Disputes
   */
  async getDisputes() {
    const disputes = await this.prisma.dispute.findMany({
      include: {
        booking: true,
        customer: true,
        vendor: true,
      },
    });

    return disputes.map((d) => ({
      id: d.id,
      bookingId: d.bookingId,
      bookingNumber: d.booking?.bookingNumber || 'SE-0000',
      customerId: d.customerId,
      customerName: d.customer ? `${d.customer.firstName} ${d.customer.lastName}` : 'Customer',
      vendorId: d.vendorId,
      vendorName: d.vendor?.businessName || 'Vendor',
      reason: d.reason,
      status: d.status,
      createdAt: d.createdAt.toISOString(),
      resolvedAt: d.resolvedAt ? d.resolvedAt.toISOString() : null,
    }));
  }

  /**
   * Resolve Dispute
   */
  async resolveDispute(id: string, body: { resolutionType: 'REFUND' | 'RELEASE_PAYOUT' | 'DISMISS' }) {
    const dispute = await this.prisma.dispute.findUnique({
      where: { id },
    });

    if (!dispute) {
      throw new NotFoundException(`Dispute with ID ${id} not found.`);
    }

    if (body.resolutionType === 'REFUND') {
      // 1. Process refund via payment-service
      await this.paymentClient.processRefund(dispute.bookingId, 'Dispute Refund');

      // 2. Mark booking as REFUNDED
      await this.bookingClient.updateStatus(dispute.bookingId, BookingStatus.REFUNDED, 'Dispute resolved via Refund');
    } else if (body.resolutionType === 'RELEASE_PAYOUT') {
      // 1. Settle escrow payout via payment-service
      await this.paymentClient.releasePayout(dispute.bookingId);

      // 2. Mark booking as CONFIRMED
      await this.bookingClient.updateStatus(dispute.bookingId, BookingStatus.CONFIRMED, 'Dispute resolved via Payout');
    }

    // Update dispute status
    const updated = await this.prisma.dispute.update({
      where: { id },
      data: {
        status: DisputeStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    return updated;
  }

  private mockSettings = {
    platformFeePercent: 15,
    sandboxMode: true
  };

  async getSettings() {
    return {
      success: true,
      data: this.mockSettings
    };
  }

  async updateSettings(body: any) {
    if (body.platformFeePercent !== undefined) {
      this.mockSettings.platformFeePercent = Number(body.platformFeePercent);
    }
    if (body.sandboxMode !== undefined) {
      this.mockSettings.sandboxMode = Boolean(body.sandboxMode);
    }
    return {
      success: true,
      data: this.mockSettings
    };
  }
}
