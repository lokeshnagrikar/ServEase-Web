'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Settings,
  Bell,
  Lock,
  User,
  Shield,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Activity,
  ArrowLeft,
  Eye,
  EyeOff
} from 'lucide-react';
import { THEME_CLASSES } from '@servease/shared-ui';

export default function SettingsPage() {
  const router = useRouter();

  // Notification Preferences
  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [promoEnabled, setPromoEnabled] = useState(true);

  // Security Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Status Messages
  const [securityMsg, setSecurityMsg] = useState({ text: '', type: '' });
  const [generalMsg, setGeneralMsg] = useState({ text: '', type: '' });
  const [isUpdating, setIsUpdating] = useState(false);

  // Account Suspension
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setGeneralMsg({ text: '', type: '' });

    // Simulate server latency
    setTimeout(() => {
      setIsUpdating(false);
      setGeneralMsg({ text: 'Notification preferences saved successfully.', type: 'success' });
    }, 800);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMsg({ text: '', type: '' });

    if (!currentPassword || !newPassword || !confirmPassword) {
      setSecurityMsg({ text: 'Please fill in all password fields.', type: 'error' });
      return;
    }

    if (newPassword.length < 8) {
      setSecurityMsg({ text: 'New password must be at least 8 characters long.', type: 'error' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setSecurityMsg({ text: 'New passwords do not match.', type: 'error' });
      return;
    }

    setIsUpdating(true);
    setTimeout(() => {
      setIsUpdating(false);
      setSecurityMsg({ text: 'Password credentials updated successfully.', type: 'success' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }, 1000);
  };

  const handleDeleteAccount = () => {
    if (typeof window !== 'undefined') {
      localStorage.clear();
      window.location.href = '/';
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-10 pb-16 font-sans">
      
      {/* Header section */}
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => router.back()}
          className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <div>
          <h1 className={`text-3xl font-bold tracking-tight text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
            System Settings
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">Configure security credentials, messaging notifications, and account credentials.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Preferences Forms (General & Notifications) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Card: Notifications Preferences */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2 mb-4">
              <Bell className="h-5 w-5 text-primary" /> Notification Settings
            </h2>

            {generalMsg.text && (
              <div className={`mb-4 p-3 rounded-xl text-[10px] font-medium flex items-center gap-2 border ${
                generalMsg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
              }`}>
                {generalMsg.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
                {generalMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveGeneral} className="flex flex-col gap-5">
              
              <div className="flex flex-col gap-4">
                {/* Push Toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-xs font-bold text-slate-900">Push Notifications</span>
                    <p className="text-[10px] text-slate-500 leading-normal mt-0.5">Alerts when vendor accepts/arrives or sends message.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPushEnabled(!pushEnabled)}
                    className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors focus:outline-none ${
                      pushEnabled ? 'bg-primary' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform ${
                      pushEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* Email Toggle */}
                <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                  <div>
                    <span className="block text-xs font-bold text-slate-900">Email Alerts</span>
                    <p className="text-[10px] text-slate-500 leading-normal mt-0.5">Monthly reports, transaction invoices, and account reports.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmailEnabled(!emailEnabled)}
                    className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors focus:outline-none ${
                      emailEnabled ? 'bg-primary' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform ${
                      emailEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* SMS Toggle */}
                <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                  <div>
                    <span className="block text-xs font-bold text-slate-900">SMS Verification Codes</span>
                    <p className="text-[10px] text-slate-500 leading-normal mt-0.5">Send critical OTP authorization pins via SMS.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSmsEnabled(!smsEnabled)}
                    className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors focus:outline-none ${
                      smsEnabled ? 'bg-primary' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform ${
                      smsEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </div>

                {/* Promo Toggle */}
                <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                  <div>
                    <span className="block text-xs font-bold text-slate-900">Offers & Promo Toggles</span>
                    <p className="text-[10px] text-slate-500 leading-normal mt-0.5">Alert me about wallet cashbacks and category discount coupons.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPromoEnabled(!promoEnabled)}
                    className={`w-10 h-6 flex items-center rounded-full p-0.5 transition-colors focus:outline-none ${
                      promoEnabled ? 'bg-primary' : 'bg-slate-300'
                    }`}
                  >
                    <span className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform ${
                      promoEnabled ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isUpdating}
                className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 mt-2"
              >
                {isUpdating ? 'Saving...' : 'Save Notification Preferences'}
              </button>
            </form>
          </div>

          {/* Card: Account Actions */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2 mb-2 text-rose-600">
              <Trash2 className="h-5 w-5" /> Danger Zone
            </h2>
            <p className="text-xs text-slate-500 mb-6">Permanently remove saved locations, history, or suspend account credentials.</p>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-5 py-3 border border-rose-200 hover:bg-rose-50 text-rose-600 rounded-xl text-xs font-bold transition-colors w-full flex items-center justify-center gap-1.5"
              >
                Deactivate & Delete Account
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 flex flex-col gap-4">
                <span className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                  <AlertTriangle className="h-4.5 w-4.5" /> Warning: Deleting is Permanent
                </span>
                <p className="text-[10px] text-rose-600 leading-normal font-medium">
                  Deleting your profile immediately purges all wallet balances, billing ledgers, dispute filings, and active route connections. This action cannot be reversed.
                </p>
                <div className="flex gap-2.5">
                  <button
                    onClick={handleDeleteAccount}
                    type="button"
                    className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold shadow-sm"
                  >
                    Confirm Delete
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    type="button"
                    className="flex-1 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Security (Passwords) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" /> Security Credentials
            </h2>

            {securityMsg.text && (
              <div className={`p-3 rounded-xl text-[10px] font-medium flex items-center gap-2 border ${
                securityMsg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'
              }`}>
                {securityMsg.type === 'success' ? <CheckCircle className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
                {securityMsg.text}
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">Current Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full pl-3 pr-10 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex flex-col gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-1.5">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isUpdating}
                className="w-full py-2.5 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 mt-2"
              >
                {isUpdating ? 'Saving...' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* Privacy info card */}
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-500 flex flex-col gap-3 leading-relaxed">
            <span className="font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider text-[9px]">
              <Shield className="h-4 w-4 text-primary" /> Encryption Standards
            </span>
            <p>
              Your personal profile details, addresses, and transaction credentials are fully encrypted using AES-256 standard protocols. 
            </p>
            <p className="font-semibold text-slate-600">
              ServEase does not store raw credit card details or unhashed passwords.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
