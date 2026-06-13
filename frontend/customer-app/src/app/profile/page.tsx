'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCustomerProfile, useUpdateProfile, useAddAddress } from '../../features/customer/useCustomer';
import { useCustomerStore } from '../../features/customer/customerStore';
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Plus,
  Activity,
  AlertCircle,
  CheckCircle,
  Sliders,
  LogOut
} from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  // Query Profile Details
  const { data: profile, isLoading } = useCustomerProfile();
  
  // Stores
  const { addresses, selectedAddress, setSelectedAddress } = useCustomerStore();
  
  // Mutations
  const updateProfileMutation = useUpdateProfile();
  const addAddressMutation = useAddAddress();

  // Local settings forms states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });

  // Saved Address Form states
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState('Home');
  const [addressLine, setAddressLine] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [addressCity, setAddressCity] = useState('Gondia');
  const [addressMsg, setAddressMsg] = useState({ text: '', type: '' });

  // Sync profile details to inputs once loaded
  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setEmail(profile.email);
      setPhone(profile.phone);
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg({ text: '', type: '' });
    if (!name.trim() || !email.trim()) {
      setProfileMsg({ text: 'Please fill in all personal details.', type: 'error' });
      return;
    }

    try {
      await updateProfileMutation.mutateAsync({ name, email });
      setProfileMsg({ text: 'Profile details updated successfully.', type: 'success' });
    } catch (err) {
      setProfileMsg({ text: 'Failed to update profile. Please try again.', type: 'error' });
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressMsg({ text: '', type: '' });

    if (!addressLine.trim() || !postalCode.trim()) {
      setAddressMsg({ text: 'Please fill in street address and pincode.', type: 'error' });
      return;
    }

    try {
      await addAddressMutation.mutateAsync({
        label: addressLabel,
        addressLine1: addressLine,
        city: addressCity,
        state: 'Maharashtra',
        postalCode,
        latitude: 21.4624 + (Math.random() - 0.5) * 0.02,
        longitude: 80.1959 + (Math.random() - 0.5) * 0.02,
        isDefault: false
      });
      
      setAddressMsg({ text: 'Saved address added successfully!', type: 'success' });
      setAddressLine('');
      setPostalCode('');
      setShowAddAddress(false);
    } catch (err) {
      setAddressMsg({ text: 'Failed to save address. Please try again.', type: 'error' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-10 pb-16">
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Account Configuration</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Manage personal profiles, contact details, and geolocation addresses.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Initializing settings console...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Column: Personal details form */}
          <div className="md:col-span-1 flex flex-col gap-6">
            
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
              <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                <Sliders className="h-5 w-5 text-primary" /> Personal Credentials
              </h2>

              {profileMsg.text && (
                <div className={`p-3 rounded-xl text-[10px] font-medium flex items-center gap-2 border ${
                  profileMsg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
                }`}>
                  {profileMsg.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  {profileMsg.text}
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
                
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><User className="h-3.5 w-3.5" /> Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5 flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    disabled
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-100 text-slate-500 font-semibold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending}
                  className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10"
                >
                  {updateProfileMutation.isPending ? 'Updating...' : 'Update Settings'}
                </button>
              </form>

              <button
                onClick={() => router.push('/settings')}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 mb-2.5"
              >
                <Sliders className="h-4 w-4 text-slate-500" /> System Settings
              </button>

              <button
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    localStorage.removeItem('servease_access_token');
                    window.location.href = '/';
                  }
                }}
                className="w-full py-2.5 border border-rose-250 hover:bg-rose-50 text-rose-600 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>

          </div>

          {/* Right Column: Address Management */}
          <div className="md:col-span-2">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
              
              <div className="flex justify-between items-center">
                <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" /> Saved Delivery Addresses
                </h2>
                {!showAddAddress && (
                  <button
                    onClick={() => setShowAddAddress(true)}
                    type="button"
                    className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Address
                  </button>
                )}
              </div>

              {addressMsg.text && (
                <div className={`p-3 rounded-xl text-[10px] font-medium flex items-center gap-2 border ${
                  addressMsg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
                }`}>
                  {addressMsg.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                  {addressMsg.text}
                </div>
              )}

              {/* Add address popup form inline */}
              {showAddAddress && (
                <form onSubmit={handleAddAddress} className="p-5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-slate-200/50 pb-2">
                    <span className="text-xs font-bold text-slate-700">Add New Delivery Location</span>
                    <button
                      type="button"
                      onClick={() => { setShowAddAddress(false); setAddressMsg({ text: '', type: '' }); }}
                      className="text-[10px] font-semibold text-slate-400 hover:text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Tag Label</label>
                    <div className="flex gap-2">
                      {['Home', 'Office', 'Other'].map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setAddressLabel(lbl)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                            addressLabel === lbl
                              ? 'bg-primary text-white border-primary'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Street Address</label>
                    <input
                      type="text"
                      placeholder="e.g. Apartment/House No, Building name, Cross Road"
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">City</label>
                      <select
                        value={addressCity}
                        onChange={(e) => setAddressCity(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none"
                      >
                        {['Gondia', 'Deori', 'Amgaon', 'Tirora', 'Arjuni Morgaon', 'Sadak Arjuni'].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Postal Code</label>
                      <input
                        type="text"
                        placeholder="e.g. 560034"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        maxLength={6}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={addAddressMutation.isPending}
                    className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all"
                  >
                    {addAddressMutation.isPending ? 'Saving...' : 'Save Address'}
                  </button>
                </form>
              )}

              {/* Address cards list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr) => {
                  const isSelected = selectedAddress?.id === addr.id;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddress(addr.id)}
                      className={`p-4 rounded-xl border text-left flex gap-3 transition-all cursor-pointer relative ${
                        isSelected
                          ? 'border-primary bg-primary/[0.01] shadow-sm'
                          : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg h-fit shrink-0 ${
                        isSelected ? 'bg-primary/10 text-primary' : 'bg-slate-200/50 text-slate-500'
                      }`}>
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0 pr-4">
                        <span className="block text-xs font-bold text-slate-900">{addr.label}</span>
                        <p className="text-[10px] text-slate-500 mt-1 leading-normal truncate">{addr.addressLine1}</p>
                        <span className="text-[9px] text-slate-400 font-semibold block mt-1">{addr.postalCode} &bull; {addr.city}</span>
                      </div>
                      
                      {isSelected && (
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md text-[8px] font-bold text-white bg-primary">
                          DEFAULT
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>
          </div>

        </div>
      )}
    </div>
  );
}
