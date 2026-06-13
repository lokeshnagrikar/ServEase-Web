import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useChatStore } from './chatStore';

const CHAT_WS_URL = process.env.NEXT_PUBLIC_CHAT_WS_URL || 'http://localhost:3006';

// Helper to decode JWT and get user ID
function getUserIdFromToken(token: string | null): string | null {
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload).id || null;
  } catch (e) {
    console.error('Failed to parse token payload:', e);
    return null;
  }
}

export function useChatSocket(bookingId: string | null) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  
  const addMessage = useChatStore((state) => state.addMessage);
  const setCustomerTyping = useChatStore((state) => state.setCustomerTyping);
  const updateMessageReadStatus = useChatStore((state) => (state as any).updateMessageReadStatus);

  useEffect(() => {
    if (!bookingId) return;

    const token = localStorage.getItem('servease_vendor_token');
    if (!token) {
      console.warn('[ChatSocket] Missing servease_vendor_token');
      return;
    }

    const currentUserId = getUserIdFromToken(token);

    const socket = io(CHAT_WS_URL, {
      auth: {
        token: `Bearer ${token}`,
      },
      transports: ['websocket'],
      forceNew: true,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[ChatSocket] Connected:', socket.id);
      setIsConnected(true);
      // Join conversation room
      socket.emit('joinRoom', { bookingId });
    });

    socket.on('disconnect', (reason) => {
      console.log('[ChatSocket] Disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('[ChatSocket] Connection Error:', err.message);
    });

    // Handle new message arrival
    socket.on('messageReceived', (message) => {
      console.log('[ChatSocket] messageReceived:', message);
      addMessage(message);

      // Auto-acknowledge read receipt if current user is not the sender
      if (message.senderId !== currentUserId) {
        socket.emit('readReceipt', {
          bookingId,
          messageIds: [message.id],
        });
      }
    });

    // Handle typing status from the other party
    socket.on('typingStatus', (data) => {
      if (data.bookingId === bookingId && data.senderId !== currentUserId) {
        setCustomerTyping(data.isTyping);
      }
    });

    // Handle read receipt confirmation
    socket.on('readReceiptReceived', (data) => {
      if (data.bookingId === bookingId && updateMessageReadStatus) {
        updateMessageReadStatus(data.messageIds);
      }
    });

    return () => {
      console.log('[ChatSocket] Cleaning up socket for booking:', bookingId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [bookingId, addMessage, setCustomerTyping, updateMessageReadStatus]);

  // Actions
  const sendMessage = (content: string) => {
    if (socketRef.current?.connected && bookingId) {
      socketRef.current.emit('sendMessage', {
        bookingId,
        content,
        messageType: 'TEXT',
      });
    } else {
      console.warn('[ChatSocket] Cannot sendMessage: socket is not connected');
    }
  };

  const sendTyping = (isTyping: boolean) => {
    if (socketRef.current?.connected && bookingId) {
      socketRef.current.emit('typing', {
        bookingId,
        isTyping,
      });
    }
  };

  const sendReadReceipt = (messageIds: string[]) => {
    if (socketRef.current?.connected && bookingId && messageIds.length > 0) {
      socketRef.current.emit('readReceipt', {
        bookingId,
        messageIds,
      });
    }
  };

  return {
    isConnected,
    sendMessage,
    sendTyping,
    sendReadReceipt,
  };
}
