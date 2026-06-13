'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorBookings, useUpdateBookingStatus } from '../../../../features/booking/useBookings';
import { useBookingStore } from '../../../../features/booking/bookingStore';
import {
  Radio,
  MapPin,
  Clock,
  DollarSign,
  AlertCircle,
  Activity,
  CheckCircle,
  Play,
  XCircle,
  TrendingUp,
  Map
} from 'lucide-react';

export default function IncomingJobsPage() {
  const router = useRouter();

  // Fetch all bookings assigned to this vendor
  const { data: bookings, isLoading } = useVendorBookings();
  const updateStatusMutation = useUpdateBookingStatus();
  const { setIncomingJob } = useBookingStore();

  // Filter incoming bookings (status is 'CREATED' or 'SEARCHING_VENDOR')
  const incomingBookings = bookings?.filter(b => b.status === 'CREATED' || b.status === 'SEARCHING_VENDOR') || [];

  // Countdown timers mapped by booking ID
  const [countdowns, setCountdowns] = useState<Record<string, number>>({});

  useEffect(() => {
    if (incomingBookings.length === 0) return;

    // Initialize countdowns for new jobs
    setCountdowns(prev => {
      const next = { ...prev };
      incomingBookings.forEach(b => {
        if (next[b.id] === undefined) {
          next[b.id] = 30; // 30 seconds limit
        }
      });
      return next;
    });

    const interval = setInterval(() => {
      setCountdowns(prev => {
        const next = { ...prev };
        let changed = false;

        Object.keys(next).forEach(id => {
          if (next[id] > 0) {
            next[id] -= 1;
            changed = true;
          } else {
            // Auto decline on timeout
            delete next[id];
            // Remove from store's active incoming job if matched
            setIncomingJob(null);
            changed = true;
          }
        });

        return changed ? next : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [incomingBookings, setIncomingJob]);

  const handleAcceptJob = async (bookingId: string) => {
    try {
      await updateStatusMutation.mutateAsync({
        bookingId,
        status: 'ACCEPTED'
      });
      // Redirect to the job details page
      router.push(`/vendor/jobs/${bookingId}`);
    } catch (err) {
      console.error('Failed to accept job:', err);
    }
  };

  const handleDeclineJob = (bookingId: string) => {
    // Simply clear the countdown to remove it from view
    setCountdowns(prev => {
      const next = { ...prev };
      delete next[bookingId];
      return next;
    });
    setIncomingJob(null);
  };

  // Filter out expired incoming jobs from local view
  const visibleIncomingJobs = incomingBookings.filter(b => countdowns[b.id] !== undefined && countdowns[b.id] > 0);

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900 flex items-center gap-2">
            <Radio className="h-8 w-8 text-primary animate-pulse" /> Live Broadcast Offers
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">Accept nearby service requests before they are broadcasted to other partners.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2 bg-white border border-slate-200/80 rounded-3xl shadow-sm">
          <Activity className="animate-spin text-primary" /> Connecting to broadcast signals...
        </div>
      ) : visibleIncomingJobs.length === 0 ? (
        /* Premium Live Radar Scanning Empty State */
        <div className="py-20 bg-white border border-slate-200/80 rounded-3xl flex flex-col items-center justify-center text-center p-8 shadow-sm relative overflow-hidden">
          
          {/* Radar Circles Effect */}
          <div className="relative h-40 w-40 flex items-center justify-center mb-6">
            <div className="absolute inset-0 rounded-full border border-primary/10 animate-ping" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-4 rounded-full border border-primary/20 animate-ping" style={{ animationDuration: '2s' }} />
            <div className="absolute inset-8 rounded-full border border-primary/30 animate-ping" style={{ animationDuration: '1.5s' }} />
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center border border-primary/30 shadow-inner">
              <Radio className="h-8 w-8 text-primary animate-pulse" />
            </div>
          </div>

          <h3 className="text-base font-bold text-slate-900 mb-1.5">Scanning for incoming bids...</h3>
          <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
            Your status is active and online. As soon as a customer requests a service matching your profile, it will appear here. Keep this page open.
          </p>
          
          <div className="mt-6 flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> GPS Live: Bengaluru Central
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {visibleIncomingJobs.map((job) => {
            const countdown = countdowns[job.id] || 30;
            const distanceStr = '1.3 km'; // Mock distance
            const etaStr = '4 mins'; // Mock time
            
            return (
              <div
                key={job.id}
                className="p-6 bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-xl hover:shadow-2xl transition-all relative overflow-hidden flex flex-col gap-6"
              >
                {/* Background accent glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full filter blur-3xl pointer-events-none" />

                {/* Header layout */}
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4 z-10">
                  <div className="flex items-center gap-4">
                    {/* Radial timer countdown */}
                    <div className="relative h-16 w-16 shrink-0 flex items-center justify-center bg-slate-900 rounded-2xl border border-slate-800">
                      <svg className="absolute transform -rotate-90 w-full h-full p-1">
                        <circle
                          cx="28"
                          cy="28"
                          r="22"
                          stroke="#1e293b"
                          strokeWidth="3.5"
                          fill="transparent"
                        />
                        <circle
                          cx="28"
                          cy="28"
                          r="22"
                          stroke="#3b82f6"
                          strokeWidth="3.5"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 22}
                          strokeDashoffset={2 * Math.PI * 22 * (1 - countdown / 30)}
                          className="transition-all duration-1000 ease-linear"
                        />
                      </svg>
                      <span className="text-sm font-black text-blue-400">{countdown}s</span>
                    </div>

                    <div>
                      <span className="px-2.5 py-0.5 text-[9px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full uppercase tracking-wider">
                        Immediate Request
                      </span>
                      <h3 className="text-lg font-black text-white mt-1.5">{job.subcategory}</h3>
                      <p className="text-[10px] text-slate-400 font-semibold mt-1">
                        Category: <span className="text-slate-200">{job.category}</span>
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Your Payout share</span>
                    <span className="text-2xl font-black text-emerald-400">₹{(job.totalAmount * 0.85).toFixed(2)}</span>
                    <span className="text-[9px] text-slate-500 block mt-0.5">₹{job.totalAmount} Gross (15% fee)</span>
                  </div>
                </div>

                {/* Job Specs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/60 p-4 rounded-2xl text-xs text-slate-300 font-medium border border-slate-800/80 z-10">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4.5 w-4.5 text-primary shrink-0" />
                    <div>
                      <span className="text-[9px] text-slate-500 block">Distance</span>
                      <span>{distanceStr} ({etaStr} travel)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4.5 w-4.5 text-primary shrink-0" />
                    <div>
                      <span className="text-[9px] text-slate-500 block">Appt Time</span>
                      <span>Today &bull; {job.scheduledTime}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Map className="h-4.5 w-4.5 text-primary shrink-0" />
                    <div>
                      <span className="text-[9px] text-slate-500 block">Location Code</span>
                      <span>Koramangala, Zone 4</span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="z-10">
                  <span className="text-[9px] text-slate-500 font-bold uppercase block mb-1">Customer Job description</span>
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/40 p-4 rounded-xl border border-slate-900 border-l-2 border-l-primary/60 italic">
                    "{job.notes || 'No description notes attached.'}"
                  </p>
                </div>

                {/* Actions Footer */}
                <div className="border-t border-slate-900 pt-4 flex flex-col sm:flex-row justify-between items-center gap-4 z-10">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-warning" />
                    <span className="text-[10px] text-slate-400 font-semibold">Bidding window closes automatically in {countdown}s.</span>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <button
                      onClick={() => handleDeclineJob(job.id)}
                      className="flex-1 sm:flex-none px-5 py-2.5 border border-slate-800 hover:bg-slate-900 hover:text-white rounded-xl text-xs font-bold text-slate-400 transition-colors"
                    >
                      Decline Offer
                    </button>
                    <button
                      onClick={() => handleAcceptJob(job.id)}
                      disabled={updateStatusMutation.isPending}
                      className="flex-1 sm:flex-none px-6 py-2.5 bg-primary hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-1.5"
                    >
                      <Play className="h-4 w-4" /> Accept & Secure Job
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
