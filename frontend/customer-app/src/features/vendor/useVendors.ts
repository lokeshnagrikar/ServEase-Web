import { useQuery } from '@tanstack/react-query';
import { apiClient, MockVendor } from '../../api/apiClient';

// Get all service categories
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await apiClient.get<{ data: { id: string; name: string; subcategories: string[] }[] }>('/vendors/categories');
      return response.data;
    }
  });
}

// Get vendors listing with search and category filters
export function useVendors(filters: { category?: string; query?: string } = {}) {
  return useQuery({
    queryKey: ['vendors', filters],
    queryFn: async () => {
      const response = await apiClient.get<{ data: MockVendor[] }>('/vendors/list');
      let data = response.data;

      if (filters.category) {
        data = data.filter(v => v.category.toLowerCase() === filters.category!.toLowerCase());
      }

      if (filters.query) {
        const q = filters.query.toLowerCase();
        data = data.filter(v => 
          v.businessName.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.subcategory.toLowerCase().includes(q) ||
          v.bio.toLowerCase().includes(q)
        );
      }

      return data;
    }
  });
}

// Get detailed profile of a vendor
export function useVendorDetails(vendorId: string | null) {
  return useQuery({
    queryKey: ['vendor', vendorId],
    queryFn: async () => {
      if (!vendorId) return null;
      const response = await apiClient.get<{ data: MockVendor }>(`/vendors/details/${vendorId}`);
      return response.data;
    },
    enabled: !!vendorId
  });
}
