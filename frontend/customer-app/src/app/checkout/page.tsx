'use client';

import React, { useState, useEffect, use, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useBookingStore } from '../../features/booking/bookingStore';
import { useCustomerStore } from '../../features/customer/customerStore';
import { useCreateBooking } from '../../features/booking/useBookings';
import { useCustomerProfile, useTopUpWallet } from '../../features/customer/useCustomer';
import {
  Wallet,
  CreditCard,
  Percent,
  CheckCircle,
  AlertCircle,
  Activity,
  ArrowLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

function CheckoutPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Retrieve parameters from query string
  const date = searchParams.get('date') || '';
  const time = searchParams.get('time') || '';
  const notes = searchParams.get('notes') ? decodeURIComponent(searchParams.get('notes')!) : '';
  const addressId = searchParams.get('addressId') || '';

  // Get active stores
  const {
    checkoutVendorId,
    checkoutVendorName,
    checkoutVendorImage,
    checkoutSubcategory,
    checkoutBasePrice,
    appliedCoupon,
    applyCoupon
  } = useBookingStore();

  const { addresses } = useCustomerStore();
  const { data: profile, isLoading: isLoadingProfile } = useCustomerProfile();
  
  const createBookingMutation = useCreateBooking();
  const topUpMutation = useTopUpWallet();

  // Component local state
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'WALLET' | 'CARD_UPI'>('WALLET');
  
  // Payment Processing Mock
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');

  // Top Up Dialog
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('500');

  // Find selected address
  const activeAddress = addresses.find(a => a.id === addressId);

  // Billing calculations
  const basePrice = checkoutBasePrice || 0;
  const platformFee = Math.round(basePrice * 0.15 * 100) / 100; // 15% Platform fee
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const totalAmount = Math.max(0, basePrice + platformFee - discount);

  // Fallback Check
  if (!checkoutVendorId) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Checkout Expired</h2>
        <p className="text-sm text-slate-500 mb-6">No active checkout details found. Please configure your service selection again.</p>
        <button
          onClick={() => router.push('/')}
          className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
        >
          Return to Home
        </button>
      </div>
    );
  }

  // Handle Coupon Code Submission
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    const code = couponCode.trim().toUpperCase();

    if (code === 'WELCOME100') {
      applyCoupon('WELCOME100', 100);
      setCouponSuccess('Coupon applied! ₹100 discount added.');
    } else if (code === 'SERVE10') {
      const disc = Math.round(basePrice * 0.10);
      applyCoupon('SERVE10', disc);
      setCouponSuccess(`Coupon applied! ₹${disc} discount added.`);
    } else {
      setCouponError('Invalid coupon code. Try WELCOME100 or SERVE10.');
    }
  };

  // Handle Wallet Quick Top Up
  const handleQuickTopUp = async () => {
    const amt = Number(topUpAmount);
    if (isNaN(amt) || amt <= 0) return;
    try {
      await topUpMutation.mutateAsync(amt);
      setShowTopUp(false);
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Complete Booking Payment flow
  const handlePayAndBook = async () => {
    setIsProcessing(true);

    if (paymentMethod === 'WALLET') {
      const walletBalance = profile?.walletBalance || 0;
      if (walletBalance < totalAmount) {
        setIsProcessing(false);
        setShowTopUp(true);
        return;
      }
      
      setProcessingStep('Deducting funds from secure ServEase wallet...');
      await new Promise(r => setTimeout(r, 1200));
    } else {
      // Razorpay Mock Gateway
      setProcessingStep('Initializing secure transaction gateway...');
      await new Promise(r => setTimeout(r, 1000));
      setProcessingStep('Waiting for bank 3D-secure authorization...');
      await new Promise(r => setTimeout(r, 1500));
      setProcessingStep('Finalizing payment settlement...');
      await new Promise(r => setTimeout(r, 800));
    }

    setProcessingStep('Generating hyperlocal job order booking...');
    
    try {
      const booking = await createBookingMutation.mutateAsync({
        vendorId: checkoutVendorId,
        vendorName: checkoutVendorName!,
        vendorImage: checkoutVendorImage!,
        category: 'Services',
        subcategory: checkoutSubcategory!,
        scheduledDate: date,
        scheduledTime: time,
        totalAmount,
        platformFee,
        notes
      });
      
      setIsProcessing(false);
      // Redirect to Tracking Page
      router.push(`/tracking/${booking.id}`);
    } catch (err) {
      setIsProcessing(false);
      setCouponError('Payment succeeded but booking creation failed. Please contact support.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-8 pb-16">
      
      {/* Back button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Schedule
      </button>

      {/* Progress Tracker */}
      <div className="flex items-center justify-between max-w-lg mx-auto mb-10 text-xs font-bold text-slate-400">
        <div className="flex flex-col items-center gap-1.5 text-emerald-600">
          <span className="h-7 w-7 rounded-full bg-emerald-50 border-2 border-emerald-500 flex items-center justify-center text-emerald-600">✓</span>
          <span>Schedule</span>
        </div>
        <div className="flex-1 h-[2px] bg-emerald-500 mx-4 mb-5" />
        <div className="flex flex-col items-center gap-1.5 text-primary">
          <span className="h-7 w-7 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">2</span>
          <span>Checkout</span>
        </div>
        <div className="flex-1 h-[2px] bg-slate-200 mx-4 mb-5" />
        <div className="flex flex-col items-center gap-1.5">
          <span className="h-7 w-7 rounded-full bg-slate-100 border-2 border-slate-200 flex items-center justify-center">3</span>
          <span>Tracking</span>
        </div>
      </div>

      {isProcessing ? (
        <div className="max-w-md mx-auto p-12 rounded-3xl bg-white border border-slate-200 shadow-xl text-center flex flex-col items-center gap-6 mt-10">
          <Activity className="h-10 w-10 text-primary animate-spin" />
          <h3 className="text-lg font-bold text-slate-900 font-display">Processing Secure Payment</h3>
          <p className="text-xs text-slate-500 leading-relaxed font-medium">
            {processingStep}
          </p>
          <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-primary animate-pulse w-3/4 rounded-full" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Billing and summary cards (Left 2 columns) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            
            {/* Card: Payment Options */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 font-display mb-4">Choose Payment Method</h2>
              
              <div className="flex flex-col gap-3">
                {/* Option 1: Wallet Balance */}
                <button
                  onClick={() => setPaymentMethod('WALLET')}
                  type="button"
                  className={`p-4 rounded-2xl border text-left flex items-start gap-4 transition-all ${
                    paymentMethod === 'WALLET'
                      ? 'border-primary bg-primary/[0.02] shadow-sm'
                      : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl h-fit shrink-0 ${paymentMethod === 'WALLET' ? 'bg-primary/10 text-primary' : 'bg-slate-200/50 text-slate-500'}`}>
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-900">ServEase Secure Wallet</span>
                      {isLoadingProfile ? (
                        <span className="h-4 w-12 bg-slate-200 animate-pulse rounded" />
                      ) : (
                        <span className="text-xs font-bold text-slate-900">₹{profile?.walletBalance.toFixed(2)}</span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                      Instant single-click payments with automated refunds in case of vendor cancellation.
                    </p>
                    
                    {!isLoadingProfile && profile && profile.walletBalance < totalAmount && (
                      <div className="mt-3 flex items-center justify-between bg-amber-50 border border-amber-100 p-2.5 rounded-xl">
                        <span className="text-[10px] text-amber-700 font-semibold flex items-center gap-1">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> Insufficient balance (Short by ₹{(totalAmount - profile.walletBalance).toFixed(2)})
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); setShowTopUp(true); }}
                          type="button"
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[9px] font-bold"
                        >
                          Quick Top-Up
                        </button>
                      </div>
                    )}
                  </div>
                </button>

                {/* Option 2: Razorpay Gateway simulation */}
                <button
                  onClick={() => setPaymentMethod('CARD_UPI')}
                  type="button"
                  className={`p-4 rounded-2xl border text-left flex items-start gap-4 transition-all ${
                    paymentMethod === 'CARD_UPI'
                      ? 'border-primary bg-primary/[0.02] shadow-sm'
                      : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl h-fit shrink-0 ${paymentMethod === 'CARD_UPI' ? 'bg-primary/10 text-primary' : 'bg-slate-200/50 text-slate-500'}`}>
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <span className="block text-xs font-bold text-slate-900">Cards, Netbanking & UPI</span>
                    <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                      Pay securely via UPI (GPay, PhonePe), Credit/Debit Cards, or Netbanking powered by Razorpay.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Quick Top-Up Drawer panel */}
            {showTopUp && (
              <div className="p-6 rounded-2xl bg-white border border-blue-100 shadow-md flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-bold text-slate-800">Add Funds to Wallet</h3>
                  <button
                    onClick={() => setShowTopUp(false)}
                    className="text-[10px] font-semibold text-slate-400 hover:text-slate-600"
                  >
                    Close
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                    <input
                      type="number"
                      value={topUpAmount}
                      onChange={(e) => setTopUpAmount(e.target.value)}
                      placeholder="Amount"
                      className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-primary"
                    />
                  </div>
                  <button
                    onClick={handleQuickTopUp}
                    disabled={topUpMutation.isPending}
                    type="button"
                    className="px-4 py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shrink-0"
                  >
                    {topUpMutation.isPending ? 'Adding...' : 'Add Funds'}
                  </button>
                </div>
                <div className="flex gap-2">
                  {['200', '500', '1000'].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setTopUpAmount(amt)}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-semibold"
                    >
                      + ₹{amt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Card: Coupons & Promo Codes */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2 mb-2">
                <Percent className="h-5 w-5 text-primary" /> Apply Promo Code
              </h2>
              <p className="text-xs text-slate-500 mb-4">Unlock premium savings using standard promo offers.</p>

              <form onSubmit={handleApplyCoupon} className="flex gap-3">
                <input
                  type="text"
                  placeholder="e.g. WELCOME100, SERVE10"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 uppercase focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition-all shrink-0"
                >
                  Apply
                </button>
              </form>

              {couponError && (
                <p className="text-[10px] text-red-500 font-semibold mt-2 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" /> {couponError}
                </p>
              )}
              {couponSuccess && (
                <p className="text-[10px] text-emerald-600 font-semibold mt-2 flex items-center gap-1">
                  <CheckCircle className="h-3.5 w-3.5" /> {couponSuccess}
                </p>
              )}
            </div>

          </div>

          {/* Checkout billing details panel (Right 1 column) */}
          <div className="lg:col-span-1">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6 sticky top-24">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Order Invoice</h3>
              
              <div className="flex gap-3 pb-4 border-b border-slate-100">
                <img
                  src={checkoutVendorImage || ''}
                  alt={checkoutVendorName || ''}
                  className="h-10 w-10 rounded-lg object-cover border border-slate-100 shrink-0"
                />
                <div className="min-w-0">
                  <h4 className="font-bold text-xs text-slate-900 truncate">{checkoutVendorName}</h4>
                  <p className="text-[9px] text-slate-400 mt-0.5 font-medium">{checkoutSubcategory}</p>
                </div>
              </div>

              {/* Schedule preview */}
              <div className="text-xs text-slate-600 flex flex-col gap-1">
                <span className="font-bold text-slate-700 block mb-1">Appointment Schedule</span>
                <p className="flex justify-between">
                  <span>Date:</span>
                  <span className="font-semibold text-slate-900">{date}</span>
                </p>
                <p className="flex justify-between">
                  <span>Time Slot:</span>
                  <span className="font-semibold text-slate-900">{time}</span>
                </p>
                {activeAddress && (
                  <p className="mt-2 text-[10px] text-slate-500 leading-normal border-t border-slate-50 pt-2">
                    <span className="font-bold text-slate-600">Location: </span>
                    {activeAddress.addressLine1}, {activeAddress.city} ({activeAddress.label})
                  </p>
                )}
              </div>

              {/* Breakdown */}
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-3 text-xs text-slate-600 font-medium">
                <div className="flex justify-between">
                  <span>Base Booking Rate</span>
                  <span className="text-slate-900 font-bold">₹{basePrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Platform Fee (15%)</span>
                  <span className="text-slate-900">₹{platformFee.toFixed(2)}</span>
                </div>
                
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-600">
                    <span className="flex items-center gap-1">Promo ({appliedCoupon.code})</span>
                    <span>- ₹{appliedCoupon.discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline">
                  <span className="font-bold text-slate-800">Total Invoice</span>
                  <span className="text-xl font-black text-slate-900">₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 mt-2">
                <button
                  onClick={handlePayAndBook}
                  className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-1 group"
                >
                  Pay & Confirm Booking
                  <ChevronRight className="h-4.5 w-4.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
                <span className="text-[10px] text-slate-400 font-medium text-center flex items-center justify-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Secure 256-bit SSL encrypted checkout
                </span>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50/50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md p-6 bg-white border border-slate-100 rounded-2xl shadow-sm text-center animate-pulse">
          <p className="text-slate-600 text-sm font-semibold">Loading checkout details...</p>
        </div>
      </div>
    }>
      <CheckoutPageContent />
    </Suspense>
  );
}
