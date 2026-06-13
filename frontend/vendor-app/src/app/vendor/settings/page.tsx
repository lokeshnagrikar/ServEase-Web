'use client';

import React, { useState, useEffect } from 'react';
import { useVendorProfile, useUpdateProfile } from '../../../features/vendor/useVendor';
import {
  Settings,
  Bell,
  MapPin,
  CreditCard,
  Shield,
  Activity,
  Check,
  AlertCircle,
  Volume2,
  Lock,
  Globe
} from 'lucide-react';

export default function SettingsPage() {
  const { data: profile, isLoading } = useVendorProfile();
  const updateProfileMutation = useUpdateProfile();

  // Notification states
  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Service radius states
  const [serviceRadius, setServiceRadius] = useState(15); // in km
  const [selectedZones, setSelectedZones] = useState<string[]>(['Koramangala', 'HSR Layout']);

  // Payout bank states
  const [bankName, setBankName] = useState('HDFC Bank Ltd');
  const [accountHolder, setAccountHolder] = useState('Apex Plumbing Solutions');
  const [accountNumber, setAccountNumber] = useState('************4920');
  const [ifscCode, setIfscCode] = useState('HDFC0000104');

  // Security states
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [profileVisible, setProfileVisible] = useState(true);
  const [autoAcceptEnabled, setAutoAcceptEnabled] = useState(false);

  // Status message state
  const [msg, setMsg] = useState({ text: '', type: '' });

  const zonesList = ['Koramangala', 'HSR Layout', 'Indiranagar', 'Whitefield', 'Jayanagar', 'Malleshwaram'];

  // Initialize setting parameters from localStorage if available
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedSettings = localStorage.getItem('servease_vendor_settings');
      if (savedSettings) {
        try {
          const parsed = JSON.parse(savedSettings);
          setPushEnabled(parsed.pushEnabled ?? true);
          setSmsEnabled(parsed.smsEnabled ?? true);
          setEmailEnabled(parsed.emailEnabled ?? false);
          setSoundEnabled(parsed.soundEnabled ?? true);
          setServiceRadius(parsed.serviceRadius ?? 15);
          setSelectedZones(parsed.selectedZones ?? ['Koramangala', 'HSR Layout']);
          setBankName(parsed.bankName ?? 'HDFC Bank Ltd');
          setAccountHolder(parsed.accountHolder ?? 'Apex Plumbing Solutions');
          setAccountNumber(parsed.accountNumber ?? '************4920');
          setIfscCode(parsed.ifscCode ?? 'HDFC0000104');
          setTwoFactorEnabled(parsed.twoFactorEnabled ?? false);
          setProfileVisible(parsed.profileVisible ?? true);
          setAutoAcceptEnabled(parsed.autoAcceptEnabled ?? false);
        } catch (err) {
          console.warn('Failed to parse saved settings', err);
        }
      }
    }
  }, []);

  const handleToggleZone = (zone: string) => {
    setSelectedZones(prev => 
      prev.includes(zone) ? prev.filter(z => z !== zone) : [...prev, zone]
    );
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });

    const config = {
      pushEnabled,
      smsEnabled,
      emailEnabled,
      soundEnabled,
      serviceRadius,
      selectedZones,
      bankName,
      accountHolder,
      accountNumber,
      ifscCode,
      twoFactorEnabled,
      profileVisible,
      autoAcceptEnabled
    };

    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('servease_vendor_settings', JSON.stringify(config));
      }
      
      setMsg({ text: 'Global configuration parameters updated successfully!', type: 'success' });
      
      // Auto clear message after 3 seconds
      setTimeout(() => setMsg({ text: '', type: '' }), 3000);
    } catch (err) {
      setMsg({ text: 'Failed to write configurations to cache.', type: 'error' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900 flex items-center gap-2">
          <Settings className="h-8 w-8 text-primary" /> Settings & Preferences
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Configure your real-time alerts, payout bank configurations, and active dispatch zones.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Initializing config panels...
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="flex flex-col gap-6">
          
          {msg.text && (
            <div className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2 border shadow-sm transition-all ${
              msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
            }`}>
              {msg.type === 'success' ? <Check className="h-4.5 w-4.5 shrink-0" /> : <AlertCircle className="h-4.5 w-4.5 shrink-0" />}
              {msg.text}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Column 1: Alerts & Services */}
            <div className="flex flex-col gap-6">
              
              {/* Card 1: Alert Preferences */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-5">
                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                  <Bell className="h-4.5 w-4.5 text-primary" /> Alert Preferences
                </h3>
                
                <div className="flex flex-col gap-4">
                  {/* Push alerts */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800">Browser Push Alerts</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Alert instantly on incoming client bids</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPushEnabled(!pushEnabled)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        pushEnabled ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        pushEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* SMS alerts */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800">SMS Notifications</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Receive mobile SMS updates for confirmed orders</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSmsEnabled(!smsEnabled)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        smsEnabled ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        smsEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Email alerts */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800">Email Newsletters</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Weekly breakdown statistics reports</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEmailEnabled(!emailEnabled)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        emailEnabled ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        emailEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Sound alerts */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1"><Volume2 className="h-4 w-4 text-slate-400" /> Dispatch Sounds</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Play chime sound during the 30s broadcast window</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSoundEnabled(!soundEnabled)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        soundEnabled ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        soundEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Card 2: Dispatch Radius Zones */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-5">
                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                  <MapPin className="h-4.5 w-4.5 text-primary" /> Dispatch Limits
                </h3>

                {/* Radius Slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 font-medium">Service Radius Limit</span>
                    <span className="text-primary">{serviceRadius} km</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="5"
                    value={serviceRadius}
                    onChange={(e) => setServiceRadius(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                  <span className="text-[9px] text-slate-400 font-semibold leading-normal">Limit incoming jobs to this travel radius distance from Bengaluru Center.</span>
                </div>

                {/* Zone toggles */}
                <div className="flex flex-col gap-2.5">
                  <span className="text-xs font-bold text-slate-700">Covered Neighborhoods</span>
                  <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    {zonesList.map(zone => {
                      const isSelected = selectedZones.includes(zone);
                      return (
                        <button
                          key={zone}
                          type="button"
                          onClick={() => handleToggleZone(zone)}
                          className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                            isSelected 
                              ? 'border-primary bg-primary/[0.02] font-bold text-slate-900' 
                              : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                          }`}
                        >
                          <span>{zone}</span>
                          {isSelected && <Check className="h-3.5 w-3.5 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

            </div>

            {/* Column 2: Payout Routing & Security */}
            <div className="flex flex-col gap-6">
              
              {/* Card 3: Payout Banking */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                  <CreditCard className="h-4.5 w-4.5 text-primary" /> Payout Banking
                </h3>

                <div className="flex flex-col gap-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Account Holder Name</label>
                    <input
                      type="text"
                      value={accountHolder}
                      onChange={(e) => setAccountHolder(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">IFSC Code</label>
                      <input
                        type="text"
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1">Account Number</label>
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 4: Security & Auto-accept */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-4">
                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
                  <Shield className="h-4.5 w-4.5 text-primary" /> Security & Flow Settings
                </h3>

                <div className="flex flex-col gap-4">
                  
                  {/* Auto-accept bids */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800">Auto-Accept Matches</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Instantly confirm bookings within 1km</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAutoAcceptEnabled(!autoAcceptEnabled)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        autoAcceptEnabled ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        autoAcceptEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Profile visibility */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1"><Globe className="h-4 w-4 text-slate-400" /> Directory Visibility</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Show trade profile on search directories</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProfileVisible(!profileVisible)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        profileVisible ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        profileVisible ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Two factor */}
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1"><Lock className="h-4 w-4 text-slate-400" /> Two-Factor Login</span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-normal">Request verification codes during login</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                      className={`w-9 h-5 rounded-full transition-colors relative flex items-center p-0.5 ${
                        twoFactorEnabled ? 'bg-primary' : 'bg-slate-200'
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
                        twoFactorEnabled ? 'translate-x-4' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                </div>
              </div>

            </div>

          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md mt-2"
          >
            Save Configuration Settings
          </button>

        </form>
      )}

    </div>
  );
}
