import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockBooking } from '../../api/apiClient';
import { useBookingStore } from './bookingStore';

// Get bookings list
export function useBookingsList() {
  const initializeBookings = useBookingStore(state => state.initializeBookings);
  return useQuery({
    queryKey: ['bookings'],
    queryFn: async () => {
      const response = await apiClient.get<{ data: MockBooking[] }>('/bookings');
      // Sync with Zustand store
      initializeBookings(response.data);
      return response.data;
    }
  });
}

// Create a new booking
export function useCreateBooking() {
  const queryClient = useQueryClient();
  const addBooking = useBookingStore(state => state.addBooking);
  const clearCheckout = useBookingStore(state => state.clearCheckout);

  return useMutation({
    mutationFn: async (bookingData: {
      vendorId: string;
      vendorName: string;
      vendorImage: string;
      category: string;
      subcategory: string;
      scheduledDate: string;
      scheduledTime: string;
      totalAmount: number;
      platformFee: number;
      notes?: string;
    }) => {
      const response = await apiClient.post<{ data: MockBooking }>('/bookings', bookingData);
      return response.data;
    },
    onSuccess: (data) => {
      addBooking(data);
      clearCheckout();
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] }); // Sync wallet balance
    }
  });
}

// Update booking status
export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  const updateStoreStatus = useBookingStore(state => state.updateBookingStatus);

  return useMutation({
    mutationFn: async ({ bookingId, status, trackingUpdates }: {
      bookingId: string;
      status: MockBooking['status'];
      trackingUpdates?: Partial<MockBooking['tracking']>;
    }) => {
      const response = await apiClient.patch<{ data: MockBooking }>(`/bookings/${bookingId}`, { status, tracking: trackingUpdates });
      return response.data;
    },
    onSuccess: (data) => {
      updateStoreStatus(data.id, data.status, data.tracking);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    }
  });
}
