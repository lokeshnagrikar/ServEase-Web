import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { BookingStatus } from '@prisma/client-integration';
import { PrismaService } from '../../prisma/prisma.service';

// Exponential backoff helper for network calls
async function executeWithRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delay = 500,
  logger?: Logger
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      
      // Extract detailed response info if available
      let errorDetail = err.message;
      if (err.response?.data) {
        const detail = typeof err.response.data === 'object' 
          ? JSON.stringify(err.response.data) 
          : err.response.data;
        errorDetail = `HTTP ${err.response.status} - ${detail}`;
      }

      if (attempt >= retries) {
        if (logger) {
          logger.error(`Network request failed after ${retries} attempts. Final error: ${errorDetail}`);
        }
        throw new Error(`Request failed after ${retries} attempts. Details: ${errorDetail}`);
      }

      const backoffDelay = delay * Math.pow(2, attempt - 1);
      if (logger) {
        logger.warn(`Network attempt ${attempt} failed: ${err.message}. Retrying in ${backoffDelay}ms...`);
      }
      await new Promise((res) => setTimeout(res, backoffDelay));
    }
  }
}

@Injectable()
export class BookingServiceClient {
  private readonly logger = new Logger(BookingServiceClient.name);
  private readonly baseUrl = process.env.BOOKING_SERVICE_URL || 'http://localhost:3004';

  async updateStatus(bookingId: string, status: BookingStatus, remarks?: string) {
    return executeWithRetry(
      async () => {
        const response = await axios.patch(`${this.baseUrl}/bookings/${bookingId}/status`, { status, remarks });
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }

  async assignVendor(bookingId: string, vendorId: string) {
    return executeWithRetry(
      async () => {
        const response = await axios.post(`${this.baseUrl}/bookings/${bookingId}/assign`, { vendorId });
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }

  async cancelBooking(bookingId: string, remarks?: string) {
    return executeWithRetry(
      async () => {
        const response = await axios.post(`${this.baseUrl}/bookings/${bookingId}/cancel`, { remarks });
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }
}

@Injectable()
export class ChatServiceClient {
  private readonly logger = new Logger(ChatServiceClient.name);

  constructor(private readonly prisma: PrismaService) {}

  async initializeConversation(bookingId: string, customerId: string, vendorId: string) {
    // Write to PostgreSQL directly to guarantee state integration.
    // Propagate any database errors directly.
    let conversation = await this.prisma.conversation.findUnique({
      where: { bookingId },
    });

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: {
          bookingId,
          customerId,
          vendorId,
        },
      });
      this.logger.log(`Created conversation row in DB for booking ${bookingId}`);
    }
    return conversation;
  }
}

@Injectable()
export class NotificationServiceClient {
  private readonly logger = new Logger(NotificationServiceClient.name);
  private readonly baseUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3007';

  async sendNotification(userId: string, notificationType: string, channels: string[], data?: Record<string, string>) {
    return executeWithRetry(
      async () => {
        const response = await axios.post(`${this.baseUrl}/notifications/send`, {
          userId,
          notificationType,
          channels,
          data,
        });
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }
}

@Injectable()
export class PaymentServiceClient {
  private readonly logger = new Logger(PaymentServiceClient.name);
  private readonly baseUrl = process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005';

  async releasePayout(bookingId: string) {
    return executeWithRetry(
      async () => {
        const response = await axios.post(`${this.baseUrl}/payments/payout`, { bookingId });
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }

  async processRefund(bookingId: string, remarks?: string) {
    return executeWithRetry(
      async () => {
        const response = await axios.post(`${this.baseUrl}/payments/refund`, { bookingId, remarks });
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }
}

@Injectable()
export class TrackingServiceClient {
  private readonly logger = new Logger(TrackingServiceClient.name);
  private readonly baseUrl = process.env.TRACKING_SERVICE_URL || 'http://localhost:3008';

  async getTracking(bookingId: string) {
    return executeWithRetry(
      async () => {
        const response = await axios.get(`${this.baseUrl}/tracking/${bookingId}`);
        return response.data;
      },
      3,
      500,
      this.logger
    );
  }
}
