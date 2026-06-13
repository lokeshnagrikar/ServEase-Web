import { Body, Controller, Get, Param, Patch, Post, Put, UsePipes, ValidationPipe } from '@nestjs/common';
import { AdminService } from '../services/admin.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('analytics')
  async getAnalytics() {
    return this.adminService.getAnalytics();
  }

  @Get('vendors')
  async getVendors() {
    return this.adminService.getVendors();
  }

  @Patch('vendors/:id')
  async updateVendor(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateVendor(id, body);
  }

  @Get('users')
  async getUsers() {
    return this.adminService.getUsers();
  }

  @Patch('users/:id')
  async updateUser(@Param('id') id: string, @Body() body: any) {
    return this.adminService.updateUser(id, body);
  }

  @Get('bookings')
  async getBookings() {
    return this.adminService.getBookings();
  }

  @Get('payouts')
  async getPayouts() {
    return this.adminService.getPayouts();
  }

  @Post('payouts/:id/settle')
  async settlePayout(@Param('id') id: string) {
    return this.adminService.settlePayout(id);
  }

  @Get('disputes')
  async getDisputes() {
    return this.adminService.getDisputes();
  }

  @Post('disputes/:id/resolve')
  async resolveDispute(
    @Param('id') id: string,
    @Body() body: { resolutionType: 'REFUND' | 'RELEASE_PAYOUT' | 'DISMISS' },
  ) {
    return this.adminService.resolveDispute(id, body);
  }

  @Get('settings')
  async getSettings() {
    return this.adminService.getSettings();
  }

  @Put('settings')
  async updateSettings(@Body() body: any) {
    return this.adminService.updateSettings(body);
  }
}
