import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PaymentEventEmitter } from './payment-event.emitter';

@Injectable()
export class PaymentEventListener implements OnModuleInit {
  private readonly logger = new Logger(PaymentEventListener.name);

  constructor(private readonly eventEmitter: PaymentEventEmitter) {}

  onModuleInit() {
    // 1. Listen for successful payments
    this.eventEmitter.on('payment.success', (data: { bookingId: string; amount: number; orderId: string }) => {
      this.logger.log(
        `Event [payment.success]: Payment for booking ${data.bookingId} of ₹${data.amount} succeeded (Order ID: ${data.orderId})`
      );
    });

    // 2. Listen for failed payments
    this.eventEmitter.on('payment.failed', (data: { bookingId: string; orderId: string; reason: string }) => {
      this.logger.warn(
        `Event [payment.failed]: Payment for booking ${data.bookingId} (Order ID: ${data.orderId}) failed: ${data.reason}`
      );
    });

    // 3. Listen for refunded payments
    this.eventEmitter.on('payment.refunded', (data: { bookingId: string; amount: number; refundReference: string }) => {
      this.logger.log(
        `Event [payment.refunded]: Booking ${data.bookingId} refunded ₹${data.amount} (Refund Ref: ${data.refundReference})`
      );
    });

    // 4. Listen for payouts processed
    this.eventEmitter.on('payout.processed', (data: { bookingId: string; vendorId: string; netAmount: number; payoutRef: string }) => {
      this.logger.log(
        `Event [payout.processed]: Escrow payout of ₹${data.netAmount} released to Vendor ${data.vendorId} for Booking ${data.bookingId} (Ref: ${data.payoutRef})`
      );
    });
  }
}
