import { Controller, Get, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { HttpJwtAuthGuard } from './guards/http-jwt-auth.guard';

@Controller('chat')
@UseGuards(HttpJwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  // Get active conversations list
  @Get('conversations')
  async getConversations(@Req() req: any) {
    const user = req.user;
    return this.chatService.getConversationList(user.id, user.role);
  }

  // Get conversation history paginated
  @Get('conversations/:bookingId/history')
  async getHistory(
    @Param('bookingId') bookingId: string,
    @Query('limit') limit?: number,
    @Query('beforeMessageId') beforeMessageId?: string,
  ) {
    const maxLimit = limit ? Math.min(Number(limit), 100) : 50;
    return this.chatService.getConversationHistory(bookingId, maxLimit, beforeMessageId);
  }

  // Get specific user online status
  @Get('users/:id/status')
  async getUserStatus(@Param('id') id: string) {
    const isOnline = await this.chatService.isUserOnline(id);
    return { userId: id, online: isOnline };
  }
}
