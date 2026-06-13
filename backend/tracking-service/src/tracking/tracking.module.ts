import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TrackingController } from './controllers/tracking.controller';
import { TrackingService } from './services/tracking.service';
import { RedisCacheService } from './services/redis-cache.service';
import { LocationGateway } from './gateways/location.gateway';
import { WsJwtGuard } from './guards/ws-jwt.guard';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_ACCESS_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [TrackingController],
  providers: [
    TrackingService,
    RedisCacheService,
    LocationGateway,
    WsJwtGuard,
  ],
  exports: [TrackingService, RedisCacheService],
})
export class TrackingModule {}
