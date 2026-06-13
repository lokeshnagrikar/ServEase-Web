'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useBookingStore } from '../../../features/booking/bookingStore';
import { useCustomerStore } from '../../../features/customer/customerStore';
import { useAddAddress } from '../../../features/customer/useCustomer';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  ChevronRight,
  ArrowLeft,
  Plus,
  CheckCircle,
  Upload,
  AlertCircle
} from 'lucide-react';

export default function NewBookingPage() {
  const router = useRouter();

  // Stores
  const {
    checkoutVendorId,
    checkoutVendorName,
    checkoutVendorImage,
    checkoutSubcategory,
    checkoutBasePrice
  } = useBookingStore();

  const { addresses, selectedAddress, setSelectedAddress } = useCustomerStore();
  const addAddressMutation = useAddAddress();

  // Local Form States
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  
  // Address Creation Modal State
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [newAddressLine, setNewAddressLine] = useState('');
  const [newPostalCode, setNewPostalCode] = useState('');
  const [newCity, setNewCity] = useState('Gondia');
  const [errorMsg, setErrorMsg] = useState('');

  // Generate date list for 7 days
  const [availableDates, setAvailableDates] = useState<{ dayName: string; dayNum: string; iso: string }[]>([]);

  useEffect(() => {
    const dates = [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      dates.push({
        dayName: days[d.getDay()],
        dayNum: d.getDate().toString().padStart(2, '0'),
        iso: d.toISOString().split('T')[0]
      });
    }
    setAvailableDates(dates);
    setSelectedDate(dates[0].iso);
  }, []);

  // Time Slots
  const timeSlots = [
    { label: 'Morning', slots: ['08:00 AM', '09:30 AM', '11:00 AM'] },
    { label: 'Afternoon', slots: ['12:30 PM', '02:00 PM', '03:30 PM'] },
    { label: 'Evening', slots: ['05:00 PM', '06:30 PM', '08:00 PM'] }
  ];

  // Set default time slot
  useEffect(() => {
    setSelectedTime(timeSlots[0].slots[1]); // Default to 9:30 AM
  }, []);

  // Check if vendor data is loaded (redirect if user manually refreshes)
  if (!checkoutVendorId) {
    return (
      <div className="max-w-md mx-auto mt-20 px-4 text-center">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Service Selected</h2>
        <p className="text-sm text-slate-500 mb-6">You need to select a vendor service from the search or categories page before booking.</p>
        <button
          onClick={() => router.push('/categories')}
          className="px-6 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-700 transition-colors"
        >
          Browse Categories
        </button>
      </div>
    );
  }

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddressLine.trim() || !newPostalCode.trim()) {
      setErrorMsg('Please fill out all address details.');
      return;
    }
    try {
      setErrorMsg('');
      await addAddressMutation.mutateAsync({
        label: newLabel,
        addressLine1: newAddressLine,
        city: newCity,
        state: 'Maharashtra',
        postalCode: newPostalCode,
        latitude: 21.4624 + (Math.random() - 0.5) * 0.02,
        longitude: 80.1959 + (Math.random() - 0.5) * 0.02,
        isDefault: addresses.length === 0
      });
      // Clear forms
      setNewAddressLine('');
      setNewPostalCode('');
      setShowAddAddress(false);
    } catch (err) {
      setErrorMsg('Failed to save address. Please try again.');
    }
  };

  const handleProceed = () => {
    if (!selectedAddress) {
      setErrorMsg('Please select or add a delivery address.');
      // Scroll to address error
      window.scrollTo({ top: 400, behavior: 'smooth' });
      return;
    }

    // Pass details in query string to prevent store bloat, keeping state clean
    const query = new URLSearchParams({
      date: selectedDate,
      time: selectedTime,
      notes: encodeURIComponent(notes),
      addressId: selectedAddress.id
    }).toString();

    router.push(`/checkout?${query}`);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 pt-8 pb-16">
      
      {/* Back to vendor profile */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Vendor Details
      </button>

      {/* Progress Tracker */}
      <div className="flex items-center justify-between max-w-lg mx-auto mb-10 text-xs font-bold text-slate-400">
        <div className="flex flex-col items-center gap-1.5 text-primary">
          <span className="h-7 w-7 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">1</span>
          <span>Schedule</span>
        </div>
        <div className="flex-1 h-[2px] bg-slate-200 mx-4 mb-5" />
        <div className="flex flex-col items-center gap-1.5">
          <span className="h-7 w-7 rounded-full bg-slate-100 border-2 border-slate-200 flex items-center justify-center">2</span>
          <span>Checkout</span>
        </div>
        <div className="flex-1 h-[2px] bg-slate-200 mx-4 mb-5" />
        <div className="flex flex-col items-center gap-1.5">
          <span className="h-7 w-7 rounded-full bg-slate-100 border-2 border-slate-200 flex items-center justify-center">3</span>
          <span>Tracking</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Form options */}
        <div className="md:col-span-2 flex flex-col gap-6">
          
          {/* Card: Select Date */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2 mb-4">
              <CalendarIcon className="h-5 w-5 text-primary" /> Select Booking Date
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none snap-x">
              {availableDates.map((date) => {
                const isActive = selectedDate === date.iso;
                return (
                  <button
                    key={date.iso}
                    onClick={() => setSelectedDate(date.iso)}
                    type="button"
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border min-w-[70px] snap-center transition-all ${
                      isActive
                        ? 'bg-primary border-primary text-white shadow-md shadow-primary/20 scale-105'
                        : 'bg-white border-slate-200 hover:border-primary/30 text-slate-700'
                    }`}
                  >
                    <span className={`text-[10px] font-bold ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                      {date.dayName}
                    </span>
                    <span className="text-lg font-extrabold leading-none mt-1">{date.dayNum}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card: Select Time */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2 mb-4">
              <Clock className="h-5 w-5 text-primary" /> Preferred Time Slot
            </h2>
            <div className="flex flex-col gap-4">
              {timeSlots.map((group) => (
                <div key={group.label}>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">{group.label}</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {group.slots.map((slot) => {
                      const isActive = selectedTime === slot;
                      return (
                        <button
                          key={slot}
                          onClick={() => setSelectedTime(slot)}
                          type="button"
                          className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                            isActive
                              ? 'bg-primary/10 border-primary text-primary shadow-sm'
                              : 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-50 text-slate-600'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card: Address Selection */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" /> Service Address
              </h2>
              {!showAddAddress && (
                <button
                  onClick={() => setShowAddAddress(true)}
                  type="button"
                  className="flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add New
                </button>
              )}
            </div>

            {errorMsg && (
              <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
              </div>
            )}

            {/* Address Modal/Form Inside */}
            {showAddAddress && (
              <form onSubmit={handleAddAddress} className="mb-6 p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-200/50 pb-2">
                  <h4 className="text-xs font-bold text-slate-700">Add Saved Address</h4>
                  <button
                    onClick={() => { setShowAddAddress(false); setErrorMsg(''); }}
                    type="button"
                    className="text-[10px] font-semibold text-slate-400 hover:text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
                
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Address Label</label>
                  <div className="flex gap-2">
                    {['Home', 'Office', 'Other'].map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setNewLabel(lbl)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                          newLabel === lbl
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
                    placeholder="Flat/House No, Building, Area"
                    value={newAddressLine}
                    onChange={(e) => setNewAddressLine(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">City</label>
                    <select
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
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
                      value={newPostalCode}
                      onChange={(e) => setNewPostalCode(e.target.value)}
                      maxLength={6}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={addAddressMutation.isPending}
                  className="w-full py-2 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all mt-2 flex justify-center items-center gap-1.5"
                >
                  {addAddressMutation.isPending ? 'Saving...' : 'Save & Select Address'}
                </button>
              </form>
            )}

            {/* Address List Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => {
                const isSelected = selectedAddress?.id === addr.id;
                return (
                  <button
                    key={addr.id}
                    onClick={() => { setSelectedAddress(addr.id); setErrorMsg(''); }}
                    type="button"
                    className={`p-4 rounded-xl border text-left flex gap-3 transition-all relative ${
                      isSelected
                        ? 'border-primary bg-primary/[0.02] shadow-sm'
                        : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg h-fit shrink-0 ${isSelected ? 'bg-primary/10 text-primary' : 'bg-slate-200/50 text-slate-500'}`}>
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0 pr-4">
                      <span className="block text-xs font-bold text-slate-900">{addr.label}</span>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal truncate">{addr.addressLine1}</p>
                      <span className="text-[9px] text-slate-400 font-medium block mt-0.5">{addr.postalCode} &bull; {addr.city}</span>
                    </div>
                    {isSelected && (
                      <CheckCircle className="h-4 w-4 text-primary absolute top-3 right-3 fill-white" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card: Problem Description & Media Mock Upload */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 font-display mb-2">
              Describe the Work / Requirements
            </h2>
            <p className="text-xs text-slate-500 mb-4">Provide any additional context or specific instructions to help the vendor prepare.</p>
            
            <textarea
              rows={4}
              placeholder="e.g. Master toilet faucet leaking constantly. Needs washer replacement. Also check pressure in washbasin tap."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-4 border border-slate-200 rounded-2xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 leading-relaxed mb-4"
            />

            {/* Media uploads simulation */}
            <div className="border border-dashed border-slate-200 rounded-2xl p-6 text-center cursor-pointer hover:bg-slate-50 transition-colors">
              <Upload className="h-6 w-6 text-slate-400 mx-auto mb-2" />
              <h4 className="text-xs font-bold text-slate-600">Upload Reference Images (Optional)</h4>
              <p className="text-[10px] text-slate-400 mt-1">Upload up to 3 photos of the leakage/issue area</p>
            </div>
          </div>

        </div>

        {/* Right 1 Col: Sticky Booking details summary */}
        <div className="md:col-span-1">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm sticky top-24 flex flex-col gap-6">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">Booking Summary</h3>
            
            <div className="flex gap-3">
              <img
                src={checkoutVendorImage || 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150'}
                alt={checkoutVendorName || ''}
                className="h-12 w-12 rounded-xl object-cover border border-slate-100 shrink-0"
              />
              <div>
                <h4 className="font-bold text-xs text-slate-900 truncate max-w-[150px]">{checkoutVendorName}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5 font-medium leading-none">{checkoutSubcategory}</p>
                <span className="inline-block mt-2 px-2 py-0.5 text-[9px] font-bold text-primary bg-primary/10 rounded-full">
                  ₹{checkoutBasePrice}/hr
                </span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex flex-col gap-2.5 text-xs text-slate-600 font-medium">
              <div className="flex justify-between">
                <span>Selected Date</span>
                <span className="text-slate-900 font-semibold">{selectedDate ? new Date(selectedDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Choose Date'}</span>
              </div>
              <div className="flex justify-between">
                <span>Preferred Time</span>
                <span className="text-slate-900 font-semibold">{selectedTime || 'Choose Time'}</span>
              </div>
              <div className="flex justify-between">
                <span>Address Label</span>
                <span className="text-slate-900 font-semibold">{selectedAddress ? selectedAddress.label : 'None'}</span>
              </div>
            </div>

            <button
              onClick={handleProceed}
              className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-1 group"
            >
              Next to Payment
              <ChevronRight className="h-4.5 w-4.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
