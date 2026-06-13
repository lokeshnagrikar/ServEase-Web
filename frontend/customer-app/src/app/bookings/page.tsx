'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBookingsList } from '../../features/booking/useBookings';
import {
  Calendar,
  Clock,
  MapPin,
  ChevronRight,
  MessageSquare,
  Activity,
  User,
  Star,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function BookingsPage() {
  const router = useRouter();
  const { data: bookings, isLoading } = useBookingsList();
  
  // Tab states: 'active' | 'past'
  const [activeTab, setActiveTab] = useState<'active' | 'past'>('active');

  const activeStatuses = ['CREATED', 'SEARCHING_VENDOR', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'STARTED'];
  const pastStatuses = ['COMPLETED', 'CONFIRMED', 'CANCELLED', 'REFUNDED'];

  const filteredBookings = bookings?.filter(b => {
    if (activeTab === 'active') {
      return activeStatuses.includes(b.status);
    } else {
      return pastStatuses.includes(b.status);
    }
  }) || [];

  const getStatusColor = (status: string) => {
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
    <div className="max-w-4xl mx-auto px-4 pt-10 pb-16">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Your Bookings Ledger</h1>
          <p className="text-xs text-slate-500 font-medium mt-1">Manage scheduled, ongoing, and past service appointments.</p>
        </div>

        {/* Tab triggers */}
        <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200/50 w-fit">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'active' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Ongoing Appts
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'past' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Past History
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Loading booking history...
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="text-center py-16 bg-white border border-slate-200/80 rounded-3xl p-8 max-w-md mx-auto shadow-sm">
          <Calendar className="h-10 w-10 text-slate-300 mx-auto mb-4" />
          <h3 className="text-sm font-bold text-slate-900 mb-1">No appointments found</h3>
          <p className="text-xs text-slate-400 mb-6">
            {activeTab === 'active' 
              ? 'You do not have any active service appointments in progress right now.' 
              : 'You have not completed any booking transactions in the past.'
            }
          </p>
          <button
            onClick={() => router.push('/categories')}
            className="px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
          >
            Find a Professional
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filteredBookings.map((b) => (
            <div
              key={b.id}
              className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              {/* Vendor & Details Block */}
              <div className="flex gap-4 items-start">
                <img
                  src={b.vendorImage}
                  alt={b.vendorName}
                  className="h-14 w-14 rounded-2xl object-cover border border-slate-100 shrink-0"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900">{b.vendorName}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${getStatusColor(b.status)}`}>
                      {b.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-semibold mt-0.5">{b.subcategory}</p>

                  <div className="flex flex-wrap items-center gap-4 mt-3 text-[10px] text-slate-500 font-semibold">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> {b.scheduledDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {b.scheduledTime}
                    </span>
                    <span className="text-slate-900 font-bold">
                      Invoice: ₹{b.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Anchors */}
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-50 pt-4 md:border-t-0 md:pt-0 shrink-0">
                {activeStatuses.includes(b.status) && (
                  <>
                    <button
                      onClick={() => router.push(`/chat/${b.id}`)}
                      className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-colors flex items-center gap-1.5"
                    >
                      <MessageSquare className="h-4 w-4" /> Message
                    </button>
                    <button
                      onClick={() => router.push(`/tracking/${b.id}`)}
                      className="px-4 py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1 group"
                    >
                      Track Job
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </>
                )}

                {b.status === 'COMPLETED' && (
                  <button
                    onClick={() => router.push(`/reviews/${b.id}`)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                  >
                    <Star className="h-4 w-4 fill-white text-white" /> Write Review
                  </button>
                )}

                {b.status === 'CONFIRMED' && (
                  <span className="px-3 py-1.5 bg-slate-100 rounded-xl text-[10px] font-bold text-slate-500 flex items-center gap-1">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600" /> Review Submitted
                  </span>
                )}

                {(b.status === 'CANCELLED' || b.status === 'REFUNDED') && (
                  <span className="px-3 py-1.5 bg-slate-50 rounded-xl text-[10px] font-bold text-rose-500 flex items-center gap-1 border border-rose-100">
                    <AlertCircle className="h-3.5 w-3.5" /> Order Cancelled
                  </span>
                )}
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
