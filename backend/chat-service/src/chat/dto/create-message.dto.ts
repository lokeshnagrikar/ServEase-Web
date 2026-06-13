import { IsUUID, IsNotEmpty, IsEnum, IsString } from 'class-validator';
import { MessageType } from '@prisma/client-chat';

export class CreateMessageDto {
  @IsUUID()
  @IsNotEmpty()
  bookingId: string;

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsEnum(MessageType)
  @IsNotEmpty()
  messageType: MessageType;
}
