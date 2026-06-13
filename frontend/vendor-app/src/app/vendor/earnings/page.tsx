'use client';

import React, { useState } from 'react';
import { useVendorEarnings, useWithdrawFunds } from '../../../features/vendor/useVendor';
import {
  Wallet,
  ArrowUpRight,
  Activity,
  CheckCircle,
  AlertCircle,
  CircleDollarSign,
  TrendingUp,
  Clock,
  ArrowDownLeft,
  Percent
} from 'lucide-react';

export default function EarningsPage() {
  // Queries & Mutations
  const { data: earnings, isLoading } = useVendorEarnings();
  const withdrawFundsMutation = useWithdrawFunds();

  // Local withdraw form states
  const [withdrawAmount, setWithdrawAmount] = useState('1000');
  const [msg, setMsg] = useState({ text: '', type: '' });

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    
    const amt = Number(withdrawAmount);
    const balance = earnings?.netEarnings || 0;
    
    if (isNaN(amt) || amt <= 0) {
      setMsg({ text: 'Please specify a positive withdrawal amount.', type: 'error' });
      return;
    }
    
    if (amt > balance) {
      setMsg({ text: `Withdrawal request exceeds your available balance of ₹${balance.toFixed(2)}.`, type: 'error' });
      return;
    }

    try {
      await withdrawFundsMutation.mutateAsync(amt);
      setMsg({ text: `Payout request for ₹${amt.toFixed(2)} is initiated. Funds will settle within 24 hours.`, type: 'success' });
      setWithdrawAmount('1000');
    } catch (err) {
      setMsg({ text: 'Failed to initialize bank withdrawal. Please try again.', type: 'error' });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SETTLED':
        return 'bg-emerald-50 border-emerald-200 text-emerald-600';
      case 'FAILED':
        return 'bg-rose-50 border-rose-200 text-rose-600';
      default:
        return 'bg-amber-50 border-amber-200 text-amber-600';
    }
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Earnings & Payout Ledger</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Track platform settlements, commission deductions, and execute bank payouts.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Initializing financial consoles...
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          
          {/* Metrics Overview Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            {/* Card: Wallet Balance */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl relative overflow-hidden flex flex-col justify-between h-44">
              <div className="flex justify-between items-start">
                <div className="p-2 bg-white/10 rounded-xl text-white">
                  <Wallet className="h-5 w-5" />
                </div>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Available Cashout</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-semibold block">Net Earnings Balance</span>
                <span className="text-2xl font-black mt-1 block">₹{earnings?.netEarnings.toFixed(2)}</span>
              </div>
            </div>

            {/* Card: Platform Fee Deductions */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4 h-44">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl shrink-0">
                <Percent className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Commission Shared (15%)</span>
                <h4 className="text-xl font-black text-slate-900 mt-1">₹{earnings?.platformFeeComm.toFixed(2)}</h4>
                <p className="text-[10px] text-slate-400 font-semibold mt-1 leading-normal">
                  Deducted automatically per completed job transaction.
                </p>
              </div>
            </div>

            {/* Card: Pending Settlements */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center gap-4 h-44">
              <div className="p-3 bg-amber-50 text-warning rounded-xl shrink-0">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Escrow Escrow (Pending)</span>
                <h4 className="text-xl font-black text-slate-900 mt-1">₹{earnings?.pendingSettlements.toFixed(2)}</h4>
                <p className="text-[10px] text-slate-400 font-semibold mt-1 leading-normal">
                  Held securely in platform escrow awaiting client verification.
                </p>
              </div>
            </div>

          </div>

          {/* Grid Layout: Visual Chart & Withdrawal forms */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Chart: Earnings Timeline SVG (2 columns) */}
            <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1"><TrendingUp className="h-4 w-4 text-emerald-600" /> Revenue Growth Index</h2>
                <span className="text-[10px] text-slate-400 font-semibold">Past 7 Days</span>
              </div>

              {/* Custom SVG Line Graph showing premium visualization */}
              <div className="w-full h-52 relative overflow-hidden bg-slate-950/50 rounded-2xl p-4 flex flex-col justify-between border border-slate-800">
                <svg viewBox="0 0 400 120" className="w-full h-full">
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563EB" stopOpacity="0.3"/>
                      <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0"/>
                    </linearGradient>
                  </defs>
                  
                  {/* Grid Lines */}
                  <line x1="0" y1="20" x2="400" y2="20" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3" />
                  <line x1="0" y1="60" x2="400" y2="60" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3" />
                  <line x1="0" y1="100" x2="400" y2="100" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3" />

                  {/* Gradient Area Fill */}
                  <path
                    d="M 10 100 L 70 80 L 130 90 L 190 50 L 250 60 L 310 30 L 390 10 L 390 110 L 10 110 Z"
                    fill="url(#areaGrad)"
                  />

                  {/* Line Path */}
                  <path
                    d="M 10 100 Q 70 80, 130 90 T 190 50 T 250 60 T 310 30 T 390 10"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {/* Nodes */}
                  <circle cx="390" cy="10" r="4" fill="#2563eb" />
                  <circle cx="390" cy="10" r="8" stroke="#3b82f6" strokeWidth="1.5" fill="none" className="animate-ping" />
                </svg>

                <div className="flex justify-between text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-2">
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                  <span>Sun</span>
                </div>
              </div>
            </div>

            {/* Payout Withdrawal Box (1 column) */}
            <div className="lg:col-span-1 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-900">Withdrawal Console</h3>

              {msg.text && (
                <div className={`p-3 rounded-xl text-[10px] font-semibold flex items-center gap-1.5 border ${
                  msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
                }`}>
                  {msg.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  <span className="leading-tight">{msg.text}</span>
                </div>
              )}

              <form onSubmit={handleWithdraw} className="flex flex-col gap-4">
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="Amount"
                    className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex gap-2">
                  {['500', '1000', '2500'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setWithdrawAmount(amt)}
                      className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-semibold"
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={withdrawFundsMutation.isPending}
                  className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-1.5"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  {withdrawFundsMutation.isPending ? 'Requesting...' : 'Request Cashout'}
                </button>
              </form>
            </div>

          </div>

          {/* Payout History Ledger List */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
            <h2 className="text-base font-bold text-slate-900 font-display">Cashout Payout Transactions</h2>

            <div className="flex flex-col gap-3">
              {earnings?.payouts.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400">No cashouts requested on this profile yet.</p>
              ) : (
                earnings?.payouts.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex items-center justify-between p-4 rounded-xl border border-slate-50 bg-slate-50/50 hover:bg-white hover:border-slate-200/50 transition-all text-xs text-slate-600"
                  >
                    <div className="flex gap-3">
                      <div className={`p-2 rounded-xl h-fit shrink-0 ${
                        pay.status === 'SETTLED' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-warning'
                      }`}>
                        <ArrowDownLeft className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="block font-bold text-slate-900">Settle Transfer to Verified Bank</span>
                        <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">Ref: {pay.referenceNumber} &bull; Date: {new Date(pay.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="font-extrabold text-slate-900">₹{pay.amount.toFixed(2)}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[8px] font-bold border ${getStatusColor(pay.status)}`}>
                        {pay.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
