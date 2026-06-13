import { IsUUID, IsNotEmpty } from 'class-validator';

export class ProcessPayoutDto {
  @IsUUID()
  @IsNotEmpty()
  bookingId: string;
}
