import { Controller, Post, Get, Patch, Body, Param, UsePipes, ValidationPipe } from '@nestjs/common';
import { NotificationService } from './services/notification.service';
import { SendNotificationDto } from './dto/send-notification.dto';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationService: NotificationService) {}

  // Trigger immediate notifications (Push/SMS/Email/In-App)
  @Post('send')
  @UsePipes(new ValidationPipe({ transform: true }))
  async send(@Body() sendNotificationDto: SendNotificationDto) {
    return this.notificationService.sendNotification(sendNotificationDto);
  }

  // Fetch In-App notifications listing for specific user
  @Get('user/:userId')
  async getUserNotifications(@Param('userId') userId: string) {
    return this.notificationService.getUserNotifications(userId);
  }

  // Mark In-App notification as read
  @Patch(':id/read')
  async markRead(@Param('id') id: string) {
    return this.notificationService.markAsRead(id);
  }
}
