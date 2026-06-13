import { IsUUID, IsNumber, IsNotEmpty, IsPositive } from 'class-validator';

export class CreateOrderDto {
  @IsUUID()
  @IsNotEmpty()
  bookingId: string;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amount: number;
}
