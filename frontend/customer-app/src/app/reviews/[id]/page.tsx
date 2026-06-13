'use client';

import React, { useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '../../../features/booking/bookingStore';
import { useSubmitReview } from '../../../features/review/useReviews';
import { useUpdateBookingStatus } from '../../../features/booking/useBookings';
import {
  Star,
  ArrowLeft,
  CheckCircle,
  AlertCircle,
  MessageSquare
} from 'lucide-react';

export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: bookingId } = use(params);
  const router = useRouter();

  // Stores
  const { bookings } = useBookingStore();
  const booking = bookings.find(b => b.id === bookingId);
  const submitReviewMutation = useSubmitReview();
  const updateStatusMutation = useUpdateBookingStatus();

  // Review states
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!booking) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Order Not Found</h2>
        <p className="text-sm text-slate-500 mb-6">The booking order you are trying to review could not be loaded.</p>
        <button
          onClick={() => router.push('/bookings')}
          className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
        >
          View Bookings
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setErrorMsg('Please write a short review comment.');
      return;
    }
    setErrorMsg('');

    try {
      // 1. Submit review
      await submitReviewMutation.mutateAsync({
        bookingId,
        vendorId: booking.vendorId,
        rating,
        comment
      });

      // 2. Transition booking status to CONFIRMED (which locks review from being submitted again)
      await updateStatusMutation.mutateAsync({
        bookingId,
        status: 'CONFIRMED'
      });

      setIsSubmitted(true);
    } catch (err) {
      setErrorMsg('Failed to submit review. Please try again.');
    }
  };

  if (isSubmitted) {
    return (
      <div className="max-w-md mx-auto mt-20 p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xl text-center flex flex-col items-center gap-6">
        <div className="p-3.5 bg-emerald-50 rounded-full text-emerald-600">
          <CheckCircle className="h-12 w-12" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-display">Feedback Submitted!</h2>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed font-medium">
            Thank you for rating your service experience. Your review helps maintain the highest standards of professionalism in our hyperlocal network.
          </p>
        </div>
        <button
          onClick={() => router.push('/bookings')}
          className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md"
        >
          Return to Booking Ledger
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 pt-8 pb-16">
      
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Tracker
      </button>

      <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
        
        <div className="text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Job Completion Feedback</span>
          <h1 className="text-2xl font-black text-slate-900 font-display mt-0.5">Rate Your Professional</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">How was your service experience with {booking.vendorName}?</p>
        </div>

        {/* Selected Vendor Mini Card */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-4">
          <img
            src={booking.vendorImage}
            alt={booking.vendorName}
            className="h-12 w-12 rounded-xl object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <h4 className="font-bold text-xs text-slate-900">{booking.vendorName}</h4>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium">{booking.subcategory}</p>
            <span className="text-[9px] text-slate-400 block mt-1 font-semibold">Service completed on {booking.scheduledDate}</span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          
          {/* Star selector */}
          <div className="flex flex-col items-center gap-2">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Stars Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const fillVal = hoverRating !== null ? hoverRating : rating;
                const isLit = star <= fillVal;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 text-amber-400 hover:scale-110 transition-transform"
                  >
                    <Star className={`h-8 w-8 ${isLit ? 'fill-amber-400' : 'text-slate-200 fill-transparent'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback comment */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" /> Service Review Comments
            </label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe what was great or how they can improve. E.g. Prompt arrival, cleaned the workspace after fixing the pipe."
              className="w-full p-4 border border-slate-200 rounded-2xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 leading-relaxed"
            />
          </div>

          <button
            type="submit"
            disabled={submitReviewMutation.isPending}
            className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex justify-center items-center gap-1.5"
          >
            {submitReviewMutation.isPending ? 'Submitting...' : 'Submit Rating & Review'}
          </button>

        </form>

      </div>
    </div>
  );
}
