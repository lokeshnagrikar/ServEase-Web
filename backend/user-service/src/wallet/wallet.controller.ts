import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { TopUpWalletDto } from './dto/topup-wallet.dto';
import { JwtAuthGuard } from '../guards/auth.guard';
import { GetUser } from '../decorators/get-user.decorator';

@Controller('wallet')
@UseGuards(JwtAuthGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post('topup')
  async topUp(
    @GetUser('id') userId: string,
    @Body() dto: TopUpWalletDto,
  ) {
    const data = await this.walletService.topUp(userId, dto);
    return {
      success: true,
      data,
    };
  }
}
