import { create } from 'zustand';
import { MockAddress, MockTransaction } from '../../api/apiClient';

interface CustomerState {
  walletBalance: number;
  transactions: MockTransaction[];
  addresses: MockAddress[];
  selectedAddress: MockAddress | null;
  initializeCustomer: (user?: any) => void;
  setSelectedAddress: (addressId: string) => void;
  updateWalletBalance: (newBalance: number, newTx?: MockTransaction) => void;
  addAddress: (address: MockAddress) => void;
}

export const useCustomerStore = create<CustomerState>((set) => ({
  walletBalance: 0,
  transactions: [],
  addresses: [],
  selectedAddress: null,

  initializeCustomer: (user) => {
    let targetUser = user;
    if (!targetUser && typeof window !== 'undefined') {
      const cached = localStorage.getItem('servease_user');
      if (cached) {
        try {
          targetUser = JSON.parse(cached);
        } catch (e) {
          console.warn('Failed to parse cached user:', e);
        }
      }
    }
    if (!targetUser) return;
    const defaultAddress = targetUser.addresses?.find((a: any) => a.isDefault) || targetUser.addresses?.[0] || null;
    set({
      walletBalance: targetUser.walletBalance || 0,
      transactions: targetUser.walletTransactions || [],
      addresses: targetUser.addresses || [],
      selectedAddress: defaultAddress
    });
  },

  setSelectedAddress: (addressId) => {
    set((state) => {
      const found = state.addresses.find(a => a.id === addressId) || null;
      return { selectedAddress: found };
    });
  },

  updateWalletBalance: (newBalance, newTx) => {
    set((state) => {
      const updatedTxs = newTx ? [newTx, ...state.transactions] : state.transactions;
      return {
        walletBalance: newBalance,
        transactions: updatedTxs
      };
    });
  },

  addAddress: (address) => {
    set((state) => {
      const updatedAddresses = [...state.addresses, address];
      return {
        addresses: updatedAddresses,
        selectedAddress: address.isDefault ? address : state.selectedAddress
      };
    });
  }
}));
