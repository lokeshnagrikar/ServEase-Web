'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorProfile } from '../../../features/vendor/useVendor';
import { useVendorBookings, useUpdateBookingStatus } from '../../../features/booking/useBookings';
import { useBookingStore } from '../../../features/booking/bookingStore';
import {
  DollarSign,
  TrendingUp,
  Clock,
  Briefcase,
  AlertTriangle,
  ChevronRight,
  MessageSquare,
  Activity,
  CheckCircle,
  XCircle,
  Play,
  Star
} from 'lucide-react';

export default function VendorDashboardPage() {
  const router = useRouter();

  // Queries
  const { data: profile, isLoading: isLoadingProfile } = useVendorProfile();
  const { data: bookingsList, isLoading: isLoadingBookings } = useVendorBookings();

  // Stores
  const { activeIncomingJob, setIncomingJob } = useBookingStore();
  const updateStatusMutation = useUpdateBookingStatus();

  // Circular timer animation for incoming bids
  const [countdown, setCountdown] = useState(30);

  useEffect(() => {
    if (!activeIncomingJob) return;

    setCountdown(30);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          // Auto decline on timeout
          setIncomingJob(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeIncomingJob]);

  // Find active ongoing job to display in dashboard
  const activeJobStatuses = ['ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'STARTED'];
  const activeOngoingJob = bookingsList?.find(b => activeJobStatuses.includes(b.status)) || null;

  // Calculate metrics
  const completedJobsCount = bookingsList?.filter(b => b.status === 'COMPLETED' || b.status === 'CONFIRMED').length || 0;
  const grossIncome = completedJobsCount * (profile?.hourlyRate || 250) * 2; // Assume average 2 hrs worked
  const netEarnings = grossIncome * 0.85; // 15% platform commission

  const handleAcceptJob = async () => {
    if (!activeIncomingJob) return;
    try {
      await updateStatusMutation.mutateAsync({
        bookingId: activeIncomingJob.id,
        status: 'ACCEPTED'
      });
      // Move to jobs page or keep on dashboard
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeclineJob = () => {
    setIncomingJob(null);
  };

  const isLoading = isLoadingProfile || isLoadingBookings;

  if (isLoading) {
    return (
      <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
        <Activity className="animate-spin text-primary" /> Synchronizing dashboard metrics...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      
      {/* Welcome Banner */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider">ServEase Partner Portal</span>
          <h1 className="text-2xl font-black text-slate-900 font-display mt-0.5">Hello, {profile?.firstName}!</h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            You are currently listed for <span className="font-bold text-slate-800">{profile?.subcategory}</span> in Bangalore.
          </p>
        </div>

        {profile?.verificationLevel !== 4 && (
          <div className="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2.5 max-w-sm">
            <AlertTriangle className="h-4.5 w-4.5 text-warning shrink-0" />
            <div className="text-[10px] font-medium text-amber-700">
              <span className="font-bold">Verification Pending: </span> Complete documentation uploads to reach Level 4 verification status.
              <button onClick={() => router.push('/vendor/verification')} className="text-primary hover:underline font-bold block mt-0.5">
                Go to Verification Center &rarr;
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Incoming Job Bid Alert (Modal-like card) */}
      {activeIncomingJob && (
        <div className="p-6 rounded-3xl bg-slate-950 text-white border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6 animate-pulse">
          
          <div className="flex items-center gap-4">
            
            {/* SVG Circular Countdown */}
            <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
              <svg className="absolute transform -rotate-90 w-full h-full">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  stroke="#1e293b"
                  strokeWidth="4"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  stroke="#3b82f6"
                  strokeWidth="4"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={2 * Math.PI * 26 * (1 - countdown / 30)}
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <span className="text-sm font-black text-blue-400">{countdown}s</span>
            </div>

            <div>
              <span className="px-2 py-0.5 text-[9px] font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-full uppercase tracking-wider">
                New Service Request
              </span>
              <h3 className="text-base font-bold text-white mt-1.5">{activeIncomingJob.subcategory}</h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-1">
                Amount: <span className="text-white font-bold">₹{activeIncomingJob.totalAmount}</span> &bull; Dist: ~1.2 km away
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={handleDeclineJob}
              className="flex-1 md:flex-none px-4 py-2 border border-slate-800 hover:bg-slate-900 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all"
            >
              Decline
            </button>
            <button
              onClick={handleAcceptJob}
              disabled={updateStatusMutation.isPending}
              className="flex-1 md:flex-none px-5 py-2.5 bg-primary hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <Play className="h-4 w-4" /> Accept Job
            </button>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Metric: Today's Income */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl shrink-0">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Today's Net Income</span>
            <h4 className="text-xl font-black text-slate-900 mt-1">₹{netEarnings.toFixed(2)}</h4>
            <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5 mt-0.5">
              <TrendingUp className="h-3 w-3" /> +12% from yesterday
            </span>
          </div>
        </div>

        {/* Metric: Completed Jobs */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-primary rounded-xl shrink-0">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed Jobs</span>
            <h4 className="text-xl font-black text-slate-900 mt-1">{completedJobsCount}</h4>
            <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">All-time completions</span>
          </div>
        </div>

        {/* Metric: Active Hours */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-warning rounded-xl shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Hours Logged</span>
            <h4 className="text-xl font-black text-slate-900 mt-1">{completedJobsCount * 2} hrs</h4>
            <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">Calculated at 2 hrs avg</span>
          </div>
        </div>

        {/* Metric: Ratings */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-warning rounded-xl shrink-0">
            <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ratings Average</span>
            <h4 className="text-xl font-black text-slate-900 mt-1">{profile?.rating || '0.0'}</h4>
            <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">From {profile?.totalReviews} customer feedback</span>
          </div>
        </div>

      </div>

      {/* Main Grid: Active Ongoing Service & Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Active service updates */}
        <div className="lg:col-span-2">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            <h2 className="text-base font-bold text-slate-900 font-display">Active Service Ticket</h2>

            {activeOngoingJob ? (
              <div className="p-4 rounded-xl border border-blue-100 bg-primary/[0.01] flex flex-col gap-4">
                
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="px-2 py-0.5 text-[8px] font-bold text-primary bg-primary/10 rounded-full border border-primary/20 uppercase tracking-wider">
                      {activeOngoingJob.status.replace('_', ' ')}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-2">{activeOngoingJob.subcategory}</h3>
                    <p className="text-[10px] text-slate-500 font-semibold mt-1">
                      Appointment: {activeOngoingJob.scheduledTime} &bull; Date: {activeOngoingJob.scheduledDate}
                    </p>
                  </div>
                  
                  <span className="text-sm font-black text-slate-800">
                    Payout: ₹{(activeOngoingJob.totalAmount * 0.85).toFixed(2)}
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-[10px] text-slate-500 font-medium leading-none">
                    Notes: "{activeOngoingJob.notes || 'No notes provided.'}"
                  </span>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => router.push(`/vendor/chat/${activeOngoingJob.id}`)}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-[10px] font-bold flex items-center gap-1"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Message Customer
                    </button>
                    <button
                      onClick={() => router.push('/vendor/jobs')}
                      className="px-3.5 py-1.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-[10px] font-bold flex items-center gap-1 group"
                    >
                      Manage Job
                      <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-10">
                <Briefcase className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-400 font-medium">No ongoing service jobs in progress.</p>
                <button
                  onClick={() => router.push('/vendor/jobs')}
                  className="mt-3 px-4 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-[10px] font-bold text-slate-600 transition-colors"
                >
                  View Bookings Ledger
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Performance guidelines */}
        <div className="lg:col-span-1">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">Pro Partner Tip</h3>
            
            <div className="flex gap-3 text-xs leading-relaxed text-slate-600 font-medium">
              <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              <p>
                Always double-check safety protocols and wear company badges before entering customer households. Verify the customer identity code at the door.
              </p>
            </div>

            <div className="flex gap-3 text-xs leading-relaxed text-slate-600 font-medium">
              <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              <p>
                Do not complete status transitions before reaching coordinates. Falsifying arrival metrics leads to ranking penalties.
              </p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
