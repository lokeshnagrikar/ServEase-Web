import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TopUpWalletDto } from './dto/topup-wallet.dto';
import { ProfileService } from '../profile/profile.service';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
  ) {}

  async topUp(userId: string, dto: TopUpWalletDto) {
    let wallet = await this.prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      wallet = await this.prisma.wallet.create({
        data: {
          userId,
          balance: 0,
        },
      });
    }

    const updatedBalance = Number(wallet.balance) + dto.amount;

    await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { userId },
        data: { balance: updatedBalance },
      }),
      this.prisma.walletTransaction.create({
        data: {
          walletId: wallet.id,
          transactionType: 'CREDIT',
          amount: dto.amount,
          description: 'Loaded funds via Cards/UPI',
        },
      }),
    ]);

    return this.profileService.getProfile(userId);
  }
}
