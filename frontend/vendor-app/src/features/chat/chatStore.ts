import { create } from 'zustand';
import { MockMessage } from '../../api/apiClient';

interface ChatState {
  activeBookingId: string | null;
  messages: MockMessage[];
  isCustomerTyping: boolean;
  initializeChat: (bookingId: string, initialMsgs: MockMessage[]) => void;
  addMessage: (msg: MockMessage) => void;
  setCustomerTyping: (typing: boolean) => void;
  updateMessageReadStatus: (messageIds: string[]) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeBookingId: null,
  messages: [],
  isCustomerTyping: false,

  initializeChat: (bookingId, initialMsgs) => {
    set({
      activeBookingId: bookingId,
      messages: initialMsgs,
      isCustomerTyping: false
    });
  },

  addMessage: (msg) => {
    set((state) => {
      // Ensure no duplicates
      if (state.messages.some(m => m.id === msg.id)) {
        return state;
      }
      return { messages: [...state.messages, msg] };
    });
  },

  setCustomerTyping: (typing) => {
    set({ isCustomerTyping: typing });
  },

  updateMessageReadStatus: (messageIds) => {
    set((state) => ({
      messages: state.messages.map((msg) =>
        messageIds.includes(msg.id) ? { ...msg, readStatus: true } : msg
      ),
    }));
  },
}));
