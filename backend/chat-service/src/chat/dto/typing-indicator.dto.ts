import { IsUUID, IsNotEmpty, IsBoolean } from 'class-validator';

export class TypingIndicatorDto {
  @IsUUID()
  @IsNotEmpty()
  bookingId: string;

  @IsBoolean()
  @IsNotEmpty()
  isTyping: boolean;
}
