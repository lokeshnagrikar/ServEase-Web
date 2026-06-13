import { Test, TestingModule } from '@nestjs/testing';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { WsException } from '@nestjs/websockets';

describe('ChatGateway', () => {
  let gateway: ChatGateway;
  let chatService: ChatService;
  let jwtService: JwtService;

  const mockChatService = {
    setUserOnline: jest.fn(),
    setUserOffline: jest.fn(),
    createMessage: jest.fn(),
    updateReadStatus: jest.fn(),
    prisma: {
      booking: {
        findUnique: jest.fn(),
      },
    },
  };

  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatGateway,
        {
          provide: ChatService,
          useValue: mockChatService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    gateway = module.get<ChatGateway>(ChatGateway);
    chatService = module.get<ChatService>(ChatService);
    jwtService = module.get<JwtService>(JwtService);

    jest.clearAllMocks();
  });

  describe('Connection & Disconnection', () => {
    let mockSocket: Partial<Socket>;

    beforeEach(() => {
      mockSocket = {
        id: 'socket-id-111',
        handshake: {
          auth: { token: 'Bearer token-123' },
          headers: {},
        } as any,
        disconnect: jest.fn(),
        join: jest.fn(),
        data: {},
      };
    });

    it('should authenticate connection and set online status in Redis', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({ id: 'user-123' });
      mockChatService.setUserOnline.mockResolvedValue(undefined);

      await gateway.handleConnection(mockSocket as Socket);

      expect(mockJwtService.verifyAsync).toHaveBeenCalled();
      expect(mockChatService.setUserOnline).toHaveBeenCalledWith('user-123');
      expect(mockSocket.join).toHaveBeenCalledWith('user-123');
      expect(mockSocket.data.user).toBeDefined();
    });

    it('should reject connection if token is missing', async () => {
      mockSocket.handshake.auth.token = '';
      
      await gateway.handleConnection(mockSocket as Socket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(mockChatService.setUserOnline).not.toHaveBeenCalled();
    });

    it('should set offline on disconnect', async () => {
      mockSocket.data.user = { id: 'user-123' };
      mockChatService.setUserOffline.mockResolvedValue(undefined);

      await gateway.handleDisconnect(mockSocket as Socket);

      expect(mockChatService.setUserOffline).toHaveBeenCalledWith('user-123');
    });
  });

  describe('WebSocket events', () => {
    let mockSocket: Partial<Socket>;

    beforeEach(() => {
      mockSocket = {
        data: { user: { id: 'user-123' } },
        rooms: new Set(['booking-123']) as any,
        join: jest.fn(),
        to: jest.fn().mockReturnValue({
          emit: jest.fn(),
        }) as any,
      };
    });

    describe('joinRoom', () => {
      it('should throw WsException if user is not booking customer or vendor', async () => {
        mockChatService.prisma.booking.findUnique.mockResolvedValue({
          customerId: 'c-1',
          vendorId: 'v-1',
          customer: { userId: 'c-user' },
          vendor: { userId: 'v-user' },
        });

        await expect(gateway.handleJoinRoom(mockSocket as Socket, 'booking-123')).rejects.toThrow(
          WsException,
        );
      });

      it('should join room if user is verified booking customer', async () => {
        mockChatService.prisma.booking.findUnique.mockResolvedValue({
          customerId: 'c-1',
          vendorId: 'v-1',
          customer: { userId: 'user-123' },
          vendor: { userId: 'v-user' },
        });

        const res = await gateway.handleJoinRoom(mockSocket as Socket, 'booking-123');
        expect(res.room).toBe('booking-123');
        expect(mockSocket.join).toHaveBeenCalledWith('booking-123');
      });
    });
  });
});
