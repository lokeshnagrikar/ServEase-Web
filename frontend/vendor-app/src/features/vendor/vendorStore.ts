import { create } from 'zustand';

interface VendorState {
  isOnline: boolean;
  vacationMode: boolean;
  notifications: { id: string; title: string; desc: string; time: string; read: boolean }[];
  toggleOnlineStatus: () => void;
  initializeVendorSettings: (vendor?: any) => void;
  setVacationMode: (val: boolean) => void;
  addNotification: (notification: { title: string; desc: string }) => void;
  markNotificationsRead: () => void;
}

export const useVendorStore = create<VendorState>((set) => ({
  isOnline: true,
  vacationMode: false,
  notifications: [
    { id: 'n1', title: 'Welcome Partner!', desc: 'Identity documents submitted. Ready to accept bookings.', time: '10 mins ago', read: false }
  ],

  initializeVendorSettings: (vendor) => {
    let targetVendor = vendor;
    if (!targetVendor && typeof window !== 'undefined') {
      const cached = localStorage.getItem('servease_vendor_user');
      if (cached) {
        try {
          targetVendor = JSON.parse(cached);
        } catch (e) {
          console.warn('Failed to parse cached vendor user:', e);
        }
      }
    }
    if (targetVendor) {
      set({
        isOnline: targetVendor.onlineStatus || false,
        vacationMode: !!targetVendor.vacationMode
      });
    }
  },

  toggleOnlineStatus: () => {
    set((state) => ({ isOnline: !state.isOnline }));
  },

  setVacationMode: (val) => {
    set({ vacationMode: val });
  },

  addNotification: (notification) => {
    set((state) => {
      const newNotif = {
        id: `n_${Date.now()}`,
        title: notification.title,
        desc: notification.desc,
        time: 'Just now',
        read: false
      };
      return { notifications: [newNotif, ...state.notifications] };
    });
  },

  markNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map(n => ({ ...n, read: true }))
    }));
  }
}));
