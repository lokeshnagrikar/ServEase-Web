import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WsException
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { TypingIndicatorDto } from './dto/typing-indicator.dto';
import { ReadReceiptDto } from './dto/read-receipt.dto';
import { UseGuards, Logger } from '@nestjs/common';
import { WsJwtGuard } from './guards/ws-jwt.guard';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly chatService: ChatService,
    private readonly jwtService: JwtService,
  ) {}

  // Authenticate client connection and set online state
  async handleConnection(client: Socket) {
    try {
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Connection rejected: Missing token from client ${client.id}`);
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_ACCESS_SECRET,
      });

      client.data.user = payload;
      await this.chatService.setUserOnline(payload.id);
      
      // Join personal user room for targeted notifications
      client.join(payload.id);

      this.logger.log(`Client connection accepted: ${client.id} (user: ${payload.id})`);
    } catch (err) {
      this.logger.error(`Authentication failed for client ${client.id}: ${err.message}`);
      client.disconnect();
    }
  }

  // Clear online state on disconnect
  async handleDisconnect(client: Socket) {
    const user = client.data.user;
    if (user) {
      await this.chatService.setUserOffline(user.id);
      this.logger.log(`Client disconnected: ${client.id} (user: ${user.id})`);
    }
  }

  // Join a booking-based conversation room with authorization checks
  @SubscribeMessage('joinRoom')
  @UseGuards(WsJwtGuard)
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody('bookingId') bookingId: string,
  ) {
    const user = client.data.user;
    const booking = await this.chatService['prisma'].booking.findUnique({
      where: { id: bookingId },
      include: { customer: true, vendor: true },
    });

    if (!booking) {
      throw new WsException('Booking not found');
    }

    const isCustomer = booking.customer.userId === user.id;
    const isVendor = booking.vendor.userId === user.id;

    if (!isCustomer && !isVendor) {
      throw new WsException('Unauthorized: You are not assigned to this booking');
    }

    client.join(bookingId);
    this.logger.log(`User ${user.id} joined room ${bookingId}`);
    return { room: bookingId };
  }

  // Handle message send & broadcast to booking room
  @SubscribeMessage('sendMessage')
  @UseGuards(WsJwtGuard)
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CreateMessageDto,
  ) {
    const user = client.data.user;
    
    // Verify room membership first
    const rooms = Array.from(client.rooms);
    if (!rooms.includes(dto.bookingId)) {
      throw new WsException('Unauthorized: You must join the booking room before sending messages');
    }

    const message = await this.chatService.createMessage(user.id, dto);
    this.server.to(dto.bookingId).emit('messageReceived', message);
    return message;
  }

  // Real-time typing indicators
  @SubscribeMessage('typing')
  @UseGuards(WsJwtGuard)
  async handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: TypingIndicatorDto,
  ) {
    const user = client.data.user;
    client.to(dto.bookingId).emit('typingStatus', {
      bookingId: dto.bookingId,
      senderId: user.id,
      isTyping: dto.isTyping,
    });
  }

  // Real-time read receipts updates
  @SubscribeMessage('readReceipt')
  @UseGuards(WsJwtGuard)
  async handleReadReceipt(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: ReadReceiptDto,
  ) {
    const user = client.data.user;
    await this.chatService.updateReadStatus(dto.bookingId, dto.messageIds);
    client.to(dto.bookingId).emit('readReceiptReceived', {
      bookingId: dto.bookingId,
      messageIds: dto.messageIds,
      readBy: user.id,
    });
    return { success: true };
  }

  private extractToken(client: Socket): string | null {
    if (client.handshake?.auth?.token) {
      return client.handshake.auth.token.replace('Bearer ', '');
    }
    const authHeader = client.handshake?.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    return null;
  }
}
