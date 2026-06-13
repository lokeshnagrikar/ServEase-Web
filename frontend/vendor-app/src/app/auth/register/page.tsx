'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '../../../api/apiClient';
import { Phone, Lock, Mail, AlertCircle, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';
import { THEME_CLASSES } from '@servease/shared-ui';

export default function RegisterPage() {
  const router = useRouter();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Validate E.164 phone
  const validatePhone = (num: string) => {
    return /^\+[1-9]\d{1,14}$/.test(num);
  };

  // Validate Password complexity
  const validatePassword = (pass: string) => {
    return pass.length >= 8 &&
      /[a-z]/.test(pass) &&
      /[A-Z]/.test(pass) &&
      /\d/.test(pass) &&
      /[@$!%*?&]/.test(pass);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validatePhone(phone)) {
      setError('Phone must be in valid E.164 format (e.g. +919876543210)');
      return;
    }

    if (!validatePassword(password)) {
      setError('Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/register', {
        phone,
        password,
        email: email || undefined,
        role: 'VENDOR'
      });
      setSuccess(true);
      setTimeout(() => {
        router.push('/auth/login');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed. Please check details and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center py-6">
        <div className="mx-auto h-12 w-12 text-emerald-400 bg-emerald-950/20 border border-emerald-900 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className={`text-xl font-bold text-white tracking-tight ${THEME_CLASSES.headingOutfit}`}>
          Partner Registered!
        </h3>
        <p className="text-slate-400 text-xs mt-2 leading-relaxed">
          Your professional profile was successfully registered. Redirecting to login...
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className={`text-2xl font-extrabold text-white tracking-tight ${THEME_CLASSES.headingOutfit}`}>
          Partner Sign Up
        </h2>
        <p className="text-slate-400 text-xs mt-1.5">
          Join the premium hyperlocal provider network and grow your earnings
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3.5 bg-rose-950/30 border border-rose-900/50 rounded-2xl flex items-start gap-2.5 text-xs text-rose-400">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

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

        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email Address (Optional)</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 focus:border-blue-600 rounded-2xl text-xs font-medium text-white outline-none transition-colors"
            />
          </div>
        </div>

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
          <span className="text-[9px] text-slate-500 leading-normal pl-1">
            Must contain 8+ characters, uppercase, lowercase, number, and special character.
          </span>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 text-xs"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Register as Partner'}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>

      <div className="mt-6 text-center text-xs font-medium text-slate-400">
        Already registered?{' '}
        <Link href="/auth/login" className="text-blue-400 font-bold hover:underline">
          Log in
        </Link>
      </div>
    </div>
  );
}
