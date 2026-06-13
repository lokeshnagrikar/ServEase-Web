import { Controller, Get, Put, Post, Body, UseGuards } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { AddressService } from '../address/address.service';
import { SettingsService } from '../settings/settings.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CreateAddressDto } from '../address/dto/create-address.dto';
import { UpdateSettingsDto } from '../settings/dto/update-settings.dto';
import { JwtAuthGuard } from '../guards/auth.guard';
import { GetUser } from '../decorators/get-user.decorator';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(
    private readonly profileService: ProfileService,
    private readonly addressService: AddressService,
    private readonly settingsService: SettingsService,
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

  @Post('addresses')
  async addAddress(
    @GetUser('id') userId: string,
    @Body() dto: CreateAddressDto,
  ) {
    const data = await this.addressService.addAddress(userId, dto);
    return {
      success: true,
      data,
    };
  }

  @Put('settings')
  async updateSettings(
    @GetUser('id') userId: string,
    @Body() dto: UpdateSettingsDto,
  ) {
    const data = await this.settingsService.updateSettings(userId, dto);
    return {
      success: true,
      data,
    };
  }
}
