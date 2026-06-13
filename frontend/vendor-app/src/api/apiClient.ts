import axios from 'axios';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  addresses: MockAddress[];
  walletBalance: number;
  walletTransactions: MockTransaction[];
}

export interface MockAddress {
  id: string;
  label: string;
  addressLine1: string;
  city: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export interface MockTransaction {
  id: string;
  type: 'CREDIT' | 'DEBIT' | 'REFUND';
  amount: number;
  description: string;
  createdAt: string;
}

export interface MockVendor {
  id: string;
  businessName: string;
  firstName: string;
  lastName: string;
  category: string;
  subcategory: string;
  rating: number;
  experienceYears: number;
  hourlyRate: number;
  totalReviews: number;
  completedJobs: number;
  verificationLevel: number;
  onlineStatus: boolean;
  profileImage: string;
  bio: string;
  location: { lat: number; lng: number };
  availability: { day: number; slots: string[] }[];
  reviews: MockReview[];
  vacationMode?: boolean;
}

export interface MockReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface MockBooking {
  id: string;
  bookingNumber: string;
  vendorId: string;
  vendorName: string;
  vendorImage: string;
  category: string;
  subcategory: string;
  scheduledDate: string;
  scheduledTime: string;
  status: 'CREATED' | 'SEARCHING_VENDOR' | 'ACCEPTED' | 'EN_ROUTE' | 'ARRIVED' | 'STARTED' | 'COMPLETED' | 'CONFIRMED' | 'CANCELLED' | 'REFUNDED';
  totalAmount: number;
  platformFee: number;
  notes: string;
  createdAt: string;
  tracking: {
    lat: number;
    lng: number;
    etaMinutes: number;
  };
}

export interface MockMessage {
  id: string;
  bookingId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readStatus: boolean;
}

export interface MockPayout {
  id: string;
  amount: number;
  status: 'PROCESSING' | 'SETTLED' | 'FAILED';
  createdAt: string;
  referenceNumber: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('servease_vendor_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => {
    // Standardize response structure to `{ data: payload }` expected by React Query/Zustand hooks
    const body = response.data;
    if (body && typeof body === 'object' && 'data' in body) {
      return response;
    }
    response.data = { data: body };
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('servease_vendor_refresh_token') : null;
      if (!refreshToken) {
        isRefreshing = false;
        if (typeof window !== 'undefined') {
          localStorage.removeItem('servease_vendor_token');
          localStorage.removeItem('servease_vendor_refresh_token');
          localStorage.removeItem('servease_vendor_user');
          window.dispatchEvent(new CustomEvent('servease_auth_logout'));
        }
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        const data = response.data;
        const accessToken = data.accessToken || data.data?.accessToken;
        const newRefreshToken = data.refreshToken || data.data?.refreshToken;

        if (accessToken) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('servease_vendor_token', accessToken);
            if (newRefreshToken) {
              localStorage.setItem('servease_vendor_refresh_token', newRefreshToken);
            }
          }

          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;

          processQueue(null, accessToken);
          isRefreshing = false;
          return api(originalRequest);
        } else {
          throw new Error('Refresh token rotation failed to return new access token.');
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        isRefreshing = false;
        if (typeof window !== 'undefined') {
          localStorage.removeItem('servease_vendor_token');
          localStorage.removeItem('servease_vendor_refresh_token');
          localStorage.removeItem('servease_vendor_user');
          window.dispatchEvent(new CustomEvent('servease_auth_logout'));
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

class ApiClient {
  public async get<T>(path: string, config?: any): Promise<T> {
    const response = await api.get(path, config);
    return response.data as T;
  }

  public async post<T>(path: string, body?: any, config?: any): Promise<T> {
    const response = await api.post(path, body, config);
    return response.data as T;
  }

  public async put<T>(path: string, body?: any, config?: any): Promise<T> {
    const response = await api.put(path, body, config);
    return response.data as T;
  }

  public async patch<T>(path: string, body?: any, config?: any): Promise<T> {
    const response = await api.patch(path, body, config);
    return response.data as T;
  }

  public async delete<T>(path: string, config?: any): Promise<T> {
    const response = await api.delete(path, config);
    return response.data as T;
  }
}

export const apiClient = new ApiClient();
export const db = {} as any; // Empty placeholder to avoid import crashes in legacy components
