import { BookingStatus } from '@prisma/client-integration';

export interface BookingAssignedEvent {
  bookingId: string;
  vendorId: string;
  timestamp: string;
}

export interface BookingAcceptedEvent {
  bookingId: string;
  vendorId: string;
  customerId: string;
  timestamp: string;
}

export interface BookingRejectedEvent {
  bookingId: string;
  vendorId: string;
  timestamp: string;
  remarks?: string;
}

export interface BookingStatusChangedEvent {
  bookingId: string;
  vendorId: string;
  customerId: string;
  previousStatus: BookingStatus;
  currentStatus: BookingStatus;
  timestamp: string;
  remarks?: string;
}
