import { IsNumber, Min } from 'class-validator';

export class TopUpWalletDto {
  @IsNumber()
  @Min(1, { message: 'Top up amount must be at least 1 INR' })
  amount!: number;
}
