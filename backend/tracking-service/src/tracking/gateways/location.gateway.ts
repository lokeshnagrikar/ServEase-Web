import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards, UsePipes, ValidationPipe, Logger } from '@nestjs/common';
import { WsJwtGuard } from '../guards/ws-jwt.guard';
import { TrackingService } from '../services/tracking.service';
import { LocationUpdateDto } from '../dto/location-update.dto';
import { SubscribeTrackingDto } from '../dto/subscribe-tracking.dto';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/tracking',
})
export class LocationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(LocationGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(private readonly trackingService: TrackingService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected to tracking namespace: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected from tracking namespace: ${client.id}`);
  }

  /**
   * Customers and admins subscribe to real-time location stream for a booking
   */
  @UseGuards(WsJwtGuard)
  @SubscribeMessage('subscribeTracking')
  @UsePipes(new ValidationPipe({ transform: true }))
  async handleSubscribe(
    @MessageBody() dto: SubscribeTrackingDto,
    @ConnectedSocket() client: Socket,
  ) {
    const roomName = `booking:${dto.bookingId}`;
    await client.join(roomName);
    this.logger.log(`Client ${client.id} subscribed to tracking for room: ${roomName}`);

    // Send the latest cached/stored tracking state immediately
    try {
      const currentState = await this.trackingService.getTrackingState(dto.bookingId);
      client.emit('trackingUpdate', currentState);
    } catch (err) {
      this.logger.warn(`Failed to send initial tracking state: ${err.message}`);
    }
  }

  /**
   * Vendors publish their live coordinate updates
   */
  @UseGuards(WsJwtGuard)
  @SubscribeMessage('updateLocation')
  @UsePipes(new ValidationPipe({ transform: true }))
  async handleUpdateLocation(
    @MessageBody() dto: LocationUpdateDto,
    @ConnectedSocket() client: Socket,
  ) {
    try {
      this.logger.debug(`Location update from vendor for booking ${dto.bookingId}: ${dto.latitude}, ${dto.longitude}`);
      
      // Calculate remaining route, ETA, and save coordinates
      const trackingState = await this.trackingService.updateLocation(dto);

      // Broadcast update to all clients subscribed to this booking's room
      const roomName = `booking:${dto.bookingId}`;
      this.server.to(roomName).emit('trackingUpdate', trackingState);
    } catch (err) {
      this.logger.error(`Error updating location: ${err.message}`);
      client.emit('error', { message: err.message });
    }
  }
}
