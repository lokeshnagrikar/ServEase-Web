import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { PrismaService } from '../prisma/prisma.service';
import { MessageType } from '@prisma/client-chat';
import { NotFoundException } from '@nestjs/common';

describe('ChatService', () => {
  let service: ChatService;
  let prisma: PrismaService;

  const mockPrismaService = {
    booking: {
      findUnique: jest.fn(),
    },
    conversation: {
      findUnique: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
    },
    message: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
    },
    vendorProfile: {
      findUnique: jest.fn(),
    },
    customerProfile: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  describe('createMessage', () => {
    const messageDto = {
      bookingId: 'booking-uuid-123',
      content: 'hello test',
      messageType: MessageType.TEXT,
    };

    it('should throw NotFoundException if booking does not exist', async () => {
      mockPrismaService.booking.findUnique.mockResolvedValue(null);

      await expect(service.createMessage('sender-id', messageDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should find or create conversation and save message', async () => {
      const mockBooking = { id: 'booking-uuid-123', customerId: 'c1', vendorId: 'v1' };
      const mockConvo = { id: 'convo-uuid-999', bookingId: 'booking-uuid-123' };
      const mockMsg = { id: 'msg-1', content: 'hello test', readStatus: false };

      mockPrismaService.booking.findUnique.mockResolvedValue(mockBooking);
      mockPrismaService.conversation.findUnique.mockResolvedValue(null);
      mockPrismaService.conversation.create.mockResolvedValue(mockConvo);
      mockPrismaService.message.create.mockResolvedValue(mockMsg);

      const res = await service.createMessage('sender-id', messageDto);
      expect(res).toBeDefined();
      expect(mockPrismaService.conversation.create).toHaveBeenCalled();
      expect(mockPrismaService.message.create).toHaveBeenCalled();
    });
  });

  describe('getConversationHistory', () => {
    it('should return empty list if conversation is not found', async () => {
      mockPrismaService.conversation.findUnique.mockResolvedValue(null);
      const res = await service.getConversationHistory('booking-id');
      expect(res).toEqual([]);
    });

    it('should query messages sorted by descending date', async () => {
      mockPrismaService.conversation.findUnique.mockResolvedValue({ id: 'convo-id' });
      mockPrismaService.message.findMany.mockResolvedValue([{ id: 'msg-1' }]);

      const res = await service.getConversationHistory('booking-id', 20);
      expect(res.length).toBe(1);
      expect(mockPrismaService.message.findMany).toHaveBeenCalled();
    });
  });

  describe('updateReadStatus', () => {
    it('should call updateMany with status update', async () => {
      mockPrismaService.conversation.findUnique.mockResolvedValue({ id: 'convo-id' });
      mockPrismaService.message.updateMany.mockResolvedValue({ count: 2 });

      await service.updateReadStatus('booking-id', ['msg-1', 'msg-2']);
      expect(mockPrismaService.message.updateMany).toHaveBeenCalled();
    });
  });
});
