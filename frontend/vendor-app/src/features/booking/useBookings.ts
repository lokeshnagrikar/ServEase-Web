import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockBooking } from '../../api/apiClient';
import { useBookingStore } from './bookingStore';

// Get assigned bookings list
export function useVendorBookings() {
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

// Update booking status mutation (transitioning statuses like EN_ROUTE, ARRIVED, STARTED, COMPLETED)
export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  const updateBookingInStore = useBookingStore(state => state.updateBookingInStore);

  return useMutation({
    mutationFn: async ({ bookingId, status, trackingUpdates }: {
      bookingId: string;
      status: MockBooking['status'];
      trackingUpdates?: Partial<MockBooking['tracking']>;
    }) => {
      const response = await apiClient.patch<{ data: MockBooking }>(`/bookings/${bookingId}`, {
        status,
        tracking: trackingUpdates
      });
      return response.data;
    },
    onSuccess: (data) => {
      // Sync to Zustand store cache
      updateBookingInStore(data);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['earnings'] }); // Invalidate earnings because COMPLETED jobs update net revenue
    }
  });
}
