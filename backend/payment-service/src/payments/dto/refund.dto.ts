import { IsUUID, IsNumber, IsOptional, IsNotEmpty, IsPositive } from 'class-validator';

export class RefundDto {
  @IsUUID()
  @IsNotEmpty()
  bookingId: string;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  amount?: number;
}
