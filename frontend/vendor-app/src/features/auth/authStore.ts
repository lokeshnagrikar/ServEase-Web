import { create } from 'zustand';
import { apiClient } from '../../api/apiClient';

interface AuthState {
  vendor: any | null;
  isAuthenticated: boolean;
  initializeAuth: () => Promise<void>;
  updateVendorProfile: (profile: any) => void;
  login: (phone: string, otp: string) => Promise<boolean>;
  loginWithPassword: (phone: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  vendor: null,
  isAuthenticated: false,

  initializeAuth: async () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('servease_vendor_token');
      const cachedVendor = localStorage.getItem('servease_vendor_user');
      if (token && cachedVendor) {
        set({
          vendor: JSON.parse(cachedVendor),
          isAuthenticated: true
        });

        try {
          const response = await apiClient.get<any>('/vendors/profile');
          const data = response as any;
          const vendorData = data.data || data;
          localStorage.setItem('servease_vendor_user', JSON.stringify(vendorData));
          set({
            vendor: vendorData,
            isAuthenticated: true
          });
        } catch (e) {
          console.warn('Failed to fetch fresh vendor profile, using cached:', e);
        }
      }
    }
  },

  updateVendorProfile: (profile) => {
    set((state) => {
      if (!state.vendor) return state;
      const updated = { ...state.vendor, ...profile };
      if (typeof window !== 'undefined') {
        localStorage.setItem('servease_vendor_user', JSON.stringify(updated));
      }
      return { vendor: updated };
    });
  },

  login: async (phone: string, otp: string) => {
    try {
      const response = await apiClient.post<{
        accessToken: string;
        refreshToken: string;
        user: { id: string; name: string; email: string; phone: string };
      }>('/auth/verify-otp', { phone, code: otp });

      const data = response as any;
      const accessToken = data.accessToken || data.data?.accessToken;
      const refreshToken = data.refreshToken || data.data?.refreshToken;
      const user = data.user || data.data?.user;

      if (!accessToken || !user) {
        throw new Error('Invalid credentials');
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('servease_vendor_token', accessToken);
        localStorage.setItem('servease_vendor_refresh_token', refreshToken);
        localStorage.setItem('servease_vendor_user', JSON.stringify(user));
      }

      set({
        vendor: user,
        isAuthenticated: true,
      });
      return true;
    } catch (error) {
      console.error('Vendor OTP login failed:', error);
      return false;
    }
  },

  loginWithPassword: async (phone: string, password: string) => {
    try {
      const response = await apiClient.post<{
        accessToken: string;
        refreshToken: string;
        user: { id: string; name: string; email: string; phone: string };
      }>('/auth/login', { phone, password });

      const data = response as any;
      const accessToken = data.accessToken || data.data?.accessToken;
      const refreshToken = data.refreshToken || data.data?.refreshToken;
      const user = data.user || data.data?.user;

      if (!accessToken || !user) {
        throw new Error('Invalid credentials');
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('servease_vendor_token', accessToken);
        localStorage.setItem('servease_vendor_refresh_token', refreshToken);
        localStorage.setItem('servease_vendor_user', JSON.stringify(user));
      }

      set({
        vendor: user,
        isAuthenticated: true,
      });
      return true;
    } catch (error) {
      console.error('Vendor password login failed:', error);
      return false;
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('servease_vendor_token');
      localStorage.removeItem('servease_vendor_refresh_token');
      localStorage.removeItem('servease_vendor_user');
    }
    set({ vendor: null, isAuthenticated: false });
  }
}));
