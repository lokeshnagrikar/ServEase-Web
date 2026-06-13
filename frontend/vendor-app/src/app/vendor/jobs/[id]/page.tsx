'use client';

import React, { use, useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useVendorBookings, useUpdateBookingStatus } from '../../../../features/booking/useBookings';
import { useBookingStore } from '../../../../features/booking/bookingStore';
import { useTrackingSocket } from '../../../../features/tracking/useTrackingSocket';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Phone,
  MessageSquare,
  Activity,
  ChevronRight,
  AlertCircle,
  DollarSign,
  Navigation,
  Compass,
  ArrowRight,
  ShieldAlert,
  UserCheck
} from 'lucide-react';

export default function JobDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: bookingId } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Queries & Mutations
  const { data: bookings, isLoading } = useVendorBookings();
  const updateStatusMutation = useUpdateBookingStatus();
  const updateBookingInStore = useBookingStore(state => state.updateBookingInStore);

  // Retrieve matching job
  const job = bookings?.find(b => b.id === bookingId) || null;

  // Local navigation tracking metrics
  const [simulatedDistance, setSimulatedDistance] = useState(1.4);
  const [simulatedEta, setSimulatedEta] = useState(15);
  const [gpsStep, setGpsStep] = useState(0);

  // Connect to live GPS tracking socket
  const { emitLocationUpdate } = useTrackingSocket(bookingId, (state) => {
    console.log('[Vendor Job] Received tracking status update:', state);
    if (state.bookingStatus && job && state.bookingStatus !== job.status) {
      // If status changed on backend (e.g. ARRIVED due to geofencing), update local cache
      const updatedJob = { ...job, status: state.bookingStatus as any };
      updateBookingInStore(updatedJob);
      queryClient.setQueryData(['bookings'], (old: any) => {
        if (!old) return old;
        return old.map((b: any) => b.id === bookingId ? updatedJob : b);
      });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['earnings'] });
    }
  });

  // Handle GPS coordinate stream simulation when en route
  useEffect(() => {
    if (!job || job.status !== 'EN_ROUTE') {
      setGpsStep(0);
      return;
    }

    const startLat = 12.9650;
    const startLng = 77.6010;
    const endLat = 12.9344;
    const endLng = 77.6244;
    const totalSteps = 10;

    // Send initial en-route location update immediately
    emitLocationUpdate(startLat, startLng);

    const timer = setInterval(() => {
      setGpsStep((prevStep) => {
        const nextStep = prevStep + 1;
        const fraction = Math.min(nextStep / totalSteps, 1.0);
        const lat = startLat + (endLat - startLat) * fraction;
        const lng = startLng + (endLng - startLng) * fraction;

        // Emit live coordinate update to the tracking-service socket
        emitLocationUpdate(lat, lng);

        // Update local UI metrics representation
        const dist = 1.4 * (1.0 - fraction);
        const eta = Math.round(15 * (1.0 - fraction));
        setSimulatedDistance(Math.round(dist * 100) / 100);
        setSimulatedEta(eta);

        if (nextStep >= totalSteps) {
          clearInterval(timer);
        }

        return nextStep;
      });
    }, 4000);

    return () => clearInterval(timer);
  }, [job?.status, bookingId]);

  // Adjust distance & ETA according to static non-en-route states
  useEffect(() => {
    if (!job) return;
    if (job.status !== 'EN_ROUTE') {
      if (job.status === 'ARRIVED' || job.status === 'STARTED') {
        setSimulatedDistance(0);
        setSimulatedEta(0);
      } else {
        setSimulatedDistance(1.4);
        setSimulatedEta(15);
      }
    }
  }, [job?.status]);

  if (isLoading) {
    return (
      <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
        <Activity className="animate-spin text-primary" /> Synchronizing service ticket details...
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-md mx-auto mt-20 text-center bg-white border border-slate-200/80 rounded-3xl p-8 shadow-sm">
        <AlertCircle className="h-12 w-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Job Ticket Expired</h2>
        <p className="text-sm text-slate-500 mb-6">We could not find the selected service appointment or it has been reassigned.</p>
        <button
          onClick={() => router.push('/vendor/jobs')}
          className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
        >
          Return to Jobs Center
        </button>
      </div>
    );
  }

  const handleUpdateStatus = async () => {
    let nextStatus: typeof job.status = 'ACCEPTED';
    let lat = 12.9716;
    let lng = 77.5946;
    let etaMinutes = 15;

    switch (job.status) {
      case 'CREATED':
        nextStatus = 'ACCEPTED';
        break;
      case 'ACCEPTED':
        nextStatus = 'EN_ROUTE';
        lat = 12.9450;
        lng = 77.6110;
        etaMinutes = 6;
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
        bookingId: job.id,
        status: nextStatus,
        trackingUpdates: { lat, lng, etaMinutes }
      });
    } catch (err) {
      console.error(err);
    }
  };

  const getStatusStepIndex = (status: string) => {
    const sequence = ['CREATED', 'ACCEPTED', 'EN_ROUTE', 'ARRIVED', 'STARTED', 'COMPLETED'];
    return sequence.indexOf(status);
  };

  const currentStep = getStatusStepIndex(job.status);

  const steps = [
    { title: 'Bid Received', desc: 'Awaiting acceptance' },
    { title: 'Job Accepted', desc: 'Appointment locked' },
    { title: 'En Route', desc: 'Heading to location' },
    { title: 'Arrived', desc: 'At client doorstep' },
    { title: 'Work In Progress', desc: 'Performing service' },
    { title: 'Job Completed', desc: 'Funds released' }
  ];

  const getActionButtonLabel = () => {
    switch (job.status) {
      case 'CREATED':
        return 'Accept & Secure Job';
      case 'ACCEPTED':
        return 'Start Driving to Customer';
      case 'EN_ROUTE':
        return 'Confirm Doorstep Arrival';
      case 'ARRIVED':
        return 'Start Service Operations';
      case 'STARTED':
        return 'Mark Service Complete';
      default:
        return 'Service Order Completed';
    }
  };

  const isCompleted = job.status === 'COMPLETED' || job.status === 'CONFIRMED' || job.status === 'CANCELLED' || job.status === 'REFUNDED';

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      
      {/* Top action header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/vendor/jobs')}
          className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-xl transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Service Ticket Detail</span>
          <h1 className="text-xl font-black text-slate-900 font-display">Job #{job.bookingNumber} &bull; {job.subcategory}</h1>
        </div>
      </div>

      {/* Main Grid: Info columns + Map/invoice sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left 2 Columns: Job info & Progress */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Progress Timeline card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Service Progress Lifecycle</h3>
            
            {/* Timeline track */}
            <div className="flex flex-col gap-6 relative pl-6 border-l border-slate-200">
              {steps.map((step, idx) => {
                const isPassed = currentStep >= idx;
                const isCurrent = currentStep === idx;
                
                return (
                  <div key={idx} className="relative flex flex-col gap-0.5">
                    {/* Circle dot on track */}
                    <div className={`absolute -left-[30px] top-0 h-4 w-4 rounded-full border-2 bg-white flex items-center justify-center transition-all ${
                      isPassed 
                        ? 'border-primary bg-primary text-white scale-110 shadow-sm shadow-primary/20'
                        : 'border-slate-300'
                    }`}>
                      {isPassed && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>

                    <h4 className={`text-xs font-bold transition-all ${isCurrent ? 'text-primary' : isPassed ? 'text-slate-800' : 'text-slate-400'}`}>
                      {step.title} {isCurrent && <span className="text-[8px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 ml-2">Active State</span>}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-semibold">{step.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Action CTA bar */}
            {!isCompleted && (
              <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row justify-between items-center gap-4 mt-2">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Awaiting your transition action</span>
                </div>

                <button
                  onClick={handleUpdateStatus}
                  disabled={updateStatusMutation.isPending}
                  className="w-full sm:w-auto px-6 py-3 bg-primary hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2"
                >
                  {updateStatusMutation.isPending ? 'Updating Order State...' : getActionButtonLabel()}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Job Specifications / Customer Info */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Customer & Site Profile</h3>

            {/* Customer info card */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-slate-200 flex items-center justify-center font-bold text-sm text-primary border border-slate-300/50">
                  U
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Premium Customer</h4>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                    <UserCheck className="h-3 w-3 text-emerald-500" /> Identity Verified
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="tel:+919876543210"
                  className="p-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-xl transition-all"
                  title="Call Customer"
                >
                  <Phone className="h-4 w-4" />
                </a>
                <button
                  onClick={() => router.push(`/vendor/chat/${job.id}`)}
                  className="p-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 rounded-xl transition-all flex items-center gap-1.5"
                  title="Chat with Customer"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span className="text-[10px] font-bold px-1.5">Chat</span>
                </button>
              </div>
            </div>

            {/* Scheduling & Site Coordinates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-3 rounded-xl border border-slate-100/50 bg-slate-50/20">
                <Calendar className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[9px] uppercase text-slate-400 font-bold block mb-0.5">Appointment Date</span>
                  <span className="text-xs font-bold text-slate-800">{job.scheduledDate}</span>
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-xl border border-slate-100/50 bg-slate-50/20">
                <Clock className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[9px] uppercase text-slate-400 font-bold block mb-0.5">Time Frame Slot</span>
                  <span className="text-xs font-bold text-slate-800">{job.scheduledTime}</span>
                </div>
              </div>
            </div>

            {/* Site Address */}
            <div className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-100/50 bg-slate-50/20">
              <MapPin className="h-5 w-5 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <span className="text-[9px] uppercase text-slate-400 font-bold block mb-0.5">Service Address</span>
                <span className="text-xs font-bold text-slate-800">42, Ground Floor, 5th Cross, Koramangala 3rd Block, Bangalore - 560034</span>
              </div>
            </div>

            {/* Custom Notes */}
            <div>
              <span className="text-[9px] uppercase text-slate-400 font-bold block mb-1.5">Special Instructions / Description</span>
              <p className="text-xs text-slate-600 leading-relaxed bg-amber-500/[0.02] border border-amber-500/10 p-4 rounded-xl italic text-slate-700">
                "{job.notes || 'No customer requirements attached.'}"
              </p>
            </div>

          </div>

        </div>

        {/* Right 1 Column: Simulated GPS Map & Financial logs */}
        <div className="flex flex-col gap-6 sticky top-24">
          
          {/* Simulated Travel GPS Map */}
          {job.status !== 'CREATED' && (
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4 overflow-hidden relative">
              <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                <Compass className="h-4.5 w-4.5 text-primary" /> Distance & Dispatch Live
              </h3>
              
              {/* Map Canvas Simulator */}
              <div className="h-44 rounded-xl bg-slate-950 border border-slate-800 relative flex items-center justify-center overflow-hidden">
                {/* Background grid matrix lines */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:1.5rem_1.5rem] opacity-30" />
                
                {/* Compass radar sweep */}
                <div className="absolute h-40 w-40 rounded-full border border-primary/20 animate-pulse" />
                <div className="absolute h-24 w-24 rounded-full border border-primary/10" />

                {/* Dispatch tracking points */}
                {job.status === 'EN_ROUTE' ? (
                  <>
                    {/* Pulsing route line */}
                    <div className="absolute w-24 h-0.5 bg-dashed border-t border-dashed border-primary/60 transform rotate-12" />
                    
                    {/* Vendor Marker */}
                    <div className="absolute top-12 left-10 flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-primary animate-ping absolute" />
                      <div className="h-3 w-3 rounded-full bg-primary border border-white z-10" />
                      <span className="text-[8px] bg-slate-900 text-white font-extrabold px-1 rounded mt-1">PRO</span>
                    </div>

                    {/* Customer Marker */}
                    <div className="absolute bottom-12 right-12 flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-rose-500 border border-white z-10" />
                      <span className="text-[8px] bg-slate-900 text-white font-bold px-1 rounded mt-1">Home</span>
                    </div>
                  </>
                ) : (job.status === 'ARRIVED' || job.status === 'STARTED') ? (
                  <div className="flex flex-col items-center gap-2 z-10">
                    <div className="h-12 w-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                      <Navigation className="h-6 w-6 text-emerald-500 animate-bounce" />
                    </div>
                    <span className="text-[10px] font-bold text-white uppercase tracking-wider">At Customer Location</span>
                  </div>
                ) : (
                  <div className="text-center text-slate-500 text-xs">
                    <Navigation className="h-5 w-5 text-slate-700 mx-auto mb-2" />
                    <p className="font-semibold">GPS simulation ready</p>
                  </div>
                )}
              </div>

              {/* GPS specifications */}
              <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-3">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Est Distance</span>
                  <span className="font-bold text-slate-800">
                    {job.status === 'ARRIVED' || job.status === 'STARTED' || job.status === 'COMPLETED'
                      ? '0.0 km'
                      : `${simulatedDistance.toFixed(1)} km`}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">ETA Target</span>
                  <span className="font-bold text-slate-800">
                    {job.status === 'ARRIVED' || job.status === 'STARTED' || job.status === 'COMPLETED'
                      ? 'Arrived'
                      : `${simulatedEta} mins`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Earnings invoice card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
            <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Invoice & Payout share</h3>
            
            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Customer Bill (Gross):</span>
                <span className="font-bold text-slate-800">₹{job.totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-rose-500">
                <span className="font-medium">Platform Service Fee (15%):</span>
                <span>- ₹{job.platformFee.toFixed(2)}</span>
              </div>
              
              <div className="border-t border-slate-100 pt-3 flex justify-between text-sm font-black">
                <span className="text-slate-900">Your Net Earnings:</span>
                <span className="text-emerald-600">₹{(job.totalAmount * 0.85).toFixed(2)}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl flex items-start gap-2.5 mt-2 border border-slate-100">
              <ShieldAlert className="h-4.5 w-4.5 text-slate-400 shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-500 leading-normal font-semibold">
                Earnings are deposited immediately in your ServEase wallet upon complete signature verification from the customer.
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
