'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockPayout, MockBooking } from '../../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  Coins,
  Search,
  CheckCircle,
  XCircle,
  CreditCard,
  Calendar,
  User,
  ArrowRight,
  ShieldCheck,
  Check,
  IndianRupee
} from 'lucide-react';

export default function PaymentsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'PAYMENTS' | 'ESCROW'>('PAYMENTS');

  // Queries
  const { data: bookingsResponse, isLoading: loadingBookings } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => apiClient.get<{ data: MockBooking[] }>('/admin/bookings'),
  });

  const { data: payoutsResponse, isLoading: loadingPayouts } = useQuery({
    queryKey: ['admin-payouts'],
    queryFn: () => apiClient.get<{ data: MockPayout[] }>('/admin/payouts'),
  });

  // Mutations
  const settlePayoutMutation = useMutation({
    mutationFn: (id: string) => apiClient.post<{ data: MockPayout }>(`/admin/payouts/${id}/settle`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payouts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
  });

  if (loadingBookings || loadingPayouts) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-secondary" />
      </div>
    );
  }

  const bookings = bookingsResponse?.data || [];
  const payouts = payoutsResponse?.data || [];

  // Statistics
  const totalEscrowBalance = payouts
    .filter(p => p.status === 'PENDING')
    .reduce((sum, p) => sum + p.netAmount, 0);

  const totalFeesCollected = payouts
    .filter(p => p.status === 'SETTLED')
    .reduce((sum, p) => sum + p.platformFee, 0);

  const totalSettledCount = payouts.filter(p => p.status === 'SETTLED').length;
  const pendingSettlementCount = payouts.filter(p => p.status === 'PENDING').length;

  // Settle action trigger
  const handleSettlePayout = (payoutId: string) => {
    settlePayoutMutation.mutate(payoutId);
  };

  const getPayoutStatusBadge = (status: string) => {
    switch (status) {
      case 'SETTLED':
        return <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Settle Successful</span>;
      case 'PENDING':
        return <span className="bg-blue-50 text-blue-600 border border-blue-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Held in Escrow</span>;
      case 'PROCESSING':
        return <span className="bg-yellow-50 text-yellow-600 border border-yellow-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Processing</span>;
      default:
        return <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Failed / Canceled</span>;
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Page Header */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          Payments &amp; Escrows
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Verify digital invoices, calculate commission splits, and execute direct vendor bank transfers.
        </p>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Held Escrow Funds</span>
            <span className="text-2xl font-extrabold text-slate-800 flex items-center">
              <IndianRupee className="h-5 w-5 mr-0.5 text-slate-500" />
              {totalEscrowBalance.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Settled Platform Fees</span>
            <span className="text-2xl font-extrabold text-slate-800 flex items-center">
              <IndianRupee className="h-5 w-5 mr-0.5 text-slate-500" />
              {totalFeesCollected.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <Coins className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Payouts Count</span>
            <span className="text-2xl font-extrabold text-slate-800">
              {pendingSettlementCount}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-yellow-50 border border-yellow-100 flex items-center justify-center text-yellow-600">
            <CreditCard className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Settle Operations Count</span>
            <span className="text-2xl font-extrabold text-slate-800">
              {totalSettledCount}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600">
            <CheckCircle className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Tabs Control */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('PAYMENTS')}
          className={`px-6 py-3 text-xs font-extrabold uppercase border-b-2 transition-all outline-none ${
            activeTab === 'PAYMENTS'
              ? 'border-secondary text-secondary font-black'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Inward Payments Ledger
        </button>
        <button
          onClick={() => setActiveTab('ESCROW')}
          className={`px-6 py-3 text-xs font-extrabold uppercase border-b-2 transition-all outline-none ${
            activeTab === 'ESCROW'
              ? 'border-secondary text-secondary font-black'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Outward Escrow Payouts
        </button>
      </div>

      {/* Active Tab View */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
        {activeTab === 'PAYMENTS' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                  <th className="px-6 py-4">Booking Number</th>
                  <th className="px-6 py-4">Customer Details</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Payment Reference</th>
                  <th className="px-6 py-4">Total Amount</th>
                  <th className="px-6 py-4">Gateway Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-bold text-slate-800">{b.bookingNumber}</td>
                    <td className="px-6 py-4 font-bold text-slate-700">{b.customerName}</td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-700">{b.category}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        {b.subcategory}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono font-medium text-slate-500">
                      order_rzp_{b.id.substring(0, 10)}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">₹{b.totalAmount}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                        b.status === 'COMPLETED' || b.status === 'CONFIRMED' || b.status === 'ACCEPTED'
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                          : b.status === 'REFUNDED'
                          ? 'bg-amber-50 text-amber-600 border border-amber-100'
                          : 'bg-slate-50 text-slate-500 border border-slate-100'
                      }`}>
                        {b.status === 'REFUNDED' ? 'REFUNDED' : 'SUCCESS'}
                      </span>
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center font-medium text-slate-400">
                      No invoices recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                  <th className="px-6 py-4">Booking ID</th>
                  <th className="px-6 py-4">Vendor Partner</th>
                  <th className="px-6 py-4">Gross Amount</th>
                  <th className="px-6 py-4">Platform Share (15%)</th>
                  <th className="px-6 py-4">Vendor Earnings (85%)</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {payouts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-bold text-slate-800">{p.bookingNumber}</td>
                    <td className="px-6 py-4 font-bold text-slate-700">{p.vendorName}</td>
                    <td className="px-6 py-4 font-semibold text-slate-600">₹{p.grossAmount}</td>
                    <td className="px-6 py-4 font-bold text-emerald-600">₹{p.platformFee}</td>
                    <td className="px-6 py-4 font-bold text-slate-800">₹{p.netAmount}</td>
                    <td className="px-6 py-4">{getPayoutStatusBadge(p.status)}</td>
                    <td className="px-6 py-4 text-right">
                      {p.status === 'PENDING' && (
                        <button
                          onClick={() => handleSettlePayout(p.id)}
                          className="px-3 py-1.5 bg-secondary text-white text-[10px] font-extrabold uppercase rounded-lg hover:bg-secondary/90 shadow shadow-secondary/15 transition-all"
                        >
                          Release Escrow
                        </button>
                      )}
                      {p.status === 'SETTLED' && (
                        <div className="text-[10px] text-slate-400 font-bold font-mono">
                          Ref: {p.payoutRef?.substring(0, 15)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {payouts.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center font-medium text-slate-400">
                      No payouts logged in ledger.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
