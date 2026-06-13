import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { PaymentsRepository } from './payments.repository';
import { PaymentEventEmitter } from './events/payment-event.emitter';
import { PaymentEventListener } from './events/payment-event.listener';

@Module({
  imports: [PrismaModule],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    PaymentsRepository,
    PaymentEventEmitter,
    PaymentEventListener,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
