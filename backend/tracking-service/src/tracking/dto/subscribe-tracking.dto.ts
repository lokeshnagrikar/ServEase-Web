import { IsNotEmpty, IsUUID } from 'class-validator';

export class SubscribeTrackingDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;
}
