'use client';

import React from 'react';
import { useVendorReviews, useVendorProfile } from '../../../features/vendor/useVendor';
import {
  Star,
  MessageSquare,
  Activity,
  ThumbsUp,
  User,
  Heart
} from 'lucide-react';

export default function ReviewsPage() {
  // Queries
  const { data: profile, isLoading: isLoadingProfile } = useVendorProfile();
  const { data: reviews, isLoading: isLoadingReviews } = useVendorReviews();

  const isLoading = isLoadingProfile || isLoadingReviews;

  if (isLoading) {
    return (
      <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
        <Activity className="animate-spin text-primary" /> Loading review statistics...
      </div>
    );
  }

  // Count star distributions
  const starsCount = [0, 0, 0, 0, 0]; // Index 0 = 1 star, Index 4 = 5 stars
  reviews?.forEach(r => {
    const starIdx = Math.max(1, Math.min(5, Math.round(r.rating))) - 1;
    starsCount[starIdx] += 1;
  });

  const totalReviewsCount = reviews?.length || 1;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Customer Reviews & Ratings</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Browse customer feedback details and platform rating matrices.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Column: Star Rating Distribution Widgets (1 column) */}
        <div className="md:col-span-1 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6 h-fit">
          
          <div className="text-center border-b border-slate-100 pb-6">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Average Score</h3>
            <div className="text-5xl font-black text-slate-950 font-display mt-2 flex items-baseline justify-center gap-1">
              <span>{profile?.rating.toFixed(1)}</span>
              <span className="text-xs font-normal text-slate-400">/5.0</span>
            </div>
            <div className="flex gap-1 justify-center text-amber-500 mt-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4.5 w-4.5 ${
                    i < Math.round(profile?.rating || 0) ? 'fill-current' : 'text-slate-200 fill-transparent'
                  }`}
                />
              ))}
            </div>
            <p className="text-[10px] text-slate-400 font-semibold mt-2">{profile?.totalReviews} total customer feedback comments</p>
          </div>

          {/* Distribution list */}
          <div className="flex flex-col gap-3">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = starsCount[star - 1];
              const pct = (count / totalReviewsCount) * 100;
              return (
                <div key={star} className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                  <span className="w-3 shrink-0">{star}</span>
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
                  
                  {/* Progress bar container */}
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  
                  <span className="w-4 text-right shrink-0">{count}</span>
                </div>
              );
            })}
          </div>

        </div>

        {/* Right Column: Reviews log details list (2 columns) */}
        <div className="md:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
          <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" /> Feedback Statements
          </h2>

          <div className="flex flex-col gap-6">
            {reviews?.length === 0 ? (
              <p className="text-center py-10 text-xs text-slate-400 font-medium">No reviews logged yet.</p>
            ) : (
              reviews?.map((rev) => (
                <div key={rev.id} className="border-b border-slate-100 last:border-0 pb-6 last:pb-0">
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-primary">
                        {rev.customerName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{rev.customerName}</h4>
                        <span className="text-[9px] text-slate-400 font-semibold">{rev.createdAt}</span>
                      </div>
                    </div>

                    <div className="flex gap-0.5 text-amber-500 items-center text-xs font-bold">
                      <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                      <span>{rev.rating}</span>
                    </div>
                  </div>

                  <p className="text-slate-600 text-xs italic leading-relaxed pl-10">
                    "{rev.comment}"
                  </p>

                  <div className="flex items-center gap-4 mt-3 pl-10 text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                    <button className="flex items-center gap-1 hover:text-slate-600 transition-colors">
                      <ThumbsUp className="h-3 w-3" /> Helpful (3)
                    </button>
                    <button className="flex items-center gap-1 hover:text-slate-600 transition-colors">
                      <Heart className="h-3 w-3" /> Love (1)
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
