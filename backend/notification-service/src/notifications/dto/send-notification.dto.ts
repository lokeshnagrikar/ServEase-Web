import { IsUUID, IsNotEmpty, IsArray, IsEnum, IsObject, IsOptional } from 'class-validator';

export enum NotificationChannel {
  PUSH = 'PUSH',
  SMS = 'SMS',
  EMAIL = 'EMAIL',
  IN_APP = 'IN_APP',
}

export enum NotificationType {
  BOOKING_CREATED = 'BOOKING_CREATED',
  BOOKING_ACCEPTED = 'BOOKING_ACCEPTED',
  VENDOR_ARRIVED = 'VENDOR_ARRIVED',
  WORK_STARTED = 'WORK_STARTED',
  WORK_COMPLETED = 'WORK_COMPLETED',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  REFUND_ISSUED = 'REFUND_ISSUED',
  NEW_MESSAGE = 'NEW_MESSAGE',
  REVIEW_RECEIVED = 'REVIEW_RECEIVED',
}

export class SendNotificationDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @IsEnum(NotificationType)
  @IsNotEmpty()
  notificationType: NotificationType;

  @IsArray()
  @IsEnum(NotificationChannel, { each: true })
  @IsNotEmpty()
  channels: NotificationChannel[];

  @IsObject()
  @IsOptional()
  data?: Record<string, string>;
}
