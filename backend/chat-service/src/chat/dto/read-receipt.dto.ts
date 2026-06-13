import { IsUUID, IsNotEmpty, IsArray } from 'class-validator';

export class ReadReceiptDto {
  @IsUUID()
  @IsNotEmpty()
  bookingId: string;

  @IsArray()
  @IsUUID(undefined, { each: true })
  @IsNotEmpty()
  messageIds: string[];
}
