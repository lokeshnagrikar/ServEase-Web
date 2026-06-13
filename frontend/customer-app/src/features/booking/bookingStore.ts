import { create } from 'zustand';
import { MockBooking } from '../../api/apiClient';

interface BookingState {
  bookings: MockBooking[];
  activeBookingId: string | null;
  activeBooking: MockBooking | null;
  checkoutVendorId: string | null;
  checkoutSubcategory: string | null;
  checkoutVendorName: string | null;
  checkoutVendorImage: string | null;
  checkoutBasePrice: number;
  appliedCoupon: { code: string; discount: number } | null;
  initializeBookings: (bookingsList?: MockBooking[]) => void;
  setActiveBooking: (bookingId: string | null) => void;
  setCheckoutDetails: (details: {
    vendorId: string;
    vendorName: string;
    vendorImage: string;
    subcategory: string;
    basePrice: number;
  }) => void;
  applyCoupon: (code: string, discount: number) => void;
  clearCheckout: () => void;
  updateBookingStatus: (bookingId: string, status: MockBooking['status'], trackingUpdates?: Partial<MockBooking['tracking']>) => void;
  addBooking: (booking: MockBooking) => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  bookings: [],
  activeBookingId: null,
  activeBooking: null,
  checkoutVendorId: null,
  checkoutVendorName: null,
  checkoutVendorImage: null,
  checkoutSubcategory: null,
  checkoutBasePrice: 0,
  appliedCoupon: null,

  initializeBookings: (bookingsList) => {
    const list = bookingsList || [];
    const activeId = list[0]?.id || null;
    const active = list[0] || null;
    set({
      bookings: list,
      activeBookingId: activeId,
      activeBooking: active
    });
  },

  setActiveBooking: (bookingId) => {
    set((state) => {
      const found = state.bookings.find(b => b.id === bookingId) || null;
      return {
        activeBookingId: bookingId,
        activeBooking: found
      };
    });
  },

  setCheckoutDetails: (details) => {
    set({
      checkoutVendorId: details.vendorId,
      checkoutVendorName: details.vendorName,
      checkoutVendorImage: details.vendorImage,
      checkoutSubcategory: details.subcategory,
      checkoutBasePrice: details.basePrice,
      appliedCoupon: null
    });
  },

  applyCoupon: (code, discount) => {
    set({ appliedCoupon: { code, discount } });
  },

  clearCheckout: () => {
    set({
      checkoutVendorId: null,
      checkoutVendorName: null,
      checkoutVendorImage: null,
      checkoutSubcategory: null,
      checkoutBasePrice: 0,
      appliedCoupon: null
    });
  },

  updateBookingStatus: (bookingId, status, trackingUpdates) => {
    set((state) => {
      const updatedBookings = state.bookings.map((b) => {
        if (b.id === bookingId) {
          const updatedTracking = trackingUpdates ? { ...b.tracking, ...trackingUpdates } : b.tracking;
          return { ...b, status, tracking: updatedTracking };
        }
        return b;
      });
      const currentActive = updatedBookings.find(b => b.id === state.activeBookingId) || null;
      return {
        bookings: updatedBookings,
        activeBooking: currentActive
      };
    });
  },

  addBooking: (booking) => {
    set((state) => {
      const updated = [booking, ...state.bookings];
      return {
        bookings: updated,
        activeBookingId: booking.id,
        activeBooking: booking
      };
    });
  }
}));
