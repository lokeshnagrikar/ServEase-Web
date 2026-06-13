import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { ProfileController } from './profile/profile.controller';
import { ProfileService } from './profile/profile.service';
import { AddressService } from './address/address.service';
import { WalletController } from './wallet/wallet.controller';
import { WalletService } from './wallet/wallet.service';
import { SettingsService } from './settings/settings.service';
import { HealthModule } from './health/health.module';

@Module({
  imports: [PrismaModule, HealthModule],
  controllers: [ProfileController, WalletController],
  providers: [ProfileService, AddressService, WalletService, SettingsService],
})
export class AppModule {}
