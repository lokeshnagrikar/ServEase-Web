'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '../../../features/booking/bookingStore';
import { useTrackingSocket, TrackingState } from '../../../features/tracking/useTrackingSocket';
import {
  MapPin,
  Clock,
  MessageSquare,
  Phone,
  ShieldCheck,
  ChevronRight,
  UserCheck,
  Activity,
  AlertCircle
} from 'lucide-react';

export default function TrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  // Stores
  const { bookings } = useBookingStore();
  const booking = bookings.find(b => b.id === id);

  // Live GPS tracking state from WebSocket
  const [liveState, setLiveState] = useState<TrackingState | null>(null);

  // Connect to live tracking socket namespace
  const { isConnected: isTrackingConnected } = useTrackingSocket(id, (state) => {
    console.log('[Tracking] Live state update:', state);
    setLiveState(state);

    // Sync booking status transitions from tracking-service to the main bookingStore
    if (state.bookingStatus && booking && state.bookingStatus !== booking.status) {
      useBookingStore.getState().updateBookingStatus(id, state.bookingStatus as any);
    }
  });

  // Coordinates constants
  const startLat = 12.9650;
  const startLng = 77.6010;
  const endLat = 12.9344;
  const endLng = 77.6244;

  // Compute live properties
  const bookingStatus = liveState?.bookingStatus || booking?.status || 'CREATED';
  const vendorLat = liveState?.latitude !== null && liveState?.latitude !== undefined ? liveState.latitude : startLat;
  const vendorLng = liveState?.longitude !== null && liveState?.longitude !== undefined ? liveState.longitude : startLng;
  const distanceRemaining = liveState?.distanceRemaining !== null && liveState?.distanceRemaining !== undefined ? liveState.distanceRemaining : 1.4;
  const etaMinutes = liveState?.etaMinutes !== null && liveState?.etaMinutes !== undefined ? liveState.etaMinutes : 15;

  // Calculate path progress percentage for SVG visual track (0.0 to 1.0)
  let progress = 0.2;
  if (bookingStatus === 'ACCEPTED') {
    progress = 0.25;
  } else if (bookingStatus === 'EN_ROUTE') {
    if (liveState && liveState.latitude && liveState.longitude) {
      const totalDist = Math.sqrt(Math.pow(endLat - startLat, 2) + Math.pow(endLng - startLng, 2));
      const currentDist = Math.sqrt(Math.pow(endLat - liveState.latitude, 2) + Math.pow(endLng - liveState.longitude, 2));
      progress = totalDist > 0 ? Math.max(0.2, Math.min(0.95, 1 - currentDist / totalDist)) : 0.6;
    } else {
      progress = 0.6;
    }
  } else if (['ARRIVED', 'STARTED', 'COMPLETED', 'CONFIRMED'].includes(bookingStatus)) {
    progress = 1.0;
  }

  // Status mapping to stages
  const statusStages: Record<string, number> = {
    'CREATED': 0,
    'SEARCHING_VENDOR': 1,
    'ACCEPTED': 2,
    'EN_ROUTE': 3,
    'ARRIVED': 4,
    'STARTED': 5,
    'COMPLETED': 6,
    'CONFIRMED': 7
  };

  const currentStage = statusStages[bookingStatus] || 0;

  if (!booking) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Booking Not Found</h2>
        <p className="text-sm text-slate-500 mb-6">The booking you are trying to track does not exist or has expired.</p>
        <button
          onClick={() => router.push('/bookings')}
          className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
        >
          View Bookings
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 pt-8 pb-16">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Live Map & Status Details */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Header Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Live Tracking Channel</span>
              <h1 className="text-2xl font-black text-slate-900 font-display mt-0.5">Order #{booking.bookingNumber}</h1>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Scheduled for {booking.scheduledDate} at {booking.scheduledTime}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase border ${
                bookingStatus === 'COMPLETED'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : 'bg-primary/10 border-primary/20 text-primary'
              }`}>
                {bookingStatus.replace('_', ' ')}
              </span>
              <span className={`h-2.5 w-2.5 rounded-full ${isTrackingConnected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} title={isTrackingConnected ? 'Connected to GPS Service' : 'Connecting to GPS Service'} />
            </div>
          </div>

          {/* Custom SVG Hyperlocal Map Simulation */}
          <div className="relative h-96 w-full rounded-3xl bg-slate-950 overflow-hidden border border-slate-800 shadow-md">
            
            {/* Dark Map grid */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-25" />
            
            <svg className="absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
              {/* Route line */}
              <path
                d={`M 100 120 C 180 160, 240 80, 280 260 C 310 320, 360 220, 480 280`}
                fill="none"
                stroke="#334155"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d={`M 100 120 C 180 160, 240 80, 280 260 C 310 320, 360 220, 480 280`}
                fill="none"
                stroke="#2563eb"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="400"
                strokeDashoffset={400 - progress * 400}
                className="transition-all duration-1000 ease-out"
              />

              {/* Customer House Node (Destination) */}
              <g transform="translate(480, 280)">
                <circle r="12" fill="#2563eb" fillOpacity="0.2" className="animate-ping" />
                <circle r="8" fill="#2563eb" />
                <path d="M-4 -4 L0 -8 L4 -4 L4 4 L-4 4 Z" fill="white" />
              </g>

              {/* Vendor Provider Node (Moving) */}
              <g
                transform={`translate(${100 + (480 - 100) * progress}, ${120 + (280 - 120) * progress})`}
                className="transition-all duration-1000 ease-out"
              >
                <circle r="16" fill="#10b981" fillOpacity="0.2" className="animate-ping" />
                <circle r="10" fill="#10b981" />
                <circle r="4" fill="white" />
              </g>
            </svg>

            {/* Map Overlay Cards */}
            <div className="absolute top-4 left-4 p-3 bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl text-white text-xs max-w-xs">
              <span className="text-[9px] text-slate-400 font-bold uppercase block">Route Navigation</span>
              <p className="font-semibold mt-1">Heading to Koramangala Block 4</p>
              <div className="flex gap-4 mt-2 text-[10px] text-slate-400 font-medium">
                <span>Lat: {vendorLat.toFixed(4)}</span>
                <span>Lng: {vendorLng.toFixed(4)}</span>
              </div>
            </div>

            <div className="absolute bottom-4 right-4 p-3 bg-primary backdrop-blur-md rounded-2xl text-white text-xs flex items-center gap-3">
              <Clock className="h-5 w-5 shrink-0" />
              <div>
                <span className="text-[9px] text-blue-200 font-bold uppercase block">Estimated Arrival</span>
                <span className="font-extrabold text-sm">
                  {bookingStatus === 'ARRIVED' || bookingStatus === 'STARTED'
                    ? 'Arrived at Gate'
                    : bookingStatus === 'COMPLETED' || bookingStatus === 'CONFIRMED'
                    ? 'Completed'
                    : etaMinutes > 0
                    ? `${etaMinutes} mins (${distanceRemaining.toFixed(1)} km)`
                    : 'Arrived'}
                </span>
              </div>
            </div>
          </div>

          {/* Tracking Details / Timeline */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 font-display mb-6">Service Timeline</h2>
            
            <div className="relative flex flex-col gap-8 pl-8 border-l border-slate-100">
              
              {/* Completed Stage: Accepted */}
              <div className="relative">
                <span className={`absolute -left-[41px] top-0.5 h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStage >= 2 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  {currentStage >= 2 ? '✓' : '1'}
                </span>
                <h4 className="text-xs font-bold text-slate-900">Provider Accepted Booking</h4>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Vendor confirmed the appointment details.</p>
              </div>

              {/* Stage: En route */}
              <div className="relative">
                <span className={`absolute -left-[41px] top-0.5 h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStage >= 3 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  {currentStage >= 3 ? '✓' : '2'}
                </span>
                <h4 className="text-xs font-bold text-slate-900">En Route to Location</h4>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Vendor is traveling to your service address.</p>
              </div>

              {/* Stage: Arrived */}
              <div className="relative">
                <span className={`absolute -left-[41px] top-0.5 h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStage >= 4 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  {currentStage >= 4 ? '✓' : '3'}
                </span>
                <h4 className="text-xs font-bold text-slate-900">Arrived at Gate</h4>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Please check at the entrance or verify ID code.</p>
              </div>

              {/* Stage: Started */}
              <div className="relative">
                <span className={`absolute -left-[41px] top-0.5 h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStage >= 5 ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  {currentStage >= 5 ? '✓' : '4'}
                </span>
                <h4 className="text-xs font-bold text-slate-900">Job In Progress</h4>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Service initiated. Work in progress.</p>
              </div>

              {/* Stage: Completed */}
              <div className="relative">
                <span className={`absolute -left-[41px] top-0.5 h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  currentStage >= 6 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
                }`}>
                  {currentStage >= 6 ? '✓' : '5'}
                </span>
                <h4 className="text-xs font-bold text-slate-900">Job Finished</h4>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">Vendor finished service. Invoice settled.</p>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Vendor Card */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          {/* Vendor Quick Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Your Professional</h3>
            
            <div className="flex gap-4">
              <img
                src={booking.vendorImage}
                alt={booking.vendorName}
                className="h-14 w-14 rounded-2xl object-cover border border-slate-100 shrink-0"
              />
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-slate-900 truncate">{booking.vendorName}</h4>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{booking.subcategory}</p>
                <span className="inline-block mt-2 px-2.5 py-0.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 rounded-full">
                  Verified Vendor
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => router.push(`/chat/${booking.id}`)}
                className="flex-1 py-2.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="h-4 w-4" /> Message
              </button>
              <a
                href="tel:+919876543210"
                className="py-2.5 px-3 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-500 transition-colors flex items-center justify-center"
              >
                <Phone className="h-4 w-4" />
              </a>
            </div>
          </div>

          {bookingStatus === 'COMPLETED' && (
            <button
              onClick={() => router.push(`/reviews/${booking.id}`)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 group"
            >
              Submit Feedback
              <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}

        </div>

      </div>
    </div>
  );
}
