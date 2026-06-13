import { useQuery } from '@tanstack/react-query';
import { apiClient, MockMessage } from '../../api/apiClient';
import { useChatStore } from './chatStore';

// Get messages for a booking conversation from the live backend chat-service
export function useChatMessages(bookingId: string | null) {
  const initializeChat = useChatStore((state) => state.initializeChat);
  
  return useQuery({
    queryKey: ['messages', bookingId],
    queryFn: async () => {
      if (!bookingId) return [];
      const response = await apiClient.get<MockMessage[]>(
        `/chat/conversations/${bookingId}/history`
      );
      
      // Standardize response extraction
      const data = (response as any).data || response;
      
      // The backend returns messages in descending order (newest first).
      // We reverse them so they are ordered chronologically (oldest first) for rendering.
      const chronologicalMessages = [...data].reverse();
      
      initializeChat(bookingId, chronologicalMessages);
      return chronologicalMessages;
    },
    enabled: !!bookingId,
  });
}
