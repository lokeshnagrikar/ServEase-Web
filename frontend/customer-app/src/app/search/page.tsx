'use client';

import React, { useState } from 'react';
import { useVendors, useCategories } from '../../features/vendor/useVendors';
import { useBookingStore } from '../../features/booking/bookingStore';
import { Search, Sparkles, Star, MapPin, ArrowRight, Activity, ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiMatchedCategory, setAiMatchedCategory] = useState<string | null>(null);

  // TanStack Query for categories and matching vendors
  const { data: categories } = useCategories();
  const { data: vendors, isLoading } = useVendors({
    category: aiMatchedCategory || undefined,
    query: query || undefined,
  });

  const setCheckoutDetails = useBookingStore(state => state.setCheckoutDetails);

  // AI-inspired smart query classification
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    setIsSearching(true);
    setAiMatchedCategory(null);

    // Simulate AI parsing delay
    setTimeout(() => {
      const q = query.toLowerCase();
      let matched = null;

      if (q.includes('leak') || q.includes('pipe') || q.includes('sink') || q.includes('tap') || q.includes('water') || q.includes('plumb')) {
        matched = 'Plumbing';
      } else if (q.includes('wire') || q.includes('circuit') || q.includes('fan') || q.includes('switch') || q.includes('board') || q.includes('electr') || q.includes('short')) {
        matched = 'Electrical';
      } else if (q.includes('clean') || q.includes('dust') || q.includes('sweep') || q.includes('wash') || q.includes('mop')) {
        matched = 'Cleaning';
      } else if (q.includes('pest') || q.includes('cockroach') || q.includes('termite') || q.includes('bug')) {
        matched = 'Pest Control';
      }

      setAiMatchedCategory(matched);
      setIsSearching(false);
    }, 1200);
  };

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

  const suggestedQueries = [
    'Kitchen tap is leaking and making sound',
    'Main board has circuit short circuit issues',
    'Deep house cleaning for double BHK flat',
    'Termite control injection for wooden cupboards'
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 pt-8 pb-16">
      
      {/* Search Bar Block */}
      <div className="text-center max-w-2xl mx-auto mb-12 flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight font-display text-slate-900">
          What problem are you facing?
        </h1>
        <p className="text-sm text-slate-500">
          Describe your problem in natural language. Our smart match connects you directly to certified service providers.
        </p>

        <form onSubmit={handleSearchSubmit} className="relative mt-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Describe your service request (e.g. My master toilet pipe has a burst leakage)..."
            className="w-full pl-5 pr-12 py-4 rounded-2xl bg-white border border-slate-200 shadow-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm placeholder:text-slate-400 text-slate-800"
          />
          <button
            type="submit"
            className="absolute right-3 top-3 p-2 bg-primary hover:bg-blue-700 text-white rounded-xl transition-all shadow-md"
          >
            <Search className="h-4.5 w-4.5" />
          </button>
        </form>

        {/* Suggestion tags */}
        <div className="flex flex-wrap gap-2 justify-center mt-3">
          {suggestedQueries.map((q, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(q);
                setAiMatchedCategory(null);
              }}
              className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-600 transition-colors flex items-center gap-1"
            >
              <span>{q}</span>
              <ArrowUpRight className="h-3 w-3 text-slate-400" />
            </button>
          ))}
        </div>
      </div>

      {/* AI Processing Screen */}
      <AnimatePresence mode="wait">
        {isSearching && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="p-8 rounded-2xl border border-primary/20 bg-primary/5 text-primary text-center flex flex-col items-center gap-3 max-w-md mx-auto mb-8"
          >
            <Activity className="h-8 w-8 animate-pulse" />
            <h3 className="font-bold flex items-center gap-1.5 text-sm">
              <Sparkles className="h-4 w-4 animate-spin" /> AI Analyzing Your Request...
            </h3>
            <p className="text-xs text-slate-500">
              Classifying service category and finding available certified professionals matching your query...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Match notification */}
      {aiMatchedCategory && !isSearching && (
        <div className="p-4 rounded-xl border border-emerald-200/50 bg-emerald-50 text-emerald-800 text-sm flex items-center gap-2 mb-8 max-w-lg mx-auto shadow-sm">
          <Sparkles className="h-5 w-5 text-emerald-500 shrink-0" />
          <div>
            AI classified request as: <span className="font-bold">{aiMatchedCategory}</span>. Retrieving nearest certified vendors.
          </div>
        </div>
      )}

      {/* Listing Results */}
      <div className="mt-8">
        <h2 className="text-xl font-bold font-display text-slate-900 mb-6 flex items-center gap-2">
          <span>Search Matches</span>
          {vendors && <span className="text-xs font-normal px-2.5 py-1 rounded-full bg-slate-200 text-slate-600">{vendors.length} professionals found</span>}
        </h2>

        {isLoading ? (
          <div className="text-center py-12 text-slate-500 text-sm flex items-center justify-center gap-2">
            <Activity className="animate-spin text-primary" /> Loading matching professionals...
          </div>
        ) : vendors && vendors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {vendors.map((vendor) => (
              <div
                key={vendor.id}
                className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-all flex flex-col md:flex-row gap-6 relative"
              >
                {/* Profile Pic */}
                <img
                  src={vendor.profileImage}
                  alt={vendor.businessName}
                  className="w-16 h-16 rounded-xl object-cover border border-slate-100 shrink-0"
                />

                {/* Profile Meta */}
                <div className="flex-1 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-lg text-slate-900 leading-tight">{vendor.businessName}</h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">{vendor.firstName} {vendor.lastName} &bull; {vendor.category}</p>
                    </div>
                    {/* Rating badge */}
                    <div className="flex items-center gap-1 text-xs font-semibold text-slate-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500 shrink-0" />
                      <span>{vendor.rating}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {vendor.bio}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 font-medium">
                    <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-primary" /> 1.2 km away</span>
                    <span>{vendor.experienceYears} Years Exp</span>
                  </div>

                  {/* Pricing and Action row */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-2">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Rate</span>
                      <p className="text-lg font-bold text-slate-900">₹{vendor.hourlyRate}<span className="text-xs font-normal text-slate-500">/hr</span></p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => router.push(`/vendors/${vendor.id}`)}
                        className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
                      >
                        View Profile
                      </button>
                      <button
                        onClick={() => handleBookNow(vendor)}
                        className="px-4 py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-all shadow-md flex items-center gap-1 group"
                      >
                        Book
                        <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white max-w-md mx-auto">
            <p className="text-slate-500 text-sm">No professionals matched your description.</p>
            <button
              onClick={() => {
                setQuery('');
                setAiMatchedCategory(null);
              }}
              className="mt-3 text-xs text-primary font-semibold hover:underline"
            >
              Clear filters and view all
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
