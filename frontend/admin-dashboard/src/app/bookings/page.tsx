'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient, MockBooking } from '../../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  Calendar,
  Search,
  Clock,
  User,
  ShieldAlert,
  ChevronRight,
  Info,
  CheckCircle,
  FileText,
  MapPin,
  IndianRupee
} from 'lucide-react';

export default function BookingsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedBooking, setSelectedBooking] = useState<MockBooking | null>(null);

  // Queries
  const { data: bookingsResponse, isLoading } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => apiClient.get<{ data: MockBooking[] }>('/admin/bookings'),
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-secondary" />
      </div>
    );
  }

  const bookings = bookingsResponse?.data || [];

  // Filter Logic
  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      `${booking.bookingNumber} ${booking.customerName} ${booking.vendorName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || booking.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'CONFIRMED':
        return <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">{status}</span>;
      case 'CANCELLED':
      case 'REFUNDED':
        return <span className="bg-rose-50 text-rose-600 border border-rose-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">{status}</span>;
      case 'ACCEPTED':
      case 'STARTED':
        return <span className="bg-blue-50 text-blue-600 border border-blue-100 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">{status}</span>;
      default:
        return <span className="bg-slate-50 text-slate-500 border border-slate-200 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full">{status}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Page Title */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          Bookings Queue
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Monitor service delivery schedules, check real-time GPS tracking coordinates, and audit job milestones.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm justify-between">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-2 w-full max-w-sm">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search booking number, customer, or vendor..."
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
              <option value="ALL">All Bookings</option>
              <option value="CREATED">Created</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="STARTED">Started</option>
              <option value="COMPLETED">Completed</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid splits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Bookings directory */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                  <th className="px-6 py-4">Booking ID</th>
                  <th className="px-6 py-4">Service Details</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Vendor Partner</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {filteredBookings.map((booking) => (
                  <tr
                    key={booking.id}
                    className={`hover:bg-slate-50/50 cursor-pointer ${
                      selectedBooking?.id === booking.id ? 'bg-secondary/5' : ''
                    }`}
                    onClick={() => setSelectedBooking(booking)}
                  >
                    <td className="px-6 py-4 font-bold text-slate-800">{booking.bookingNumber}</td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-700">{booking.category}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        {booking.subcategory}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">{booking.customerName}</td>
                    <td className="px-6 py-4 font-bold text-slate-800">{booking.vendorName || 'Not Assigned'}</td>
                    <td className="px-6 py-4">{getStatusBadge(booking.status)}</td>
                    <td className="px-6 py-4 font-bold text-slate-800">₹{booking.totalAmount}</td>
                  </tr>
                ))}
                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center font-medium text-slate-400">
                      No bookings matching search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Inspection Panel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-6">
          {selectedBooking ? (
            <div className="flex flex-col gap-6">
              {/* Header */}
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">
                  Booking Details
                </span>
                <h3 className="font-extrabold text-slate-800 text-sm mt-0.5">
                  Reference #{selectedBooking.bookingNumber}
                </h3>
                <span className="text-[10px] font-semibold text-slate-400 block mt-1">
                  Placed: {new Date(selectedBooking.createdAt).toLocaleString()}
                </span>
              </div>

              {/* Status progression block */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Milestone Progress</span>
                <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <Clock className="h-4 w-4 text-slate-500" />
                  <div>
                    <span className="text-xs font-bold text-slate-700 block">Current Stage</span>
                    <span className="text-[10px] font-semibold text-slate-500 block mt-0.5">
                      {selectedBooking.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Service description */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Task</span>
                <div className="mt-1">
                  <span className="text-xs font-bold text-slate-800 block">
                    {selectedBooking.category} &rsaquo; {selectedBooking.subcategory}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold block mt-0.5">
                    Schedule: {selectedBooking.scheduledDate} | {selectedBooking.scheduledTime}
                  </span>
                </div>
              </div>

              {/* Financial Breakup */}
              <div className="flex flex-col gap-2.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Financial Breakup</span>
                <div className="p-3 border border-slate-100 bg-slate-50/50 rounded-xl text-xs font-semibold flex flex-col gap-1.5 text-slate-500">
                  <div className="flex justify-between">
                    <span>Total Amount Charged</span>
                    <span className="text-slate-800 font-bold">₹{selectedBooking.totalAmount}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1.5">
                    <span>Platform Service Fee (15%)</span>
                    <span className="text-slate-800 font-bold">₹{selectedBooking.platformFee}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1.5 text-secondary">
                    <span>Vendor Net Earnings (85%)</span>
                    <span className="font-extrabold">₹{selectedBooking.totalAmount - selectedBooking.platformFee}</span>
                  </div>
                </div>
              </div>

              {/* Participant Details */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Participants</span>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2 p-2 bg-slate-50/50 rounded-xl border border-slate-100 text-xs">
                    <User className="h-4 w-4 text-slate-400" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block leading-tight">Customer</span>
                      <span className="font-bold text-slate-700">{selectedBooking.customerName}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-2 bg-slate-50/50 rounded-xl border border-slate-100 text-xs">
                    <User className="h-4 w-4 text-slate-400" />
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block leading-tight">Vendor Partner</span>
                      <span className="font-bold text-slate-700">{selectedBooking.vendorName || 'Unassigned'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Notes */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer Instructions</span>
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 p-3 rounded-xl mt-1 leading-normal font-medium">
                  {selectedBooking.notes || 'No customer notes added.'}
                </p>
              </div>

              {/* GPS Coordinates tracker */}
              {selectedBooking.tracking && selectedBooking.tracking.lat !== 0 && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> Live Tracking Location
                  </span>
                  <div className="text-[10px] text-slate-500 font-semibold bg-slate-50 border border-slate-100 p-2.5 rounded-xl mt-1.5">
                    Lat: {selectedBooking.tracking.lat}, Lng: {selectedBooking.tracking.lng} (ETA: {selectedBooking.tracking.etaMinutes} mins)
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Calendar className="h-10 w-10 text-slate-300 animate-pulse" />
              <span className="text-xs font-bold">Select a booking row to audit transaction details and notes.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
