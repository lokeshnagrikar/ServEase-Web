import { NotificationType } from '../dto/send-notification.dto';

export interface NotificationTemplate {
  title: string;
  body: string;
  emailSubject: string;
  emailHtml: string;
}

export const NOTIFICATION_TEMPLATES: Record<NotificationType, NotificationTemplate> = {
  [NotificationType.BOOKING_CREATED]: {
    title: 'New Booking Created',
    body: 'Hello {{name}}, your booking request #{{bookingNumber}} for {{serviceName}} has been registered.',
    emailSubject: 'ServEase Booking Confirmation - #{{bookingNumber}}',
    emailHtml: '<h3>Booking Confirmation</h3><p>Hello {{name}},</p><p>Your booking request #{{bookingNumber}} for <strong>{{serviceName}}</strong> has been successfully registered. The scheduled date is {{date}}.</p><p>Thank you for choosing ServEase!</p>',
  },
  [NotificationType.BOOKING_ACCEPTED]: {
    title: 'Booking Accepted',
    body: 'Partner {{vendorName}} has accepted your booking #{{bookingNumber}} and is preparing for service.',
    emailSubject: 'ServEase Partner Assigned - #{{bookingNumber}}',
    emailHtml: '<h3>Partner Assigned</h3><p>Good news!</p><p>Professional partner <strong>{{vendorName}}</strong> has accepted your booking #{{bookingNumber}}.</p>',
  },
  [NotificationType.VENDOR_ARRIVED]: {
    title: 'Partner Arrived at Location',
    body: 'Your service partner {{vendorName}} has arrived at your doorstep for booking #{{bookingNumber}}.',
    emailSubject: 'ServEase Partner Arrived - #{{bookingNumber}}',
    emailHtml: '<h3>Partner Arrived</h3><p>Your partner <strong>{{vendorName}}</strong> has arrived at your service coordinates for booking #{{bookingNumber}}.</p>',
  },
  [NotificationType.WORK_STARTED]: {
    title: 'Service Work Started',
    body: 'Your service work for booking #{{bookingNumber}} has successfully started.',
    emailSubject: 'ServEase Service In-Progress - #{{bookingNumber}}',
    emailHtml: '<h3>Service In-Progress</h3><p>The trade professional has initiated service execution on booking #{{bookingNumber}}.</p>',
  },
  [NotificationType.WORK_COMPLETED]: {
    title: 'Service Completed',
    body: 'Your service #{{bookingNumber}} has been completed. Please share the completion OTP with your partner.',
    emailSubject: 'ServEase Job Completion - #{{bookingNumber}}',
    emailHtml: '<h3>Service Job Completed</h3><p>Your service #{{bookingNumber}} is complete. Please review the service details and release the completion verification OTP to your partner.</p>',
  },
  [NotificationType.PAYMENT_SUCCESS]: {
    title: 'Payment Successful',
    body: 'We have processed your payment of ₹{{amount}} for booking #{{bookingNumber}}.',
    emailSubject: 'ServEase Invoice Payment Success - #{{bookingNumber}}',
    emailHtml: '<h3>Payment Invoice</h3><p>We have processed a transaction of <strong>₹{{amount}}</strong> for booking #{{bookingNumber}}.</p><p>Status: Settled/Escrow</p>',
  },
  [NotificationType.REFUND_ISSUED]: {
    title: 'Refund Processed',
    body: 'A refund of ₹{{amount}} has been credited to your wallet for booking #{{bookingNumber}}.',
    emailSubject: 'ServEase Wallet Refund - #{{bookingNumber}}',
    emailHtml: '<h3>Refund Confirmation</h3><p>A refund of <strong>₹{{amount}}</strong> was credited to your wallet for cancelled booking #{{bookingNumber}}.</p>',
  },
  [NotificationType.NEW_MESSAGE]: {
    title: 'New Message',
    body: 'You received a new message: "{{messagePreview}}"',
    emailSubject: 'ServEase New Chat Notification',
    emailHtml: '<h3>New Chat Message</h3><p>You received a new message:</p><p><em>"{{messagePreview}}"</em></p>',
  },
  [NotificationType.REVIEW_RECEIVED]: {
    title: 'New Review Received',
    body: 'You received a new {{rating}}-star review from customer {{customerName}}.',
    emailSubject: 'ServEase Partner Feedback Received',
    emailHtml: '<h3>New Trade Review</h3><p>Congratulations! You have received a new <strong>{{rating}}-star</strong> review from client {{customerName}}.</p>',
  },
};

// Simple template interpolator replacing {{placeholder}} structures
export function interpolateTemplate(text: string, variables: Record<string, string> = {}): string {
  let result = text;
  Object.keys(variables).forEach((key) => {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, variables[key] || '');
  });
  return result;
}
