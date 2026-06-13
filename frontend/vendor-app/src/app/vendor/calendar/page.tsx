'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useVendorBookings } from '../../../features/booking/useBookings';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Activity,
  Briefcase
} from 'lucide-react';

export default function CalendarPage() {
  const router = useRouter();

  // Queries
  const { data: bookings, isLoading } = useVendorBookings();

  // Local state for calendar navigation
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 5, 11)); // Set mock date to June 2026 to align with mock records
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-06-12'); // Mock booking date
  const [daysInMonth, setDaysInMonth] = useState<number[]>([]);
  const [firstDayOffset, setFirstDayOffset] = useState<number>(0);

  // Month configurations
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  useEffect(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const totalDays = new Date(year, month + 1, 0).getDate();
    const offset = new Date(year, month, 1).getDay();

    const days = Array.from({ length: totalDays }, (_, i) => i + 1);
    setDaysInMonth(days);
    setFirstDayOffset(offset);
  }, [currentDate]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getISOString = (day: number) => {
    const y = currentDate.getFullYear();
    const m = (currentDate.getMonth() + 1).toString().padStart(2, '0');
    const d = day.toString().padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Find bookings on a specific day
  const getBookingsOnDay = (dayStr: string) => {
    return bookings?.filter(b => b.scheduledDate === dayStr) || [];
  };

  const handleDayClick = (day: number) => {
    setSelectedDateStr(getISOString(day));
  };

  // Selected date booking list
  const selectedDateBookings = bookings?.filter(b => b.scheduledDate === selectedDateStr) || [];

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Partner Calendar</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">View and plan scheduled service slots in interactive monthly matrix grids.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Loading appointment calendars...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Columns: Interactive Month Grid Calendar (2 columns) */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            
            {/* Header controls */}
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-extrabold text-slate-900 font-display uppercase tracking-wider">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-lg"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekdays Labels */}
            <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            {/* Calendar Grid Matrix */}
            <div className="grid grid-cols-7 gap-2">
              
              {/* Offset fillers */}
              {Array.from({ length: firstDayOffset }).map((_, idx) => (
                <div key={`offset-${idx}`} className="aspect-square bg-slate-50/50 rounded-xl" />
              ))}

              {/* Month dates */}
              {daysInMonth.map((day) => {
                const isoStr = getISOString(day);
                const isSelected = selectedDateStr === isoStr;
                const dayBookings = getBookingsOnDay(isoStr);
                const hasBookings = dayBookings.length > 0;

                return (
                  <button
                    key={day}
                    onClick={() => handleDayClick(day)}
                    type="button"
                    className={`aspect-square flex flex-col items-center justify-between p-2 rounded-xl border relative transition-all ${
                      isSelected
                        ? 'bg-primary border-primary text-white shadow-md shadow-primary/10'
                        : 'bg-white border-slate-100 hover:border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="text-xs font-bold self-start">{day}</span>
                    
                    {/* Event indicators */}
                    {hasBookings && (
                      <span className={`h-2 w-2 rounded-full absolute bottom-2 ${
                        isSelected ? 'bg-white' : 'bg-primary animate-ping'
                      }`} />
                    )}
                  </button>
                );
              })}
            </div>

          </div>

          {/* Right Column: Selected day duties detail panel (1 column) */}
          <div className="lg:col-span-1">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6 sticky top-24">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-1.5">
                <CalendarIcon className="h-4.5 w-4.5 text-primary" />
                Slots on {selectedDateStr ? new Date(selectedDateStr).toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'Date'}
              </h3>

              <div className="flex flex-col gap-3">
                {selectedDateBookings.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    <Briefcase className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                    <p className="font-medium">No duties scheduled for this day.</p>
                  </div>
                ) : (
                  selectedDateBookings.map((job) => (
                    <div
                      key={job.id}
                      className="p-3 border border-slate-100 bg-slate-50/50 rounded-xl flex flex-col gap-2.5 text-xs text-slate-600"
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-slate-900">{job.subcategory}</span>
                        <span className="text-[10px] font-bold text-slate-400">#{job.bookingNumber}</span>
                      </div>
                      
                      <div className="flex flex-col gap-1.5 font-medium text-[10px]">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" /> {job.scheduledTime}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" /> Koramangala
                        </span>
                      </div>

                      <button
                        onClick={() => router.push('/vendor/jobs')}
                        className="w-full py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold rounded-lg transition-all text-center"
                      >
                        Manage Booking
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
