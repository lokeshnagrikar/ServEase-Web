import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum BookingStatus {
  CREATED = 'CREATED',
  SEARCHING_VENDOR = 'SEARCHING_VENDOR',
  ACCEPTED = 'ACCEPTED',
  EN_ROUTE = 'EN_ROUTE',
  ARRIVED = 'ARRIVED',
  STARTED = 'STARTED',
  COMPLETED = 'COMPLETED',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export class UpdateStatusDto {
  @IsEnum(BookingStatus)
  @IsNotEmpty()
  status: BookingStatus;

  @IsString()
  @IsOptional()
  remarks?: string;
}
