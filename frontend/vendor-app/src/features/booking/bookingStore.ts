import { create } from 'zustand';
import { MockBooking } from '../../api/apiClient';

interface BookingState {
  bookings: MockBooking[];
  activeIncomingJob: MockBooking | null;
  initializeBookings: (bookingsList?: MockBooking[]) => void;
  setIncomingJob: (job: MockBooking | null) => void;
  updateBookingInStore: (booking: MockBooking) => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  bookings: [],
  activeIncomingJob: null,

  initializeBookings: (bookingsList) => {
    const list = bookingsList || [];
    const incoming = list.find(b => b.status === 'CREATED' || b.status === 'SEARCHING_VENDOR') || null;

    set({
      bookings: list,
      activeIncomingJob: incoming
    });
  },

  setIncomingJob: (job) => {
    set({ activeIncomingJob: job });
  },

  updateBookingInStore: (booking) => {
    set((state) => {
      const list = state.bookings.map(b => b.id === booking.id ? booking : b);
      const incoming = booking.status === 'CREATED' || booking.status === 'SEARCHING_VENDOR' ? booking : null;
      return {
        bookings: list,
        activeIncomingJob: incoming
      };
    });
  }
}));
