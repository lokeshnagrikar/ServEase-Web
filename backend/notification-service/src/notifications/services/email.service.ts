import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async sendEmail(userId: string, subject: string, htmlContent: string) {
    const emailAddress = await this.getUserEmail(userId);

    if (!emailAddress) {
      this.logger.warn(`No email address found for User ${userId}. Skipping Email.`);
      return { success: false, reason: 'NO_EMAIL_ADDRESS' };
    }

    this.logger.log(`[SendGrid Email Dispatch] Sending Email to ${emailAddress}:`);
    this.logger.log(`  Subject: ${subject}`);
    this.logger.log(`  HTML Preview: ${htmlContent.substring(0, 120)}...`);

    // Simulate SendGrid success response
    return { success: true, messageId: `sg_txn_${Date.now()}` };
  }

  private async getUserEmail(userId: string): Promise<string | null> {
    // In production, query user credentials.
    // For sandbox mock, return a standard sandbox email.
    return `user_${userId.substring(0, 8)}@servease.in`;
  }
}
