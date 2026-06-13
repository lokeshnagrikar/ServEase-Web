'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import Link from 'next/link';
import {
  TrendingUp,
  Users,
  Briefcase,
  Layers,
  Coins,
  ShieldCheck,
  Calendar,
  IndianRupee
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from 'recharts';

export default function AnalyticsPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: analyticsResponse, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => apiClient.get<any>('/admin/analytics'),
  });

  const { data: bookingsResponse } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => apiClient.get<any>('/admin/bookings'),
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-secondary" />
      </div>
    );
  }

  const kpis = analyticsResponse?.data?.kpis || {
    activeUsers: 0,
    registeredVendors: 0,
    verifiedVendors: 0,
    totalBookings: 0,
    totalVolume: 0,
    totalPlatformFees: 0,
    escrowBalance: 0
  };

  const monthlyRevenue = analyticsResponse?.data?.monthlyRevenue || [];
  const categoryData = analyticsResponse?.data?.categoryData || [];
  const bookings = bookingsResponse?.data || [];

  const COLORS = ['#2563EB', '#0EA5E9', '#22C55E', '#F59E0B', '#EF4444'];

  return (
    <div className="flex flex-col gap-8">
      {/* Overview Head */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          Dashboard Analytics
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Real-time metrics, platform growth, and escrow settlements health.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Gross Transaction Volume</span>
            <span className="text-2xl font-extrabold text-slate-800 flex items-center">
              <IndianRupee className="h-5 w-5 mr-0.5 text-slate-500" />
              {kpis.totalVolume.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platform Revenue</span>
            <span className="text-2xl font-extrabold text-slate-800 flex items-center">
              <IndianRupee className="h-5 w-5 mr-0.5 text-slate-500" />
              {kpis.totalPlatformFees.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <Coins className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Escrow Holds Balance</span>
            <span className="text-2xl font-extrabold text-slate-800 flex items-center">
              <IndianRupee className="h-5 w-5 mr-0.5 text-slate-500" />
              {kpis.escrowBalance.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Bookings</span>
            <span className="text-2xl font-extrabold text-slate-800">
              {kpis.totalBookings.toLocaleString()}
            </span>
          </div>
          <div className="h-12 w-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
            <Calendar className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      {mounted && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Area Chart (Revenue) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm lg:col-span-2 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Revenue Trends (INR)</h3>
                <span className="text-[10px] text-slate-400 font-semibold">Monthly platform fees and transaction volumes</span>
              </div>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenue} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value) => [`₹${value}`, 'Amount']} />
                  <Area type="monotone" dataKey="revenue" stroke="#0EA5E9" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" name="Transaction Volume" />
                  <Area type="monotone" dataKey="fees" stroke="#22C55E" strokeWidth={2} fillOpacity={0} name="Platform Fee" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie Chart / Bar Chart (Categories) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Services Popularity</h3>
              <span className="text-[10px] text-slate-400 font-semibold">Bookings count distributed by category</span>
            </div>
            <div className="h-80 w-full flex items-center justify-center">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {categoryData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-xs text-slate-400 font-semibold">No category data available</div>
              )}
            </div>
            {categoryData.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center text-[10px] font-bold text-slate-500">
                {categoryData.map((entry: any, index: number) => (
                  <div key={entry.name} className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span>{entry.name} ({entry.value})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-200/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Recent Booking Log</h3>
            <span className="text-[10px] text-slate-400 font-semibold">Latest actions across user service requests</span>
          </div>
          <Link href="/bookings" className="text-xs font-bold text-secondary hover:underline">
            View All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                <th className="px-6 py-4">Booking ID</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
              {bookings.slice(0, 5).map((booking: any) => (
                <tr key={booking.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4 font-bold text-slate-800">{booking.bookingNumber}</td>
                  <td className="px-6 py-4">{booking.customerName}</td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-slate-700">{booking.category}</span>
                    <span className="text-[10px] text-slate-400 block">{booking.subcategory}</span>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-800">₹{booking.totalAmount}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                      booking.status === 'COMPLETED' || booking.status === 'CONFIRMED'
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                        : booking.status === 'CANCELLED' || booking.status === 'REFUNDED'
                        ? 'bg-rose-50 text-rose-600 border border-rose-100'
                        : 'bg-blue-50 text-blue-600 border border-blue-100'
                    }`}>
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center font-medium text-slate-400">
                    No recent bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
