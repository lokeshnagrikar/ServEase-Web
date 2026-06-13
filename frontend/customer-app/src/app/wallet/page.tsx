'use client';

import React, { useState } from 'react';
import { useCustomerProfile, useTopUpWallet } from '../../features/customer/useCustomer';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Activity,
  Plus,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  Clock
} from 'lucide-react';

export default function WalletPage() {
  const { data: profile, isLoading } = useCustomerProfile();
  const topUpMutation = useTopUpWallet();

  const [amount, setAmount] = useState('500');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const amt = Number(amount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMsg('Please specify a positive top up amount.');
      return;
    }

    try {
      await topUpMutation.mutateAsync(amt);
      setSuccessMsg(`Successfully loaded ₹${amt.toFixed(2)} to your secure wallet.`);
      setAmount('500');
    } catch (err) {
      setErrorMsg('Failed to process card transaction. Please try again.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-10 pb-16">
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">ServEase Wallet</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Manage secure credits, instant payment options, and transaction ledgers.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Initializing wallet ledgers...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left 1 Col: Balance & Topup forms */}
          <div className="md:col-span-1 flex flex-col gap-6">
            
            {/* Card: Balance Card */}
            <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white shadow-xl flex flex-col justify-between relative overflow-hidden h-48">
              {/* background vector */}
              <div className="absolute right-0 bottom-0 translate-x-1/4 translate-y-1/4 opacity-10 bg-white h-40 w-40 rounded-full shrink-0" />
              
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/10 backdrop-blur-md rounded-xl text-white">
                  <Wallet className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Active Credits</span>
              </div>
              
              <div>
                <span className="text-slate-400 text-xs font-semibold">Available Balance</span>
                <p className="text-3xl font-black mt-1">₹{profile?.walletBalance.toFixed(2)}</p>
              </div>
            </div>

            {/* Card: Add Credits Form */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-900">Load Wallet Balance</h3>
              
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-[10px] text-red-600 font-medium flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-[10px] text-emerald-600 font-medium flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0" /> {successMsg}
                </div>
              )}

              <form onSubmit={handleTopUp} className="flex flex-col gap-4">
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Amount"
                    className="w-full pl-7 pr-3 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex gap-2">
                  {['200', '500', '1000'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmount(amt)}
                      className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-semibold border border-slate-200/20"
                    >
                      + ₹{amt}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={topUpMutation.isPending}
                  className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  {topUpMutation.isPending ? 'Processing Card...' : 'Add Balance'}
                </button>
              </form>

              <div className="border-t border-slate-100 pt-4 flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-medium">
                <CreditCard className="h-4 w-4" /> Secure checkout via cards / netbanking
              </div>
            </div>

          </div>

          {/* Right 2 Cols: Transactions ledger list */}
          <div className="md:col-span-2">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
              <h2 className="text-base font-bold text-slate-900 font-display">Transaction Log Ledger</h2>
              
              <div className="flex flex-col gap-4">
                {profile?.walletTransactions.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-400 font-medium">
                    No transactions recorded on this profile yet.
                  </p>
                ) : (
                  profile?.walletTransactions.map((tx) => {
                    const isCredit = tx.type === 'CREDIT' || tx.type === 'REFUND';
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between p-4 rounded-xl border border-slate-50 bg-slate-50/50 hover:bg-white hover:border-slate-200/50 transition-all"
                      >
                        <div className="flex gap-3">
                          <div className={`p-2 rounded-xl h-fit shrink-0 ${
                            isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-200 text-slate-500'
                          }`}>
                            {isCredit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <span className="block text-xs font-bold text-slate-900">{tx.description}</span>
                            <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1 mt-0.5">
                              <Clock className="h-3 w-3" /> {new Date(tx.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>

                        <span className={`text-xs font-extrabold ${
                          isCredit ? 'text-emerald-600' : 'text-slate-800'
                        }`}>
                          {isCredit ? '+' : '-'} ₹{tx.amount.toFixed(2)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
