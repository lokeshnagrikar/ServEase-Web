import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { TrackingModule } from './tracking/tracking.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [PrismaModule, TrackingModule, HealthModule],
})
export class AppModule {}
