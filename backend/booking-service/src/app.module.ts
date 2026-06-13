import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { BookingsModule } from './bookings/bookings.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [PrismaModule, BookingsModule, HealthModule],
})
export class AppModule {}
