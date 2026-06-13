import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateAvailabilityDto } from './dto/update-availability.dto';
import { ProfileService } from '../profile/profile.service';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
  ) {}

  async updateAvailability(userId: string, dto: UpdateAvailabilityDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      throw new NotFoundException('Vendor profile not found');
    }

    const vendorId = user.profile.id;

    // Use transaction to overwrite availability slots and update vacation mode flag
    await this.prisma.$transaction([
      this.prisma.vendorAvailability.deleteMany({
        where: { vendorId },
      }),
      this.prisma.vendorAvailability.createMany({
        data: dto.availability.map((item) => ({
          vendorId,
          dayOfWeek: item.day,
          startTime: item.slots[0] || '09:00',
          endTime: item.slots[1] || '18:00',
          isAvailable: true,
        })),
      }),
      this.prisma.vendorProfile.update({
        where: { id: vendorId },
        data: {
          vacationMode: dto.vacationMode ?? undefined,
        },
      }),
    ]);

    return this.profileService.getProfile(userId);
  }
}
