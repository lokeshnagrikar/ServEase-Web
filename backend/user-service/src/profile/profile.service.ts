import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    let user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: {
          include: {
            addresses: true,
          },
        },
        wallet: {
          include: {
            transactions: {
              orderBy: { createdAt: 'desc' },
              take: 20,
            },
          },
        },
        settings: true,
      },
    });

    if (!user) {
      // Self-healing initialization on first profile query
      user = await this.prisma.user.create({
        data: {
          id: userId,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          profile: {
            create: {
              firstName: 'Valued',
              lastName: 'Customer',
            },
          },
          wallet: {
            create: {
              balance: 1000.00, // Pre-load 1000 INR as welcoming credits
            },
          },
          settings: {
            create: {},
          },
        },
        include: {
          profile: {
            include: {
              addresses: true,
            },
          },
          wallet: {
            include: {
              transactions: true,
            },
          },
          settings: true,
        },
      });
    }

    // Remap user.wallet.walletTransactions to walletTransactions to keep front-end compatibility
    const { profile, wallet, settings, ...restUser } = user;
    const walletTransactions = wallet?.transactions || [];

    return {
      id: user.id,
      name: profile ? `${profile.firstName} ${profile.lastName}`.trim() : 'Valued Customer',
      email: user.email || '',
      phone: user.phone || '',
      addresses: profile?.addresses || [],
      walletBalance: wallet ? Number(wallet.balance) : 0,
      walletTransactions: walletTransactions.map(tx => ({
        id: tx.id,
        type: tx.transactionType,
        amount: Number(tx.amount),
        description: tx.description,
        createdAt: tx.createdAt,
      })),
      firstName: profile?.firstName || '',
      lastName: profile?.lastName || '',
      profileImage: profile?.profileImage || '',
      gender: profile?.gender || '',
      dateOfBirth: profile?.dateOfBirth || null,
      settings: settings ? {
        pushNotifications: settings.pushNotifications,
        emailNotifications: settings.emailNotifications,
        smsNotifications: settings.smsNotifications,
      } : {
        pushNotifications: true,
        emailNotifications: true,
        smsNotifications: true,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      throw new NotFoundException('User profile not found');
    }

    if (dto.email !== undefined) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { email: dto.email },
      });
    }

    await this.prisma.customerProfile.update({
      where: { userId },
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        profileImage: dto.profileImage,
        gender: dto.gender,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
      },
    });

    return this.getProfile(userId);
  }
}
