'use client';

import React, { useState, useEffect } from 'react';
import { useVendorProfile, useUpdateAvailability } from '../../../features/vendor/useVendor';
import {
  Clock,
  Calendar,
  AlertCircle,
  ShieldCheck,
  Activity,
  Check
} from 'lucide-react';

export default function AvailabilityPage() {
  // Queries & Mutations
  const { data: profile, isLoading } = useVendorProfile();
  const updateAvailabilityMutation = useUpdateAvailability();

  // Local config states
  const [vacationMode, setVacationMode] = useState(false);
  const [weeklyAvailability, setWeeklyAvailability] = useState<{ day: number; active: boolean; start: string; end: string }[]>([]);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const timeOptions = [
    '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
    '06:00 PM', '07:00 PM', '08:00 PM'
  ];

  // Initialize form with backend data
  useEffect(() => {
    if (profile) {
      setVacationMode(!!profile.vacationMode);
      
      // Map availability config
      const list = daysOfWeek.map((_, dayIndex) => {
        const foundSlot = profile.availability.find(slot => slot.day === dayIndex);
        return {
          day: dayIndex,
          active: !!foundSlot,
          start: foundSlot?.slots[0] || '09:00 AM',
          end: foundSlot?.slots[foundSlot.slots.length - 1] || '05:00 PM'
        };
      });
      setWeeklyAvailability(list);
    }
  }, [profile]);

  const handleToggleActive = (dayIndex: number) => {
    setWeeklyAvailability(prev => prev.map(item => {
      if (item.day === dayIndex) {
        return { ...item, active: !item.active };
      }
      return item;
    }));
  };

  const handleChangeTime = (dayIndex: number, field: 'start' | 'end', val: string) => {
    setWeeklyAvailability(prev => prev.map(item => {
      if (item.day === dayIndex) {
        return { ...item, [field]: val };
      }
      return item;
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });

    // Format availability payload
    const formattedSlots = weeklyAvailability
      .filter(item => item.active)
      .map(item => {
        // Expand start and end time to slot indices
        const startIdx = timeOptions.indexOf(item.start);
        const endIdx = timeOptions.indexOf(item.end);
        
        // Ensure valid time range
        if (startIdx >= endIdx && endIdx !== -1) {
          throw new Error(`Invalid time range on ${daysOfWeek[item.day]}`);
        }

        const slots = timeOptions.slice(startIdx, endIdx + 1);
        return {
          day: item.day,
          slots
        };
      });

    try {
      await updateAvailabilityMutation.mutateAsync({
        availability: formattedSlots,
        vacationMode
      });
      setMsg({ text: 'Availability configuration saved successfully!', type: 'success' });
    } catch (err: any) {
      setMsg({ text: err.message || 'Failed to update availability. Try again.', type: 'error' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Work Availability</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Configure your weekly operating hours range and active/vacation states.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Synchronizing availability templates...
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Column: Weekly list table (2 columns) */}
          <div className="md:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Calendar className="h-4.5 w-4.5 text-primary" /> Weekly Schedule</h2>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Operation Times</span>
            </div>

            {msg.text && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
              }`}>
                {msg.type === 'success' ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                {msg.text}
              </div>
            )}

            <div className="flex flex-col gap-4">
              {weeklyAvailability.map((item) => (
                <div
                  key={item.day}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 rounded-xl border border-slate-50 bg-slate-50/50 hover:bg-white hover:border-slate-200/50 transition-all"
                >
                  {/* Day Toggle Switch */}
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item.day)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        item.active ? 'bg-primary' : 'bg-slate-300'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        item.active ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                    <span className="text-xs font-bold text-slate-800">{daysOfWeek[item.day]}</span>
                  </div>

                  {/* Dropdowns */}
                  {item.active ? (
                    <div className="flex items-center gap-2 text-xs">
                      <select
                        value={item.start}
                        onChange={(e) => handleChangeTime(item.day, 'start', e.target.value)}
                        className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium focus:outline-none"
                      >
                        {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <span className="text-slate-400 font-bold">to</span>
                      <select
                        value={item.end}
                        onChange={(e) => handleChangeTime(item.day, 'end', e.target.value)}
                        className="px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white text-slate-700 font-medium focus:outline-none"
                      >
                        {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider pr-4">Closed / Off Duty</span>
                  )}
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={updateAvailabilityMutation.isPending}
              className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md mt-2"
            >
              {updateAvailabilityMutation.isPending ? 'Saving...' : 'Save Availability Setup'}
            </button>
          </div>

          {/* Right Column: Vacation Mode Card (1 column) */}
          <div className="md:col-span-1 flex flex-col gap-6">
            
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-900">Vacation Mode</h3>
                <button
                  type="button"
                  onClick={() => setVacationMode(!vacationMode)}
                  className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                    vacationMode ? 'bg-amber-500' : 'bg-slate-300'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    vacationMode ? 'translate-x-4' : 'translate-x-0'
                  }`} />
                </button>
              </div>

              <p className="text-xs text-slate-500 leading-normal font-medium">
                Turning on Vacation Mode temporarily hides your business profile from search grids and prevents incoming customer job alerts.
              </p>
              
              {vacationMode && (
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-[10px] text-amber-700 font-semibold flex items-center gap-1.5">
                  <Clock className="h-4 w-4 shrink-0" /> Currently unavailable for booking alerts
                </div>
              )}
            </div>

          </div>

        </form>
      )}

    </div>
  );
}
