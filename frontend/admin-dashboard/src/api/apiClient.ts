import axios from 'axios';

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

export interface MockUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'CUSTOMER' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED';
  addresses: MockAddress[];
  walletBalance: number;
  walletTransactions: MockTransaction[];
  createdAt: string;
}

export interface MockReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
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
  status?: 'ACTIVE' | 'SUSPENDED';
  documents?: {
    type: 'AADHAAR' | 'PAN' | 'LICENSE' | 'BUSINESS_REGISTRATION';
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    url: string;
  }[];
}

export interface MockBooking {
  id: string;
  bookingNumber: string;
  vendorId: string;
  vendorName: string;
  vendorImage: string;
  customerId: string;
  customerName: string;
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

export interface MockDispute {
  id: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  reason: string;
  status: 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'REJECTED';
  createdAt: string;
  resolvedAt?: string;
  resolutionType?: 'REFUND' | 'RELEASE_PAYOUT' | 'DISMISS';
}

export interface MockPayout {
  id: string;
  bookingId: string;
  bookingNumber: string;
  vendorId: string;
  vendorName: string;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  status: 'PENDING' | 'PROCESSING' | 'SETTLED' | 'FAILED';
  createdAt: string;
  payoutRef?: string;
  paidAt?: string;
}

export interface MockSettings {
  platformFeePercent: number;
  sandboxMode: boolean;
}

const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:3000/api/v1';
const API_URL = GATEWAY_URL;

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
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

      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;
      if (!refreshToken) {
        isRefreshing = false;
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.dispatchEvent(new CustomEvent('servease_auth_logout'));
        }
        return Promise.reject(error);
      }

      try {
        // Refresh token goes to /auth/refresh via gateway
        const response = await axios.post(`${GATEWAY_URL}/auth/refresh`, {
          refreshToken,
        });

        const data = response.data;
        const accessToken = data.accessToken || data.data?.accessToken;
        const newRefreshToken = data.refreshToken || data.data?.refreshToken;

        if (accessToken) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('token', accessToken);
            if (newRefreshToken) {
              localStorage.setItem('refreshToken', newRefreshToken);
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
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.dispatchEvent(new CustomEvent('servease_auth_logout'));
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

class ApiClient {
  public async get<T>(path: string): Promise<T> {
    const response = await api.get(path);
    return response.data as T;
  }

  public async post<T>(path: string, body?: any): Promise<T> {
    const response = await api.post(path, body);
    return response.data as T;
  }

  public async put<T>(path: string, body?: any): Promise<T> {
    const response = await api.put(path, body);
    return response.data as T;
  }

  public async patch<T>(path: string, body?: any): Promise<T> {
    const response = await api.patch(path, body);
    return response.data as T;
  }

  public async delete<T>(path: string): Promise<T> {
    const response = await api.delete(path);
    return response.data as T;
  }
}

export const apiClient = new ApiClient();
export const db = {} as any;
