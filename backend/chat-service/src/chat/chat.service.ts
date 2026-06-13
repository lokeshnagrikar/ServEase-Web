import { Injectable, OnModuleInit, OnModuleDestroy, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { createClient } from 'redis';
import { Logger } from '@nestjs/common';

@Injectable()
export class ChatService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ChatService.name);
  private redisClient: ReturnType<typeof createClient> | null = null;
  private readonly fallbackMemoryStore = new Set<string>();

  constructor(private readonly prisma: PrismaService) { }

  async onModuleInit() {
    try {
      const url = process.env.REDIS_URL || 'redis://localhost:6379';
      let initialConnection = true;
      const reconnectStrategy = (retries: number) => {
        if (initialConnection && retries > 1) {
          return new Error('Redis initial connection failed');
        }
        return Math.min(retries * 500, 2000);
      };

      this.redisClient = createClient({
        url,
        socket: { reconnectStrategy }
      });
      this.redisClient.on('error', (err) => {
        if (this.redisClient) {
          this.logger.error('Redis Client Error', err);
        }
      });
      await this.redisClient.connect();
      initialConnection = false;
      this.logger.log('Connected to Redis for tracking online status.');
    } catch (err) {
      this.logger.warn(`Failed to connect to Redis for status tracking: ${err.message}. Falling back to in-memory set.`);
      const c = this.redisClient;
      this.redisClient = null;
      if (c) {
        await c.disconnect().catch(() => {});
      }
    }
  }

  async onModuleDestroy() {
    if (this.redisClient) {
      await this.redisClient.disconnect();
    }
  }

  // Redis-backed User Online status
  async setUserOnline(userId: string): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.sAdd('online_users', userId);
    } else {
      this.fallbackMemoryStore.add(userId);
    }
  }

  async setUserOffline(userId: string): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.sRem('online_users', userId);
    } else {
      this.fallbackMemoryStore.delete(userId);
    }
  }

  async isUserOnline(userId: string): Promise<boolean> {
    if (this.redisClient) {
      return this.redisClient.sIsMember('online_users', userId);
    } else {
      return this.fallbackMemoryStore.has(userId);
    }
  }

  // Create conversation message
  async createMessage(senderId: string, dto: CreateMessageDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${dto.bookingId} not found.`);
    }

    let conversation = await this.prisma.conversation.findUnique({
      where: { bookingId: dto.bookingId },
    });

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: {
          bookingId: dto.bookingId,
          customerId: booking.customerId,
          vendorId: booking.vendorId,
        },
      });
    }

    return this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId,
        messageType: dto.messageType,
        content: dto.content,
        readStatus: false,
      },
      include: {
        sender: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  // Retrieve message history
  async getConversationHistory(bookingId: string, limit = 50, beforeMessageId?: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { bookingId },
    });

    if (!conversation) {
      return [];
    }

    return this.prisma.message.findMany({
      where: {
        conversationId: conversation.id,
      },
      take: limit,
      ...(beforeMessageId && {
        cursor: { id: beforeMessageId },
        skip: 1,
      }),
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        sender: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  // Retrieve active conversations list for user
  async getConversationList(userId: string, role: 'CUSTOMER' | 'VENDOR') {
    let profileField: 'customerId' | 'vendorId' = 'customerId';
    let targetProfileId = '';

    if (role === 'VENDOR') {
      const vendorProfile = await this.prisma.vendorProfile.findUnique({
        where: { userId },
      });
      if (!vendorProfile) return [];
      profileField = 'vendorId';
      targetProfileId = vendorProfile.id;
    } else {
      const customerProfile = await this.prisma.customerProfile.findUnique({
        where: { userId },
      });
      if (!customerProfile) return [];
      profileField = 'customerId';
      targetProfileId = customerProfile.id;
    }

    const conversations = await this.prisma.conversation.findMany({
      where: {
        [profileField]: targetProfileId,
      },
      include: {
        customer: true,
        vendor: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        booking: {
          select: {
            bookingNumber: true,
            status: true,
            subcategory: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return Promise.all(
      conversations.map(async (convo) => {
        const unreadCount = await this.prisma.message.count({
          where: {
            conversationId: convo.id,
            readStatus: false,
            NOT: {
              senderId: userId,
            },
          },
        });

        return {
          id: convo.id,
          bookingId: convo.bookingId,
          bookingNumber: convo.booking.bookingNumber,
          bookingStatus: convo.booking.status,
          serviceName: convo.booking.subcategory.name,
          customerName: `${convo.customer.firstName} ${convo.customer.lastName}`,
          vendorName: convo.vendor.businessName,
          lastMessage: convo.messages[0] || null,
          unreadCount,
        };
      }),
    );
  }

  // Batch read receipts status update
  async updateReadStatus(bookingId: string, messageIds: string[]) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { bookingId },
    });

    if (!conversation) {
      throw new NotFoundException(`Conversation for booking ID ${bookingId} not found.`);
    }

    return this.prisma.message.updateMany({
      where: {
        id: { in: messageIds },
        conversationId: conversation.id,
      },
      data: {
        readStatus: true,
      },
    });
  }
}
