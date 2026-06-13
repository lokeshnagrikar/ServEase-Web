'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '../../../features/auth/authStore';
import { apiClient } from '../../../api/apiClient';
import { Lock, Phone, KeyRound, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { THEME_CLASSES } from '@servease/shared-ui';

export default function LoginPage() {
  const router = useRouter();
  const { login: verifyOtp, loginWithPassword } = useAuthStore();

  const [authMode, setAuthMode] = useState<'password' | 'otp'>('password');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate E.164 phone
  const validatePhone = (num: string) => {
    return /^\+[1-9]\d{1,14}$/.test(num);
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validatePhone(phone)) {
      setError('Phone must be in valid E.164 format (e.g. +919876543210)');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/send-otp', { phone });
      setOtpSent(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send OTP code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validatePhone(phone)) {
      setError('Phone must be in valid E.164 format (e.g. +919876543210)');
      return;
    }

    setLoading(true);
    let success = false;

    if (authMode === 'password') {
      if (!password) {
        setError('Password is required.');
        setLoading(false);
        return;
      }
      success = await loginWithPassword(phone, password);
    } else {
      if (!otp) {
        setError('OTP verification code is required.');
        setLoading(false);
        return;
      }
      success = await verifyOtp(phone, otp);
    }

    if (success) {
      router.push('/vendor/dashboard');
    } else {
      setError('Authentication failed. Please verify your credentials.');
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className={`text-2xl font-extrabold text-white tracking-tight ${THEME_CLASSES.headingOutfit}`}>
          Partner Login
        </h2>
        <p className="text-slate-400 text-xs mt-1.5">
          Access your verified service catalog and incoming job feeds
        </p>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-900 p-1 rounded-2xl mb-6 border border-slate-800">
        <button
          onClick={() => { setAuthMode('password'); setError(null); }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
            authMode === 'password' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          Password
        </button>
        <button
          onClick={() => { setAuthMode('otp'); setError(null); }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
            authMode === 'otp' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          OTP Code
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3.5 bg-rose-950/30 border border-rose-900/50 rounded-2xl flex items-start gap-2.5 text-xs text-rose-400">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {authMode === 'otp' && !otpSent ? (
        <form onSubmit={handleSendOtp} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 focus:border-blue-600 rounded-2xl text-xs font-medium text-white outline-none transition-colors"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 text-xs"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send OTP Verification Code'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 focus:border-blue-600 rounded-2xl text-xs font-medium text-white outline-none transition-colors"
                required
              />
            </div>
          </div>

          {authMode === 'password' ? (
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 focus:border-blue-600 rounded-2xl text-xs font-medium text-white outline-none transition-colors"
                  required
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verification Code</label>
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="text-[10px] font-bold text-blue-400 hover:underline"
                >
                  Change Phone
                </button>
              </div>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 focus:border-blue-600 rounded-2xl text-xs font-medium text-white outline-none transition-colors"
                  required
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 text-xs"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Log In to Console'}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      )}

      <div className="mt-6 text-center text-xs font-medium text-slate-400">
        Become a registered expert?{' '}
        <Link href="/auth/register" className="text-blue-400 font-bold hover:underline">
          Join as Partner
        </Link>
      </div>
    </div>
  );
}
