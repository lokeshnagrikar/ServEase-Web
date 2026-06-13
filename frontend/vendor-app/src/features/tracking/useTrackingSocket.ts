import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const TRACKING_WS_URL = process.env.NEXT_PUBLIC_TRACKING_WS_URL || 'http://localhost:3008/tracking';

export interface TrackingState {
  bookingId: string;
  vendorId: string;
  latitude: number | null;
  longitude: number | null;
  distanceRemaining: number | null;
  etaMinutes: number | null;
  routePath: { latitude: number; longitude: number }[];
  bookingStatus: string;
  updatedAt?: string;
}

export function useTrackingSocket(bookingId: string | null, onTrackingUpdate?: (state: TrackingState) => void) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!bookingId) return;

    const token = localStorage.getItem('servease_vendor_token');
    if (!token) {
      console.warn('[TrackingSocket] Missing servease_vendor_token');
      return;
    }

    const socket = io(TRACKING_WS_URL, {
      auth: {
        token: `Bearer ${token}`,
      },
      transports: ['websocket'],
      forceNew: true,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[TrackingSocket] Connected:', socket.id);
      setIsConnected(true);

      // Subscribe to the booking room to get live status updates (e.g. ARRIVED geofence triggers)
      socket.emit('subscribeTracking', { bookingId });
    });

    socket.on('disconnect', (reason) => {
      console.log('[TrackingSocket] Disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('[TrackingSocket] Connection Error:', err.message);
    });

    // Handle incoming updates
    socket.on('trackingUpdate', (data: TrackingState) => {
      console.log('[TrackingSocket] trackingUpdate received:', data);
      if (onTrackingUpdate) {
        onTrackingUpdate(data);
      }
    });

    return () => {
      console.log('[TrackingSocket] Cleaning up socket for booking:', bookingId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [bookingId, onTrackingUpdate]);

  const emitLocationUpdate = (latitude: number, longitude: number) => {
    if (socketRef.current?.connected && bookingId) {
      console.log('[TrackingSocket] Emitting location update:', { bookingId, latitude, longitude });
      socketRef.current.emit('updateLocation', {
        bookingId,
        latitude,
        longitude,
      });
    } else {
      console.warn('[TrackingSocket] Cannot emitLocationUpdate: socket is not connected');
    }
  };

  return {
    isConnected,
    emitLocationUpdate,
  };
}
