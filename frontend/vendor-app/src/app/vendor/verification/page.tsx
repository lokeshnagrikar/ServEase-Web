'use client';

import React, { useState } from 'react';
import { useVendorProfile, useUploadDocuments } from '../../../features/vendor/useVendor';
import {
  ShieldCheck,
  Upload,
  Camera,
  Activity,
  CheckCircle,
  AlertCircle,
  FileText,
  UserCheck
} from 'lucide-react';

export default function VerificationPage() {
  // Queries & Mutations
  const { data: profile, isLoading } = useVendorProfile();
  const uploadMutation = useUploadDocuments();

  const [documentType, setDocumentType] = useState<'aadhaar' | 'pan' | 'certificate'>('aadhaar');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Handle mock document submit
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    try {
      await uploadMutation.mutateAsync();
      setSuccessMsg(`Onboarding document upload successful! Level ${Math.min(4, (profile?.verificationLevel || 0) + 1)} verification status unlocked.`);
    } catch (err) {
      setErrorMsg('Failed to process document file. Please upload a valid JPG/PDF.');
    }
  };

  const getLevelLabel = (level: number) => {
    switch (level) {
      case 0:
        return 'No Verification Details';
      case 1:
        return 'Identity Uploaded (Aadhaar)';
      case 2:
        return 'Tax Identification Checked (PAN)';
      case 3:
        return 'Skill Certificates Approved';
      case 4:
        return 'Fully Verified Partner';
      default:
        return 'Submitted';
    }
  };

  const activeLevel = profile?.verificationLevel || 0;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      
      <div>
        <h1 className="text-3xl font-bold tracking-tight font-display text-slate-900">Partner Verification Console</h1>
        <p className="text-xs text-slate-500 font-medium mt-1">Upload trade credentials and government identification to unlock high-tier job listings.</p>
      </div>

      {isLoading ? (
        <div className="text-center py-20 text-slate-500 text-sm flex items-center justify-center gap-2">
          <Activity className="animate-spin text-primary" /> Synchronizing credentials records...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Columns: Upload boxes and form (2 columns) */}
          <div className="md:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><ShieldCheck className="h-4.5 w-4.5 text-primary" /> Document Upload Center</h2>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Level {activeLevel} status</span>
            </div>

            {successMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-600 font-semibold flex items-center gap-2">
                <CheckCircle className="h-4 w-4 shrink-0" /> {successMsg}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600 font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="flex flex-col gap-5">
              
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider mb-2">Select Document Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'aadhaar', label: 'Aadhaar Card' },
                    { id: 'pan', label: 'PAN Card' },
                    { id: 'certificate', label: 'Trade License' }
                  ].map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setDocumentType(doc.id as any)}
                      className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition-all ${
                        documentType === doc.id
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'bg-slate-50/50 border-slate-200/80 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      {doc.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Dropzone */}
              <div className="border-2 border-dashed border-slate-200 hover:border-primary/40 rounded-2xl p-8 text-center cursor-pointer hover:bg-slate-50/50 transition-all flex flex-col items-center gap-3">
                <Upload className="h-8 w-8 text-slate-400" />
                <div>
                  <h4 className="text-xs font-bold text-slate-700">Drop your file here, or browse</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Supports PDF, JPEG, PNG up to 10MB sizes.</p>
                </div>
              </div>

              {/* Camera Stream Match preview */}
              <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex gap-3">
                  <div className="p-2.5 bg-slate-200 rounded-xl text-slate-500 h-fit shrink-0">
                    <Camera className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800">Biometric Selfie Capture</h4>
                    <p className="text-[10px] text-slate-400 mt-1 font-semibold leading-normal">Match portrait against uploaded document Aadhaar photo.</p>
                  </div>
                </div>
                
                <button
                  type="button"
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-[10px] font-bold text-slate-600 transition-colors shrink-0"
                >
                  Start Camera Feed
                </button>
              </div>

              <button
                type="submit"
                disabled={uploadMutation.isPending}
                className="w-full py-3 bg-primary hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center justify-center gap-1.5"
              >
                {uploadMutation.isPending ? 'Verifying files...' : 'Submit Document for Matching'}
              </button>

            </form>
          </div>

          {/* Right Column: Verification Progress Steps (1 column) */}
          <div className="md:col-span-1">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex flex-col gap-6 sticky top-24">
              <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-1">
                <UserCheck className="h-4.5 w-4.5 text-primary" /> Onboarding Pipeline
              </h3>

              <div className="flex flex-col gap-6 pl-6 relative border-l border-slate-100">
                {[
                  { level: 1, name: 'Aadhaar verification', desc: 'UIDAI check successful' },
                  { level: 2, name: 'Tax record match', desc: 'Income Tax database synced' },
                  { level: 3, name: 'Trade qualification check', desc: 'Plumber/Electrician license verify' },
                  { level: 4, name: 'Platform Partner approval', desc: 'Fully verified to receive bookings' }
                ].map((step) => {
                  const isVerified = activeLevel >= step.level;
                  return (
                    <div key={step.level} className="relative">
                      <span className={`absolute -left-[37px] top-0.5 h-5 w-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                        isVerified ? 'bg-primary text-white' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {isVerified ? '✓' : step.level}
                      </span>
                      <h4 className={`text-xs font-bold ${isVerified ? 'text-slate-900' : 'text-slate-500'}`}>{step.name}</h4>
                      <p className="text-[9px] text-slate-400 font-medium mt-0.5">{step.desc}</p>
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
