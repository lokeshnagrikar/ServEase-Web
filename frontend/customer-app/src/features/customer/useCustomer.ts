import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockUser, MockAddress } from '../../api/apiClient';
import { useCustomerStore } from './customerStore';

// Get current profile, wallet balance, and addresses
export function useCustomerProfile() {
  const initializeCustomer = useCustomerStore(state => state.initializeCustomer);
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const response = await apiClient.get<{ data: MockUser }>('/users/profile');
      initializeCustomer(response.data);
      return response.data;
    }
  });
}

// Top up wallet balance
export function useTopUpWallet() {
  const queryClient = useQueryClient();
  const updateWalletBalance = useCustomerStore(state => state.updateWalletBalance);

  return useMutation({
    mutationFn: async (amount: number) => {
      const response = await apiClient.post<{ data: MockUser }>('/users/wallet/topup', { amount });
      return response.data;
    },
    onSuccess: (data) => {
      // Find the newly added transaction
      const newTx = data.walletTransactions[0];
      updateWalletBalance(data.walletBalance, newTx);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
}

// Add a saved address
export function useAddAddress() {
  const queryClient = useQueryClient();
  const addStoreAddress = useCustomerStore(state => state.addAddress);

  return useMutation({
    mutationFn: async (addressData: {
      label: string;
      addressLine1: string;
      city: string;
      state: string;
      postalCode: string;
      latitude: number;
      longitude: number;
      isDefault?: boolean;
    }) => {
      const response = await apiClient.post<{ data: MockAddress }>('/users/profile/addresses', addressData);
      return response.data;
    },
    onSuccess: (data) => {
      addStoreAddress(data);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
}

// Update profile details
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profileData: { name: string; email: string }) => {
      const nameParts = profileData.name.trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      const response = await apiClient.put<{ data: MockUser }>('/users/profile', {
        firstName,
        lastName,
        email: profileData.email,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }
  });
}
