import { IsUUID, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class TopUpWalletDto {
  @IsUUID()
  @IsNotEmpty()
  userId: string;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amount: number;
}
