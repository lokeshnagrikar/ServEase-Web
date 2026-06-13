import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { BookingStatus } from '@prisma/client-integration';

export class VendorResponseDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;

  @IsNotEmpty()
  @IsUUID()
  vendorId: string;

  @IsNotEmpty()
  @IsBoolean()
  accepted: boolean;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class BookingAssignmentDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;

  @IsNotEmpty()
  @IsUUID()
  vendorId: string;
}

export class BookingLifecycleDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;

  @IsNotEmpty()
  @IsEnum(BookingStatus)
  status: BookingStatus;

  @IsOptional()
  @IsString()
  remarks?: string;
}
