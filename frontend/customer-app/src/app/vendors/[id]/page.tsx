'use client';

import React, { use } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorDetails } from '../../../features/vendor/useVendors';
import { useBookingStore } from '../../../features/booking/bookingStore';
import {
  Star,
  MapPin,
  Clock,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  MessageSquare,
  ArrowRight,
  Activity,
  ArrowLeft
} from 'lucide-react';

export default function VendorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // Await params promise in Next.js 16
  const { id } = use(params);
  const router = useRouter();

  // Query details from TanStack query hook
  const { data: vendor, isLoading } = useVendorDetails(id);

  const setCheckoutDetails = useBookingStore(state => state.setCheckoutDetails);

  if (isLoading) {
    return (
      <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
        <Activity className="animate-spin text-primary" /> Loading vendor credentials...
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <p className="text-slate-500">Vendor profile could not be found.</p>
        <button onClick={() => router.back()} className="mt-4 text-xs text-primary font-bold hover:underline">
          Go Back
        </button>
      </div>
    );
  }

  const handleStartBooking = () => {
    setCheckoutDetails({
      vendorId: vendor.id,
      vendorName: vendor.businessName,
      vendorImage: vendor.profileImage,
      subcategory: vendor.subcategory,
      basePrice: vendor.hourlyRate
    });
    router.push('/bookings/new');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 pt-8 pb-16">
      
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4.5 w-4.5" /> Back to listings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Details Sheet (Left Column) */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          {/* Intro Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-6">
            <img
              src={vendor.profileImage}
              alt={vendor.businessName}
              className="w-24 h-24 rounded-2xl object-cover border border-slate-100 shrink-0"
            />
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-slate-900 font-display leading-tight">{vendor.businessName}</h1>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Managed by {vendor.firstName} {vendor.lastName} &bull; {vendor.category}
              </p>

              {/* Badges block */}
              <div className="flex flex-wrap items-center gap-4 mt-4 text-xs text-slate-600 font-medium">
                <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-amber-500 text-amber-500" /> {vendor.rating} ({vendor.totalReviews} reviews)</span>
                <span className="flex items-center gap-1"><Briefcase className="h-4 w-4 text-slate-400" /> {vendor.experienceYears} Years Exp</span>
                <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-slate-400" /> 1.2 km away</span>
              </div>
            </div>
          </div>

          {/* About / Bio block */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-4">About Professional</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {vendor.bio}
            </p>
          </div>

          {/* Trust Credentials */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-4">Verification & Badges</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-emerald-900">Background Checked</h4>
                  <p className="text-[10px] text-emerald-600 font-medium">Aadhaar/PAN verified by admins</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-blue-50/50 border border-blue-100 rounded-xl">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-blue-900">Certified Professional</h4>
                  <p className="text-[10px] text-blue-600 font-medium">Trade certificates approved</p>
                </div>
              </div>
            </div>
          </div>

          {/* Client Reviews Log */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 font-display mb-6">Customer Reviews</h2>
            <div className="flex flex-col gap-6">
              {vendor.reviews.map((rev) => (
                <div key={rev.id} className="border-b border-slate-100 last:border-0 pb-6 last:pb-0">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-primary">
                        {rev.customerName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{rev.customerName}</h4>
                        <span className="text-[10px] text-slate-400 font-medium">{rev.createdAt}</span>
                      </div>
                    </div>
                    {/* Stars */}
                    <div className="flex items-center gap-0.5 text-xs text-amber-500 font-semibold">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      <span>{rev.rating}</span>
                    </div>
                  </div>
                  <p className="text-slate-600 text-xs leading-relaxed italic pl-10">
                    "{rev.comment}"
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Pricing & Booking Card (Right Column) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-md sticky top-24 flex flex-col gap-6">
            <div>
              <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Hourly Rate</span>
              <p className="text-3xl font-extrabold text-slate-900">₹{vendor.hourlyRate}<span className="text-xs font-normal text-slate-500">/hour</span></p>
              <p className="text-[11px] text-slate-500 mt-1">Final invoice depends on total hours worked.</p>
            </div>

            {/* Availability preview */}
            <div className="border-t border-b border-slate-100 py-4 flex flex-col gap-3">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary" /> Active Work Hours</span>
              <div className="flex flex-col gap-1.5 text-xs text-slate-600">
                <p className="flex justify-between"><span>Mon - Fri</span><span className="font-semibold text-slate-900">09:00 AM - 05:00 PM</span></p>
                <p className="flex justify-between"><span>Response Time</span><span className="font-semibold text-emerald-600">Under 15 mins</span></p>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleStartBooking}
                className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center justify-center gap-1.5 group"
              >
                Configure Booking
                <ArrowRight className="h-4.5 w-4.5 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => {
                  // Prepopulate chat state and redirect to chat
                  router.push(`/chat/b_active_1`);
                }}
                className="w-full py-3 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-colors flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="h-4 w-4" /> Message Professional
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
