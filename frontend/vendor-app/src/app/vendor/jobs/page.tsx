'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorBookings, useUpdateBookingStatus } from '../../../features/booking/useBookings';
import {
  Calendar,
  Clock,
  MapPin,
  MessageSquare,
  Activity,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  ArrowRight,
  TrendingUp
} from 'lucide-react';

export default function JobsPage() {
  const router = useRouter();

  // Queries & Mutations
  const { data: bookings, isLoading } = useVendorBookings();
  const updateStatusMutation = useUpdateBookingStatus();

  // Tab State: 'active' | 'past'
  const [activeTab, setActiveTab] = useState<'active' | 'past'>('active');

  const activeJobStatuses = ['CREATED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'STARTED'];
  const pastJobStatuses = ['COMPLETED', 'CONFIRMED', 'CANCELLED', 'REFUNDED'];

  const filtered = bookings?.filter(b => {
    if (activeTab === 'active') {
      return activeJobStatuses.includes(b.status);
    } else {
      return pastJobStatuses.includes(b.status);
    }
  }) || [];

  const handleUpdateStatus = async (bookingId: string, currentStatus: string) => {
    let nextStatus: any = 'ACCEPTED';
    let lat = 12.9716;
    let lng = 77.5946;
    let etaMinutes = 15;

    switch (currentStatus) {
      case 'CREATED':
        nextStatus = 'ACCEPTED';
        break;
      case 'ACCEPTED':
        nextStatus = 'EN_ROUTE';
        lat = 12.9450;
        lng = 77.6110;
        etaMinutes = 5;
        break;
      case 'EN_ROUTE':
        nextStatus = 'ARRIVED';
        lat = 12.9344;
        lng = 77.6244;
        etaMinutes = 0;
        break;
      case 'ARRIVED':
        nextStatus = 'STARTED';
        lat = 12.9344;
        lng = 77.6244;
        etaMinutes = 0;
        break;
      case 'STARTED':
        nextStatus = 'COMPLETED';
        lat = 12.9344;
        lng = 77.6244;
        etaMinutes = 0;
        break;
    }

    try {
      await updateStatusMutation.mutateAsync({
        bookingId,
        status: nextStatus,
        trackingUpdates: { lat, lng, etaMinutes }
      });
    } catch (err) {
      console.error(err);
    }
  };

  const getActionButtonLabel = (status: string) => {
    switch (status) {
      case 'CREATED':
        return 'Accept Bid';
      case 'ACCEPTED':
        return 'Start Heading to Job';
      case 'EN_ROUTE':
        return 'Mark Arrived at Location';
      case 'ARRIVED':
        return 'Start Service Work';
      case 'STARTED':
        return 'Complete Service Work';
      default:
        return 'Finished';
    }
  };

  const getStatusChipColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'CONFIRMED':
        return 'bg-emerald-50 border-emerald-200 text-emerald-600';
      case 'CANCELLED':
      case 'REFUNDED':
        return 'bg-rose-50 border-rose-200 text-rose-600';
      case 'STARTED':
      case 'ARRIVED':
        return 'bg-amber-50 border-amber-200 text-amber-600';
      default:
        return 'bg-primary/10 border-primary/20 text-primary';
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Partner Jobs Center</h1>
          <p className="text-xs text-slate-500 font-medium mt-1">Accept customer bids and progress work lifecycle stages in real-time.</p>
        </div>

        {/* Tab Toggle triggers */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/50 w-fit shrink-0">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Active Duties
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'past' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Past Archive
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Synchronizing bookings index...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white border border-slate-200/80 rounded-3xl max-w-md mx-auto p-8 shadow-sm">
          <CheckCircle className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900 mb-1">No duties available</h3>
          <p className="text-xs text-slate-400">
            {activeTab === 'active'
              ? 'You do not have any pending or ongoing service appointments at this moment.'
              : 'You have not registered any past jobs in our system history.'
            }
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((job) => (
            <div
              key={job.id}
              className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col gap-4"
            >
              
              {/* Header block */}
              <div className="flex justify-between items-start gap-4">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">Job #{job.bookingNumber}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${getStatusChipColor(job.status)}`}>
                      {job.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-slate-900 mt-2">{job.subcategory}</h3>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Payout Share</span>
                  <span className="text-base font-black text-slate-900">₹{(job.totalAmount * 0.85).toFixed(2)}</span>
                </div>
              </div>

              {/* Booking specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl text-xs text-slate-600 font-medium">
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>{job.scheduledDate}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span>{job.scheduledTime}</span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="truncate">Koramangala, Bangalore</span>
                </div>
              </div>

              {/* Customer Notes */}
              <p className="text-xs text-slate-500 leading-relaxed italic pl-1 border-l-2 border-slate-200">
                Notes: "{job.notes || 'No description notes attached.'}"
              </p>

              {/* Actions Footer */}
              <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                
                {/* User reference */}
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[10px] text-primary">
                    U
                  </div>
                  <span className="text-xs font-bold text-slate-700">Customer Channel</span>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  <button
                    onClick={() => router.push(`/vendor/chat/${job.id}`)}
                    className="flex-1 sm:flex-none px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="h-4 w-4" /> Message
                  </button>

                  {activeJobStatuses.includes(job.status) && (
                    <button
                      onClick={() => handleUpdateStatus(job.id, job.status)}
                      disabled={updateStatusMutation.isPending}
                      className="flex-1 sm:flex-none px-5 py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1 group"
                    >
                      {getActionButtonLabel(job.status)}
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  )}
                </div>

              </div>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}
