import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { AvailabilityService } from '../availability/availability.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateAvailabilityDto } from '../availability/dto/update-availability.dto';
import { JwtAuthGuard } from '../guards/auth.guard';
import { GetUser } from '../decorators/get-user.decorator';

@Controller('vendors/profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  @Get()
  async getProfile(@GetUser('id') userId: string) {
    const data = await this.profileService.getProfile(userId);
    return {
      success: true,
      data,
    };
  }

  @Put()
  async updateProfile(
    @GetUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    const data = await this.profileService.updateProfile(userId, dto);
    return {
      success: true,
      data,
    };
  }

  @Put('availability')
  async updateAvailability(
    @GetUser('id') userId: string,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    const data = await this.availabilityService.updateAvailability(userId, dto);
    return {
      success: true,
      data,
    };
  }
}
