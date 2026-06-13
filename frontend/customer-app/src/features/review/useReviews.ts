import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockReview } from '../../api/apiClient';

// Submit feedback score
export function useSubmitReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reviewData: {
      bookingId: string;
      vendorId: string;
      rating: number;
      comment: string;
    }) => {
      const response = await apiClient.post<{ data: MockReview }>('/reviews', reviewData);
      return response.data;
    },
    onSuccess: (data, variables) => {
      // Invalidate both bookings list and specific vendor details queries
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vendor', variables.vendorId] });
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
    }
  });
}
