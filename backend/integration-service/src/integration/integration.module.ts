import { Module } from '@nestjs/common';
import { IntegrationController } from './controllers/integration.controller';
import { AdminController } from './controllers/admin.controller';
import { IntegrationOrchestratorService } from './services/integration-orchestrator.service';
import { AdminService } from './services/admin.service';
import { RedisEventBusService } from './services/redis-event-bus.service';
import {
  BookingServiceClient,
  ChatServiceClient,
  NotificationServiceClient,
  PaymentServiceClient,
  TrackingServiceClient,
} from './clients/http-clients';

@Module({
  controllers: [IntegrationController, AdminController],
  providers: [
    IntegrationOrchestratorService,
    AdminService,
    RedisEventBusService,
    BookingServiceClient,
    ChatServiceClient,
    NotificationServiceClient,
    PaymentServiceClient,
    TrackingServiceClient,
  ],
  exports: [IntegrationOrchestratorService, AdminService, RedisEventBusService],
})
export class IntegrationModule {}
