import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  async sendSms(userId: string, body: string) {
    const phoneNumber = await this.getUserPhoneNumber(userId);

    if (!phoneNumber) {
      this.logger.warn(`No phone number found for User ${userId}. Skipping SMS.`);
      return { success: false, reason: 'NO_PHONE_NUMBER' };
    }

    this.logger.log(`[MSG91 SMS Dispatch] Sending SMS to ${phoneNumber}:`);
    this.logger.log(`  Content: ${body}`);

    // Simulate MSG91 response
    return { success: true, messageId: `msg91_txn_${Date.now()}` };
  }

  private async getUserPhoneNumber(userId: string): Promise<string | null> {
    // In production, query the User table.
    // For sandbox mock, return a dummy Indian number.
    return `+9198765${userId.substring(0, 5).replace(/[^0-9]/g, '9')}`;
  }
}
