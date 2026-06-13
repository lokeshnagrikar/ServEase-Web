import { IsUUID, IsEnum, IsNotEmpty, IsOptional, IsString, IsNumber, IsDateString } from 'class-validator';

export enum BookingType {
  INSTANT = 'INSTANT',
  SCHEDULED = 'SCHEDULED',
}

export class CreateBookingDto {
  @IsUUID()
  @IsNotEmpty()
  customerId: string;

  @IsUUID()
  @IsNotEmpty()
  vendorId: string;

  @IsUUID()
  @IsNotEmpty()
  subcategoryId: string;

  @IsEnum(BookingType)
  @IsNotEmpty()
  bookingType: BookingType;

  @IsDateString()
  @IsNotEmpty()
  scheduledDate: string;

  @IsNumber()
  @IsNotEmpty()
  totalAmount: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
