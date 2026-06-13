import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { IntegrationModule } from './integration/integration.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [PrismaModule, IntegrationModule, HealthModule],
})
export class AppModule {}
