'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockDispute } from '../../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  AlertOctagon,
  Search,
  CheckCircle,
  XCircle,
  HelpCircle,
  ArrowRight,
  User,
  ShieldCheck,
  CreditCard,
  Ban,
  Clock,
  IndianRupee
} from 'lucide-react';

export default function DisputesPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedDispute, setSelectedDispute] = useState<MockDispute | null>(null);

  // Queries
  const { data: disputesResponse, isLoading } = useQuery({
    queryKey: ['admin-disputes'],
    queryFn: () => apiClient.get<{ data: MockDispute[] }>('/admin/disputes'),
  });

  // Mutations
  const resolveDisputeMutation = useMutation({
    mutationFn: ({ id, type }: { id: string; type: 'REFUND' | 'RELEASE_PAYOUT' | 'DISMISS' }) =>
      apiClient.post<{ data: MockDispute }>(`/admin/disputes/${id}/resolve`, { resolutionType: type }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
      queryClient.invalidateQueries({ queryKey: ['admin-payouts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      if (selectedDispute && selectedDispute.id === response.data.id) {
        setSelectedDispute(response.data);
      }
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-secondary" />
      </div>
    );
  }

  const disputes = disputesResponse?.data || [];

  // Filter Logic
  const filteredDisputes = disputes.filter((dispute) => {
    const matchesSearch =
      `${dispute.bookingNumber} ${dispute.customerName} ${dispute.vendorName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || dispute.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleResolve = (disputeId: string, type: 'REFUND' | 'RELEASE_PAYOUT' | 'DISMISS') => {
    resolveDisputeMutation.mutate({ id: disputeId, type });
  };

  const getDisputeStatusBadge = (status: string) => {
    switch (status) {
      case 'RESOLVED':
        return <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Resolved</span>;
      case 'OPEN':
        return <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Open Dispute</span>;
      case 'REVIEWING':
        return <span className="bg-yellow-50 text-yellow-600 border border-yellow-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">Under Review</span>;
      default:
        return <span className="bg-slate-100 text-slate-500 border border-slate-200 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">{status}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Title block */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          Disputes Resolution Board
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Moderate client complaints, examine service faults, and execute refunds or payouts.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm justify-between">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-2 w-full max-w-sm">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search booking ID, customer, or vendor..."
            className="bg-transparent border-0 outline-none w-full text-xs font-medium text-slate-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Status</span>
            <select
              className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Disputes</option>
              <option value="OPEN">Open</option>
              <option value="REVIEWING">Reviewing</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Disputes Directory */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                  <th className="px-6 py-4">Booking ID</th>
                  <th className="px-6 py-4">Complainant</th>
                  <th className="px-6 py-4">Accused Vendor</th>
                  <th className="px-6 py-4">Dispute Reason</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {filteredDisputes.map((dispute) => (
                  <tr
                    key={dispute.id}
                    className={`hover:bg-slate-50/50 cursor-pointer ${
                      selectedDispute?.id === dispute.id ? 'bg-secondary/5' : ''
                    }`}
                    onClick={() => setSelectedDispute(dispute)}
                  >
                    <td className="px-6 py-4 font-bold text-slate-800">{dispute.bookingNumber}</td>
                    <td className="px-6 py-4 font-bold text-slate-700">{dispute.customerName}</td>
                    <td className="px-6 py-4 font-bold text-slate-700">{dispute.vendorName}</td>
                    <td className="px-6 py-4 max-w-[200px] truncate font-medium text-slate-500">
                      {dispute.reason}
                    </td>
                    <td className="px-6 py-4">{getDisputeStatusBadge(dispute.status)}</td>
                  </tr>
                ))}
                {filteredDisputes.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center font-medium text-slate-400">
                      No disputes logged.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Panel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-6">
          {selectedDispute ? (
            <div className="flex flex-col gap-6">
              {/* Header */}
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">
                  Dispute Case Study
                </span>
                <h3 className="font-extrabold text-slate-800 text-sm mt-0.5">
                  Booking Reference #{selectedDispute.bookingNumber}
                </h3>
                <span className="text-[10px] font-semibold text-slate-400 block mt-1">
                  Filed: {new Date(selectedDispute.createdAt).toLocaleString()}
                </span>
              </div>

              {/* Case Details */}
              <div className="flex flex-col gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Complainant User</span>
                  <span className="text-xs font-bold text-slate-800 block mt-0.5">{selectedDispute.customerName}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Accused Service Vendor</span>
                  <span className="text-xs font-bold text-slate-800 block mt-0.5">{selectedDispute.vendorName}</span>
                </div>
              </div>

              {/* Explanation statement */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Complaint Reason</span>
                <p className="text-xs text-slate-600 bg-rose-50/50 border border-rose-100/50 p-3 rounded-xl mt-1 leading-normal font-medium">
                  {selectedDispute.reason}
                </p>
              </div>

              {/* Resolution options */}
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Resolution Actions</span>
                
                {selectedDispute.status === 'OPEN' ? (
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleResolve(selectedDispute.id, 'REFUND')}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-rose-600 text-white text-xs font-extrabold uppercase rounded-xl hover:bg-rose-700 shadow shadow-rose-200 transition-all"
                    >
                      <CreditCard className="h-4 w-4" /> Full Refund to Customer
                    </button>
                    <button
                      onClick={() => handleResolve(selectedDispute.id, 'RELEASE_PAYOUT')}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 text-white text-xs font-extrabold uppercase rounded-xl hover:bg-emerald-700 shadow shadow-emerald-200 transition-all"
                    >
                      <ShieldCheck className="h-4 w-4" /> Release Payout to Vendor
                    </button>
                    <button
                      onClick={() => handleResolve(selectedDispute.id, 'DISMISS')}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 border border-slate-200 text-slate-600 text-xs font-extrabold uppercase rounded-xl hover:bg-slate-50 transition-all"
                    >
                      <Ban className="h-4 w-4" /> Dismiss Dispute Case
                    </button>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-emerald-800 block">Case Resolved Successfully</span>
                      <span className="text-[10px] font-semibold text-emerald-600 block mt-0.5 uppercase tracking-wide">
                        Action: {selectedDispute.resolutionType?.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
              <AlertOctagon className="h-10 w-10 text-slate-300 animate-pulse" />
              <span className="text-xs font-bold">Select a dispute case row to review and moderate resolutions.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
