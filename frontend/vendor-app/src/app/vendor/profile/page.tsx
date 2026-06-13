'use client';

import React, { useState, useEffect } from 'react';
import { useVendorProfile, useUpdateProfile } from '../../../features/vendor/useVendor';
import {
  User,
  Sliders,
  DollarSign,
  Briefcase,
  Activity,
  CheckCircle,
  AlertCircle,
  FileText,
  Image as ImageIcon
} from 'lucide-react';

export default function ProfilePage() {
  // Queries & Mutations
  const { data: profile, isLoading } = useVendorProfile();
  const updateProfileMutation = useUpdateProfile();

  // Local Form states
  const [businessName, setBusinessName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [hourlyRate, setHourlyRate] = useState('250');
  const [experienceYears, setExperienceYears] = useState('5');
  const [msg, setMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    if (profile) {
      setBusinessName(profile.businessName);
      setFirstName(profile.firstName);
      setLastName(profile.lastName);
      setBio(profile.bio);
      setHourlyRate(profile.hourlyRate.toString());
      setExperienceYears(profile.experienceYears.toString());
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });

    const rate = Number(hourlyRate);
    const exp = Number(experienceYears);

    if (!businessName.trim() || !firstName.trim() || !lastName.trim() || !bio.trim()) {
      setMsg({ text: 'Please fill in all personal and business fields.', type: 'error' });
      return;
    }

    if (isNaN(rate) || rate <= 0) {
      setMsg({ text: 'Please specify a positive hourly rate.', type: 'error' });
      return;
    }

    if (isNaN(exp) || exp < 0) {
      setMsg({ text: 'Experience years must be a positive number.', type: 'error' });
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({
        businessName,
        firstName,
        lastName,
        bio,
        hourlyRate: rate,
        experienceYears: exp
      });
      setMsg({ text: 'Service configuration and pricing updated successfully!', type: 'success' });
    } catch (err) {
      setMsg({ text: 'Failed to update profile settings. Try again.', type: 'error' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Partner Profile Setup</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Configure service bios, hourly pricing structures, and reference profile details.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Initializing service setups...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Columns: Form editors (2 columns) */}
          <div className="md:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><Sliders className="h-4.5 w-4.5 text-primary" /> Service Setup</h2>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Business Details</span>
            </div>

            {msg.text && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
              }`}>
                {msg.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                {msg.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><User className="h-3.5 w-3.5" /> First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><User className="h-3.5 w-3.5" /> Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                />
              </div>

            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> Business Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> Professional Bio / Pitch</label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Describe your trade expertise, background, or specialization..."
                className="w-full p-4 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 leading-relaxed"
              />
            </div>

            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10"
            >
              {updateProfileMutation.isPending ? 'Updating Setup...' : 'Save Profile Setup'}
            </button>

          </div>

          {/* Right Column: Pricing & Photo configurations (1 column) */}
          <div className="md:col-span-1 flex flex-col gap-6">
            
            {/* Card: Pricing Setup */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1"><DollarSign className="h-4.5 w-4.5 text-primary" /> Hourly Pricing</h3>
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">Hourly Rate (₹)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2 text-slate-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-primary"
                  />
                  <span className="absolute right-3.5 top-2 text-slate-400 text-[10px] font-medium">/ hour</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">Trade Experience (Years)</label>
                <input
                  type="number"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Card: Portfolio / Avatar Gallery */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-1"><ImageIcon className="h-4.5 w-4.5 text-primary" /> Profile Images</h3>
              
              <div className="flex gap-4 items-center">
                <img
                  src={profile?.profileImage}
                  alt={profile?.businessName}
                  className="h-16 w-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Business Logo</span>
                  <p className="text-[9px] text-slate-500 mt-1 leading-normal font-semibold">Recommended size: 250x250px square image.</p>
                </div>
              </div>

              <div className="border border-dashed border-slate-200 rounded-xl p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors mt-2">
                <ImageIcon className="h-5 w-5 text-slate-400 mx-auto mb-1.5" />
                <span className="text-[10px] font-bold text-slate-600 block">Replace Gallery Media</span>
              </div>
            </div>

          </div>

        </form>
      )}

    </div>
  );
}
