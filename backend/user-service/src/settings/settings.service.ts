import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { ProfileService } from '../profile/profile.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
  ) {}

  async updateSettings(userId: string, dto: UpdateSettingsDto) {
    await this.prisma.userSettings.upsert({
      where: { userId },
      update: {
        pushNotifications: dto.pushNotifications,
        emailNotifications: dto.emailNotifications,
        smsNotifications: dto.smsNotifications,
      },
      create: {
        userId,
        pushNotifications: dto.pushNotifications ?? true,
        emailNotifications: dto.emailNotifications ?? true,
        smsNotifications: dto.smsNotifications ?? true,
      },
    });

    return this.profileService.getProfile(userId);
  }
}
