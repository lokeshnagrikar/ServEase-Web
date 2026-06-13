'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockSettings } from '../../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  Settings,
  ShieldAlert,
  Coins,
  Percent,
  ToggleLeft,
  ToggleRight,
  Database,
  Key,
  Check,
  RefreshCw
} from 'lucide-react';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [platformFee, setPlatformFee] = useState<number>(15);
  const [sandboxMode, setSandboxMode] = useState<boolean>(true);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Queries
  const { data: settingsResponse, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiClient.get<{ data: MockSettings }>('/admin/settings'),
  });

  // Load state on success
  useEffect(() => {
    if (settingsResponse?.data) {
      setPlatformFee(settingsResponse.data.platformFeePercent);
      setSandboxMode(settingsResponse.data.sandboxMode);
    }
  }, [settingsResponse]);

  // Mutations
  const updateSettingsMutation = useMutation({
    mutationFn: (data: MockSettings) => apiClient.put<{ data: MockSettings }>('/admin/settings', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettingsMutation.mutate({
      platformFeePercent: platformFee,
      sandboxMode: sandboxMode,
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-secondary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 max-w-3xl">
      {/* Title */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          Platform Settings
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Adjust platform commissions, configure Razorpay developer keys, and control payment modes.
        </p>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Card 1: Revenue configuration */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Coins className="h-5 w-5 text-secondary shrink-0" />
            <h3 className="font-extrabold text-slate-800 text-sm">Revenue Split Rules</h3>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-xs font-bold text-slate-700 block">Platform Commission Fee</label>
                <span className="text-[10px] text-slate-400 font-semibold leading-normal">
                  Standard cut of customer total invoice held by the marketplace
                </span>
              </div>
              <span className="text-xl font-extrabold text-slate-800 flex items-center bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                {platformFee}%
              </span>
            </div>

            <div className="flex items-center gap-4 mt-2">
              <span className="text-xs font-bold text-slate-400">5%</span>
              <input
                type="range"
                min="5"
                max="30"
                step="1"
                className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-secondary"
                value={platformFee}
                onChange={(e) => setPlatformFee(Number(e.target.value))}
              />
              <span className="text-xs font-bold text-slate-400">30%</span>
            </div>

            {/* Split simulation text */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs font-semibold text-slate-500 leading-relaxed flex flex-col gap-1">
              <span className="text-slate-800 font-bold block mb-1">Fee Split Simulation (Example Booking of ₹1,000)</span>
              <div className="flex justify-between">
                <span>Customer Paid</span>
                <span className="text-slate-800">₹1,000.00</span>
              </div>
              <div className="flex justify-between border-t border-slate-200/40 pt-1">
                <span>Platform Earnings ({platformFee}%)</span>
                <span className="text-emerald-600">₹{(1000 * (platformFee / 100)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200/40 pt-1">
                <span>Vendor Partner Share ({100 - platformFee}%)</span>
                <span className="text-slate-800">₹{(1000 * ((100 - platformFee) / 100)).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Sandbox Integrations */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Database className="h-5 w-5 text-secondary shrink-0" />
            <h3 className="font-extrabold text-slate-800 text-sm">Integrations &amp; Testing Gateway</h3>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div>
                <label className="text-xs font-bold text-slate-700 block">Payment Sandbox Simulation</label>
                <span className="text-[10px] text-slate-400 font-semibold leading-normal">
                  Toggle off to route transactions to active Razorpay servers
                </span>
              </div>
              
              <button
                type="button"
                onClick={() => setSandboxMode(!sandboxMode)}
                className="focus:outline-none transition-colors"
              >
                {sandboxMode ? (
                  <ToggleRight className="h-10 w-10 text-secondary" />
                ) : (
                  <ToggleLeft className="h-10 w-10 text-slate-300" />
                )}
              </button>
            </div>

            {/* Read-only details */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Active Connections</span>
              
              <div className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-xl bg-slate-50/50 text-xs">
                <Key className="h-4 w-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-700 block">Razorpay Key ID</span>
                  <span className="text-[10px] text-slate-400 font-mono truncate block mt-0.5">
                    {sandboxMode ? 'rzp_test_sandbox_mock_id' : (process.env.RAZORPAY_KEY_ID || 'Not Configured')}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-xl bg-slate-50/50 text-xs">
                <Key className="h-4 w-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-slate-700 block">API Gateway Proxy Endpoint</span>
                  <span className="text-[10px] text-slate-400 font-mono truncate block mt-0.5">
                    http://localhost:3000/api
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save button and success feedback */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={updateSettingsMutation.isPending}
            className="px-6 py-2.5 bg-secondary text-white text-xs font-extrabold uppercase rounded-xl hover:bg-secondary/90 shadow shadow-secondary/15 transition-all outline-none"
          >
            {updateSettingsMutation.isPending ? 'Saving Settings...' : 'Save Configuration'}
          </button>

          {saveSuccess && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-bold bg-emerald-50 border border-emerald-100 px-3 py-2 rounded-xl">
              <Check className="h-4 w-4" /> Platform settings updated successfully!
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
