import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { ProfileController } from './profile/profile.controller';
import { ProfileService } from './profile/profile.service';
import { AvailabilityService } from './availability/availability.service';
import { CategoryController } from './category/category.controller';
import { CategoryService } from './category/category.service';
import { VerificationController } from './verification/verification.controller';
import { VerificationService } from './verification/verification.service';
import { HealthModule } from './health/health.module';

@Module({
  imports: [PrismaModule, HealthModule],
  controllers: [ProfileController, CategoryController, VerificationController],
  providers: [ProfileService, AvailabilityService, CategoryService, VerificationService],
})
export class AppModule {}
