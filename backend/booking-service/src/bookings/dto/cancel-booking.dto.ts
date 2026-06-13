import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum CancelledByRole {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
  ADMIN = 'ADMIN',
}

export class CancelBookingDto {
  @IsEnum(CancelledByRole)
  @IsNotEmpty()
  cancelledBy: CancelledByRole;

  @IsString()
  @IsOptional()
  remarks?: string;
}
