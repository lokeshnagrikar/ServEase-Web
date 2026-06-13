import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockVendor, MockReview } from '../../api/apiClient';
import { useAuthStore } from '../auth/authStore';
import { useVendorStore } from './vendorStore';

// Get current profile
export function useVendorProfile() {
  const initializeAuth = useAuthStore(state => state.initializeAuth);
  const initializeVendorSettings = useVendorStore(state => state.initializeVendorSettings);
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await apiClient.get<{ data: MockVendor }>('/vendors/profile');
      initializeAuth();
      initializeVendorSettings(response.data);
      return response.data;
    }
  });
}

// Update profile bio / pricing
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const updateStore = useAuthStore(state => state.updateVendorProfile);

  return useMutation({
    mutationFn: async (profileData: Partial<MockVendor>) => {
      const response = await apiClient.put<{ data: MockVendor }>('/vendors/profile', profileData);
      return response.data;
    },
    onSuccess: (data) => {
      updateStore(data);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
}

// Update availability slots / vacation mode
export function useUpdateAvailability() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (availabilityData: { availability: MockVendor['availability']; vacationMode?: boolean }) => {
      const response = await apiClient.put<{ data: MockVendor }>('/vendors/profile/availability', availabilityData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
}

// Get earnings summary
export function useVendorEarnings() {
  return useQuery({
    queryKey: ['earnings'],
    queryFn: async () => {
      const response = await apiClient.get<{
        data: {
          grossEarnings: number;
          platformFeeComm: number;
          netEarnings: number;
          pendingSettlements: number;
          payouts: any[];
        }
      }>('/vendors/earnings');
      return response.data;
    }
  });
}

// Request bank payout withdrawal
export function useWithdrawFunds() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (amount: number) => {
      const response = await apiClient.post<{ data: any }>('/vendors/earnings/withdraw', { amount });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['earnings'] });
    }
  });
}

// Get vendor reviews list
export function useVendorReviews() {
  return useQuery({
    queryKey: ['reviews'],
    queryFn: async () => {
      const response = await apiClient.get<{ data: MockReview[] }>('/vendors/reviews');
      return response.data;
    }
  });
}

// Upload onboarding documentation
export function useUploadDocuments() {
  const queryClient = useQueryClient();
  const updateStore = useAuthStore(state => state.updateVendorProfile);

  return useMutation({
    mutationFn: async () => {
      // Simulate doc processing
      const response = await apiClient.post<{ data: MockVendor }>('/vendors/verification/documents', {});
      return response.data;
    },
    onSuccess: (data) => {
      updateStore(data);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
}
