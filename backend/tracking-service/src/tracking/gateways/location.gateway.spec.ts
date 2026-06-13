import { Test, TestingModule } from '@nestjs/testing';
import { LocationGateway } from './location.gateway';
import { TrackingService } from '../services/tracking.service';
import { WsJwtGuard } from '../guards/ws-jwt.guard';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { ExecutionContext } from '@nestjs/common';
import { BookingStatus } from '@prisma/client-tracking';

describe('LocationGateway', () => {
  let gateway: LocationGateway;
  let service: TrackingService;

  const mockTrackingService = {
    updateLocation: jest.fn(),
    getTrackingState: jest.fn(),
  };

  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  const mockSocket = {
    id: 'socket-id',
    join: jest.fn(),
    emit: jest.fn(),
    handshake: {
      auth: { token: 'Bearer valid-token' },
    },
    data: {},
  } as unknown as Socket;

  const mockServer = {
    to: jest.fn().mockReturnThis(),
    emit: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocationGateway,
        { provide: TrackingService, useValue: mockTrackingService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    })
      .overrideGuard(WsJwtGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const client = context.switchToWs().getClient();
          client.data.user = { id: 'user-uuid' };
          return true;
        },
      })
      .compile();

    gateway = module.get<LocationGateway>(LocationGateway);
    service = module.get<TrackingService>(TrackingService);
    gateway.server = mockServer as any;
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleSubscribe', () => {
    it('should join the socket room and return current state', async () => {
      const dto = { bookingId: 'booking-uuid' };
      const currentState = {
        bookingId: 'booking-uuid',
        latitude: 12.9,
        longitude: 77.5,
        bookingStatus: BookingStatus.EN_ROUTE,
      };

      mockTrackingService.getTrackingState.mockResolvedValue(currentState);

      await gateway.handleSubscribe(dto, mockSocket);

      expect(mockSocket.join).toHaveBeenCalledWith('booking:booking-uuid');
      expect(mockTrackingService.getTrackingState).toHaveBeenCalledWith('booking-uuid');
      expect(mockSocket.emit).toHaveBeenCalledWith('trackingUpdate', currentState);
    });
  });

  describe('handleUpdateLocation', () => {
    it('should calculate new state and broadcast to the booking room', async () => {
      const dto = {
        bookingId: 'booking-uuid',
        latitude: 12.91,
        longitude: 77.61,
      };

      const updatedState = {
        bookingId: 'booking-uuid',
        latitude: 12.91,
        longitude: 77.61,
        bookingStatus: BookingStatus.EN_ROUTE,
      };

      mockTrackingService.updateLocation.mockResolvedValue(updatedState);

      await gateway.handleUpdateLocation(dto, mockSocket);

      expect(mockTrackingService.updateLocation).toHaveBeenCalledWith(dto);
      expect(mockServer.to).toHaveBeenCalledWith('booking:booking-uuid');
      expect(mockServer.emit).toHaveBeenCalledWith('trackingUpdate', updatedState);
    });

    it('should emit error if tracking service fails', async () => {
      const dto = {
        bookingId: 'booking-uuid',
        latitude: 12.91,
        longitude: 77.61,
      };

      mockTrackingService.updateLocation.mockRejectedValue(new Error('DB Error'));

      await gateway.handleUpdateLocation(dto, mockSocket);

      expect(mockSocket.emit).toHaveBeenCalledWith('error', { message: 'DB Error' });
    });
  });
});
