'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockVendor } from '../../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  ShieldAlert,
  Search,
  CheckCircle,
  XCircle,
  FileText,
  UserCheck,
  UserX,
  Star,
  Activity,
  Award
} from 'lucide-react';

export default function VendorsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedVendor, setSelectedVendor] = useState<MockVendor | null>(null);

  // Queries
  const { data: vendorsResponse, isLoading } = useQuery({
    queryKey: ['admin-vendors'],
    queryFn: () => apiClient.get<{ data: MockVendor[] }>('/admin/vendors'),
  });

  // Mutations
  const updateVendorMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MockVendor> }) =>
      apiClient.patch<{ data: MockVendor }>(`/admin/vendors/${id}`, data),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['admin-vendors'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      // Keep selected vendor details fresh
      if (selectedVendor && selectedVendor.id === response.data.id) {
        setSelectedVendor(response.data);
      }
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-secondary" />
      </div>
    );
  }

  const vendors = vendorsResponse?.data || [];

  // Filtering
  const filteredVendors = vendors.filter((vendor) => {
    const matchesSearch =
      `${vendor.firstName} ${vendor.lastName} ${vendor.businessName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === 'ALL' || vendor.category === selectedCategory;
    const matchesStatus =
      selectedStatus === 'ALL' ||
      (selectedStatus === 'ACTIVE' && vendor.status === 'ACTIVE') ||
      (selectedStatus === 'SUSPENDED' && vendor.status === 'SUSPENDED') ||
      (selectedStatus === 'PENDING_VERIFICATION' && vendor.verificationLevel < 3);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Extract unique categories for filters
  const categories = ['ALL', ...Array.from(new Set(vendors.map((v) => v.category)))];

  const handleStatusToggle = (vendor: MockVendor) => {
    const nextStatus = vendor.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    updateVendorMutation.mutate({
      id: vendor.id,
      data: { status: nextStatus },
    });
  };

  const handleVerifyLevelChange = (vendor: MockVendor, level: number) => {
    updateVendorMutation.mutate({
      id: vendor.id,
      data: { verificationLevel: level },
    });
  };

  const handleDocumentAction = (
    vendor: MockVendor,
    docType: string,
    action: 'APPROVED' | 'REJECTED',
  ) => {
    if (!vendor.documents) return;
    const updatedDocs = vendor.documents.map((doc) => {
      if (doc.type === docType) {
        return { ...doc, status: action };
      }
      return doc;
    });

    // Automatically bump level if documents are approved
    let nextLevel = vendor.verificationLevel;
    const approvedCount = updatedDocs.filter((d) => d.status === 'APPROVED').length;
    if (approvedCount === updatedDocs.length) {
      nextLevel = 4; // Fully verified
    } else if (approvedCount > 0) {
      nextLevel = 2; // Partially verified
    }

    updateVendorMutation.mutate({
      id: vendor.id,
      data: {
        documents: updatedDocs,
        verificationLevel: nextLevel,
      },
    });
  };

  const getLevelBadge = (level: number) => {
    switch (level) {
      case 0:
        return <span className="bg-slate-100 text-slate-500 border border-slate-200 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Unverified</span>;
      case 1:
        return <span className="bg-blue-50 text-blue-600 border border-blue-100 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Documents Uploaded</span>;
      case 2:
        return <span className="bg-yellow-50 text-yellow-600 border border-yellow-100 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Aadhaar Verified</span>;
      case 3:
        return <span className="bg-amber-50 text-amber-600 border border-amber-100 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">PAN Verified</span>;
      case 4:
        return <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase flex items-center gap-0.5 w-fit"><Award className="h-3 w-3" /> Fully Verified</span>;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Title block */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          Vendor Directory
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Review documents, upgrade verification badges, and moderate service provider access.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm justify-between">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-2 w-full max-w-sm">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search business or vendor name..."
            className="bg-transparent border-0 outline-none w-full text-xs font-medium text-slate-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Category</span>
            <select
              className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Verification</span>
            <select
              className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Status</option>
              <option value="SUSPENDED">Suspended Status</option>
              <option value="PENDING_VERIFICATION">Needs Verification</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Directory list */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                  <th className="px-6 py-4">Vendor</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Verification</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {filteredVendors.map((vendor) => (
                  <tr
                    key={vendor.id}
                    className={`hover:bg-slate-50/50 cursor-pointer ${
                      selectedVendor?.id === vendor.id ? 'bg-secondary/5' : ''
                    }`}
                    onClick={() => setSelectedVendor(vendor)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={vendor.profileImage}
                          alt={vendor.businessName}
                          className="h-10 w-10 rounded-xl object-cover shrink-0 border border-slate-200"
                        />
                        <div>
                          <h4 className="font-bold text-slate-800">{vendor.businessName}</h4>
                          <span className="text-[10px] text-slate-400 block font-medium">
                            {vendor.firstName} {vendor.lastName}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-slate-700">{vendor.category}</span>
                      <span className="text-[10px] text-slate-400 block font-medium">
                        {vendor.subcategory}
                      </span>
                    </td>
                    <td className="px-6 py-4">{getLevelBadge(vendor.verificationLevel)}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                          vendor.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : 'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}
                      >
                        {vendor.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleStatusToggle(vendor)}
                        className={`p-1.5 rounded-xl border transition-colors ${
                          vendor.status === 'ACTIVE'
                            ? 'border-rose-100 text-rose-600 hover:bg-rose-50'
                            : 'border-emerald-100 text-emerald-600 hover:bg-emerald-50'
                        }`}
                        title={vendor.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                      >
                        {vendor.status === 'ACTIVE' ? (
                          <UserX className="h-4 w-4" />
                        ) : (
                          <UserCheck className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredVendors.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center font-medium text-slate-400">
                      No vendors match the criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Inspect side panel */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-6">
          {selectedVendor ? (
            <div className="flex flex-col gap-6">
              {/* Header profile info */}
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <img
                  src={selectedVendor.profileImage}
                  alt={selectedVendor.businessName}
                  className="h-16 w-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                />
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">{selectedVendor.businessName}</h3>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mt-0.5">
                    ID: {selectedVendor.id}
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 stroke-amber-400" />
                    <span className="text-xs font-extrabold text-slate-700">{selectedVendor.rating}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">
                      ({selectedVendor.totalReviews} reviews)
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick stats block */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Jobs Completed</span>
                  <span className="text-sm font-extrabold text-slate-800 block mt-0.5">
                    {selectedVendor.completedJobs}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Hourly Rate</span>
                  <span className="text-sm font-extrabold text-slate-800 block mt-0.5">
                    ₹{selectedVendor.hourlyRate}/hr
                  </span>
                </div>
              </div>

              {/* Bio description */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bio Description</span>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed font-medium">
                  {selectedVendor.bio || 'No bio listed.'}
                </p>
              </div>

              {/* Document verifications block */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Uploaded Documents</span>
                {selectedVendor.documents && selectedVendor.documents.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {selectedVendor.documents.map((doc) => (
                      <div
                        key={doc.type}
                        className="p-3 border border-slate-100 rounded-xl flex items-center justify-between bg-slate-50/50"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-slate-500" />
                          <div>
                            <span className="text-xs font-bold text-slate-700 block leading-tight">
                              {doc.type.replace('_', ' ')}
                            </span>
                            <a
                              href={doc.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] text-secondary hover:underline font-semibold block mt-0.5"
                            >
                              View Attachment
                            </a>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {doc.status === 'PENDING' ? (
                            <>
                              <button
                                onClick={() => handleDocumentAction(selectedVendor, doc.type, 'APPROVED')}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded border border-emerald-100"
                                title="Approve"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDocumentAction(selectedVendor, doc.type, 'REJECTED')}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded border border-rose-100"
                                title="Reject"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <span
                              className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                                doc.status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                  : 'bg-rose-50 text-rose-600 border border-rose-100'
                              }`}
                            >
                              {doc.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs font-bold text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center border border-slate-100">
                    No documents uploaded.
                  </div>
                )}
              </div>

              {/* Set Manual Level */}
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-2.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verification Level Override</span>
                <div className="flex gap-1.5 flex-wrap">
                  {[0, 1, 2, 3, 4].map((l) => (
                    <button
                      key={l}
                      onClick={() => handleVerifyLevelChange(selectedVendor, l)}
                      className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border transition-all ${
                        selectedVendor.verificationLevel === l
                          ? 'bg-secondary border-secondary text-white'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      Lvl {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
              <ShieldAlert className="h-10 w-10 text-slate-300 animate-pulse" />
              <span className="text-xs font-bold">Select a vendor from the list to manage verification credentials.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
