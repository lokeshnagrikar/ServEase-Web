'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useVendors } from '../../features/vendor/useVendors';
import { useBookingStore } from '../../features/booking/bookingStore';
import { Star, MapPin, ArrowRight, Activity, SlidersHorizontal, CheckCircle2 } from 'lucide-react';

function VendorsPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const categoryFilter = searchParams.get('category') || '';
  const subcatFilter = searchParams.get('subcategory') || '';

  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(500);

  // Fetch vendors list via react-query
  const { data: vendors, isLoading } = useVendors({
    category: categoryFilter || undefined
  });

  const setCheckoutDetails = useBookingStore(state => state.setCheckoutDetails);

  // Client-side filtering logic
  const filteredVendors = vendors?.filter(v => {
    if (subcatFilter && v.subcategory !== subcatFilter) return false;
    if (v.rating < minRating) return false;
    if (v.hourlyRate > maxPrice) return false;
    return true;
  });

  const handleBookNow = (vendor: any) => {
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
    <div className="max-w-6xl mx-auto px-4 pt-10 pb-16">
      
      {/* Title block */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">
          {categoryFilter ? `${categoryFilter} Professionals` : 'All Service Professionals'}
        </h1>
        {subcatFilter && <p className="text-xs text-slate-500 font-semibold mt-1">Filtering by subcategory: {subcatFilter}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Filters Sidebar */}
        <div className="lg:col-span-1 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm h-fit flex flex-col gap-6">
          <div className="flex items-center gap-2 text-slate-900 font-bold border-b border-slate-100 pb-4">
            <SlidersHorizontal className="h-4.5 w-4.5 text-primary" />
            <span>Filters</span>
          </div>

          {/* Rating filter */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-3">Minimum Rating</label>
            <div className="flex flex-col gap-2">
              {[0, 4.5, 4.8].map((rating) => (
                <button
                  key={rating}
                  onClick={() => setMinRating(rating)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold text-left transition-colors flex items-center justify-between ${
                    minRating === rating
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <span>{rating === 0 ? 'Any Rating' : `${rating}★ & above`}</span>
                  {minRating === rating && <CheckCircle2 className="h-4 w-4" />}
                </button>
              ))}
            </div>
          </div>

          {/* Price range filter */}
          <div>
            <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              <span>Max Hourly Rate</span>
              <span className="text-primary font-bold font-sans">₹{maxPrice}/hr</span>
            </div>
            <input
              type="range"
              min="100"
              max="500"
              step="50"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
          </div>
        </div>

        {/* Vendors Listing Grid */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
              <Activity className="animate-spin text-primary" /> Fetching available professionals...
            </div>
          ) : filteredVendors && filteredVendors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredVendors.map((vendor) => (
                <div
                  key={vendor.id}
                  className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-xl transition-all flex flex-col gap-5"
                >
                  {/* Vendor Intro */}
                  <div className="flex gap-4">
                    <img
                      src={vendor.profileImage}
                      alt={vendor.businessName}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-base text-slate-900 truncate">{vendor.businessName}</h3>
                        {/* Rating */}
                        <div className="flex items-center gap-0.5 text-xs font-semibold text-slate-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-lg shrink-0">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500 shrink-0" />
                          <span>{vendor.rating}</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                        {vendor.firstName} {vendor.lastName} &bull; {vendor.category} ({vendor.subcategory})
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {vendor.bio}
                  </p>

                  <div className="flex items-center gap-4 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-0.5"><MapPin className="h-3.5 w-3.5 text-primary" /> 1.2 km away</span>
                    <span>{vendor.experienceYears} Years Exp</span>
                    <span>{vendor.completedJobs} Jobs done</span>
                  </div>

                  {/* Actions footer */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-1">
                    <div>
                      <span className="text-[9px] uppercase text-slate-400 font-bold tracking-wider">Rate</span>
                      <p className="text-base font-extrabold text-slate-900">₹{vendor.hourlyRate}<span className="text-xs font-normal text-slate-500">/hr</span></p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => router.push(`/vendors/${vendor.id}`)}
                        className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
                      >
                        Profile
                      </button>
                      <button
                        onClick={() => handleBookNow(vendor)}
                        className="px-3.5 py-1.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-md flex items-center gap-0.5 group"
                      >
                        Book Now
                        <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 border border-dashed border-slate-200 rounded-2xl bg-white max-w-md mx-auto">
              <p className="text-slate-500 text-sm">No service professionals match the selected filters.</p>
              <button
                onClick={() => {
                  setMinRating(0);
                  setMaxPrice(500);
                }}
                className="mt-3 text-xs text-primary font-semibold hover:underline"
              >
                Reset all filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VendorsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md p-6 bg-white border border-slate-100 rounded-2xl shadow-sm text-center animate-pulse">
          <p className="text-slate-600 text-sm font-semibold">Loading service providers...</p>
        </div>
      </div>
    }>
      <VendorsPageContent />
    </Suspense>
  );
}
