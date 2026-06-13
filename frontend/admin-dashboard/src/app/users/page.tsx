'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, MockUser } from '../../api/apiClient';
import { THEME_CLASSES } from '@servease/shared-ui';
import {
  Users,
  Search,
  UserX,
  UserCheck,
  Shield,
  User,
  Wallet,
  Calendar,
  ChevronRight,
  IndianRupee
} from 'lucide-react';

export default function UsersPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedUser, setSelectedUser] = useState<MockUser | null>(null);

  // Queries
  const { data: usersResponse, isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiClient.get<{ data: MockUser[] }>('/admin/users'),
  });

  // Mutations
  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<MockUser> }) =>
      apiClient.patch<{ data: MockUser }>(`/admin/users/${id}`, data),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
      if (selectedUser && selectedUser.id === response.data.id) {
        setSelectedUser(response.data);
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

  const users = usersResponse?.data || [];

  // Filter Logic
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      `${user.name} ${user.email} ${user.phone}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || user.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleStatusToggle = (user: MockUser) => {
    const nextStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    updateUserMutation.mutate({
      id: user.id,
      data: { status: nextStatus },
    });
  };

  const handleRoleToggle = (user: MockUser) => {
    const nextRole = user.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN';
    updateUserMutation.mutate({
      id: user.id,
      data: { role: nextRole },
    });
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Title Header */}
      <div>
        <h1 className={`text-3xl font-extrabold text-slate-900 ${THEME_CLASSES.headingOutfit}`}>
          User Management
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Suspend/activate user accounts, elevate roles, and check customer wallet ledgers.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-2xl border border-slate-200/60 shadow-sm justify-between">
        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/60 rounded-xl px-3 py-2 w-full max-w-sm">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            className="bg-transparent border-0 outline-none w-full text-xs font-medium text-slate-700"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Role</span>
            <select
              className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">All Roles</option>
              <option value="CUSTOMER">Customers</option>
              <option value="ADMIN">Administrators</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Status</span>
            <select
              className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Users</option>
              <option value="SUSPENDED">Suspended Users</option>
            </select>
          </div>
        </div>
      </div>

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* User List Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200/60">
                  <th className="px-6 py-4">Name & Contact</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Wallet Balance</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className={`hover:bg-slate-50/50 cursor-pointer ${
                      selectedUser?.id === user.id ? 'bg-secondary/5' : ''
                    }`}
                    onClick={() => setSelectedUser(user)}
                  >
                    <td className="px-6 py-4">
                      <div>
                        <h4 className="font-bold text-slate-800">{user.name}</h4>
                        <span className="text-[10px] text-slate-400 block font-medium mt-0.5">
                          {user.email} | {user.phone}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase ${
                          user.role === 'ADMIN'
                            ? 'bg-purple-50 text-purple-600 border border-purple-100'
                            : 'bg-blue-50 text-blue-600 border border-blue-100'
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                          user.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : 'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-800">
                      ₹{user.walletBalance.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleRoleToggle(user)}
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
                          title={`Make ${user.role === 'ADMIN' ? 'Customer' : 'Admin'}`}
                        >
                          {user.role === 'ADMIN' ? (
                            <User className="h-4 w-4" />
                          ) : (
                            <Shield className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleStatusToggle(user)}
                          className={`p-1.5 rounded-xl border transition-colors ${
                            user.status === 'ACTIVE'
                              ? 'border-rose-100 text-rose-600 hover:bg-rose-50'
                              : 'border-emerald-100 text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={user.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                        >
                          {user.status === 'ACTIVE' ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center font-medium text-slate-400">
                      No matching user accounts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* User Sidebar Inspector */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/60 shadow-sm flex flex-col gap-6">
          {selectedUser ? (
            <div className="flex flex-col gap-6">
              {/* Header profile info */}
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <div className="h-14 w-14 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary font-bold text-lg border border-secondary/20">
                  {selectedUser.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">{selectedUser.name}</h3>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mt-0.5">
                    ID: {selectedUser.id}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold block mt-1">
                    Joined: {new Date(selectedUser.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Wallet Info widget */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-1.5">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1">
                  <Wallet className="h-3 w-3" /> Wallet Ledger Balance
                </span>
                <span className="text-xl font-extrabold text-slate-800 flex items-center">
                  <IndianRupee className="h-4 w-4 mr-0.5 text-slate-500" />
                  {selectedUser.walletBalance.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Address details */}
              {selectedUser.addresses && selectedUser.addresses.length > 0 && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Primary Location Address</span>
                  <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl mt-1.5 text-xs text-slate-600 font-medium">
                    <span className="font-bold text-slate-800 block mb-0.5">{selectedUser.addresses[0].label}</span>
                    {selectedUser.addresses[0].addressLine1}, {selectedUser.addresses[0].city} - {selectedUser.addresses[0].postalCode}
                  </div>
                </div>
              )}

              {/* Wallet Ledger Transactions */}
              <div className="flex flex-col gap-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Wallet Transactions Ledger</span>
                {selectedUser.walletTransactions && selectedUser.walletTransactions.length > 0 ? (
                  <div className="flex flex-col gap-2 max-h-52 overflow-y-auto">
                    {selectedUser.walletTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="p-2.5 border border-slate-100 rounded-xl text-xs flex items-center justify-between hover:bg-slate-50/50"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 block truncate">{tx.description}</span>
                          <span className="text-[9px] text-slate-400 font-medium block mt-0.5">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <span
                          className={`font-bold shrink-0 ${
                            tx.type === 'CREDIT' || tx.type === 'REFUND'
                              ? 'text-emerald-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {tx.type === 'CREDIT' || tx.type === 'REFUND' ? '+' : '-'}₹{tx.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs font-bold text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center border border-slate-100">
                    No transactions recorded.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Users className="h-10 w-10 text-slate-300 animate-pulse" />
              <span className="text-xs font-bold">Select a user profile from the list to examine wallet statements.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
