import { create } from 'zustand';
import { apiClient } from '../../api/apiClient';

interface AuthState {
  token: string | null;
  user: { id: string; name: string; email: string; phone: string } | null;
  isAuthenticated: boolean;
  login: (phone: string, otp: string) => Promise<boolean>;
  loginWithPassword: (phone: string, password: string) => Promise<boolean>;
  logout: () => void;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isAuthenticated: false,

  login: async (phone: string, otp: string) => {
    try {
      const response = await apiClient.post<{
        accessToken: string;
        refreshToken: string;
        user: { id: string; name: string; email: string; phone: string };
      }>('/auth/verify-otp', { phone, code: otp });

      // If wrapped, standardize will have placed it in { data: response.data } but apiClient returns response.data directly
      const data = response as any;
      const accessToken = data.accessToken || data.data?.accessToken;
      const refreshToken = data.refreshToken || data.data?.refreshToken;
      const user = data.user || data.data?.user;

      if (!accessToken || !user) {
        throw new Error('Invalid credentials returned from authentication service.');
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('servease_access_token', accessToken);
        localStorage.setItem('servease_refresh_token', refreshToken);
        localStorage.setItem('servease_user', JSON.stringify(user));
      }

      set({
        token: accessToken,
        user,
        isAuthenticated: true,
      });
      return true;
    } catch (error) {
      console.error('Login verifyOtp failed:', error);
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
        throw new Error('Invalid credentials returned from authentication service.');
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('servease_access_token', accessToken);
        localStorage.setItem('servease_refresh_token', refreshToken);
        localStorage.setItem('servease_user', JSON.stringify(user));
      }

      set({
        token: accessToken,
        user,
        isAuthenticated: true,
      });
      return true;
    } catch (error) {
      console.error('Login with password failed:', error);
      return false;
    }
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('servease_access_token');
      localStorage.removeItem('servease_refresh_token');
      localStorage.removeItem('servease_user');
    }
    set({ token: null, user: null, isAuthenticated: false });
  },

  initialize: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('servease_access_token');
      const cachedUser = localStorage.getItem('servease_user');
      if (token && cachedUser) {
        set({
          token,
          user: JSON.parse(cachedUser),
          isAuthenticated: true
        });
      } else {
        set({
          token: null,
          user: null,
          isAuthenticated: false
        });
      }
    }
  }
}));
