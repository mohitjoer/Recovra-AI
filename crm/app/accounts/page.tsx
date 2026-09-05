'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  PhoneCall,
  Plus,
  CheckCircle2,
  X
} from 'lucide-react';
import { Account, AccountStatus, DpdBucket } from '@/lib/types';

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [bucketFilter, setBucketFilter] = useState('ALL');
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New account form state
  const [newForm, setNewForm] = useState({
    name: '',
    phone: '',
    email: '',
    originalCreditor: 'Horizon Premier Visa',
    originalBalance: 1500,
    currentBalance: 1500,
    daysPastDue: 30,
    bucket: '30_DPD' as DpdBucket,
    status: 'ACTIVE' as AccountStatus,
    maxDiscountPercent: 20
  });

  const fetchAccounts = useCallback(async () => {
    try {
      let url = `/api/accounts?`;
      if (statusFilter !== 'ALL') url += `status=${statusFilter}&`;
      if (bucketFilter !== 'ALL') url += `bucket=${bucketFilter}&`;
      if (searchQuery) url += `q=${encodeURIComponent(searchQuery)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.accounts || []);
      }
    } catch (err) {
      console.error(err);
    }
  }, [statusFilter, bucketFilter, searchQuery]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newForm)
      });
      if (res.ok) {
        setShowNewModal(false);
        fetchAccounts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddNote = async (accountId: string) => {
    if (!newNoteText.trim() || !selectedAccount) return;
    const noteObj = {
      id: `n-${Date.now()}`,
      text: newNoteText,
      date: new Date().toISOString().split('T')[0],
      author: 'Agent Operator'
    };
    const updatedNotes = [noteObj, ...(selectedAccount.notes || [])];

    try {
      const res = await fetch(`/api/accounts/${accountId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: updatedNotes })
      });
      if (res.ok) {
        const updatedAcc = await res.json();
        setSelectedAccount(updatedAcc);
        setAccounts(accounts.map(a => (a.id === accountId ? updatedAcc : a)));
        setNewNoteText('');
      }
    } catch (err) {
      console.error('Failed to save note to DB', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Debtor Portfolio Accounts</h1>
          <p className="text-sm text-zinc-400">Manage delinquent balances, workout agreements, and trigger AI calling sessions.</p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-white/5 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-zinc-950" />
          <span>Add New Account</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
        <div className="relative">
          <label htmlFor="account-search-input" className="sr-only">Search accounts</label>
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
          <input
            id="account-search-input"
            type="text"
            aria-label="Search by name, account ID, phone"
            placeholder="Search by name, account ID, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
          />
        </div>

        <div>
          <label htmlFor="status-filter-select" className="sr-only">Filter by status</label>
          <select
            id="status-filter-select"
            aria-label="Filter accounts by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-zinc-500"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active Delinquency</option>
            <option value="PROMISE_TO_PAY">Promise to Pay (PTP)</option>
            <option value="INSTALLMENT_PLAN">Installment Plan</option>
            <option value="HARDSHIP_HOLD">Hardship Hold</option>
            <option value="DISPUTED">Disputed</option>
            <option value="SETTLED">Settled in Full</option>
          </select>
        </div>

        <div>
          <label htmlFor="bucket-filter-select" className="sr-only">Filter by aging bucket</label>
          <select
            id="bucket-filter-select"
            aria-label="Filter accounts by aging bucket"
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-zinc-500"
          >
            <option value="ALL">All Aging Buckets</option>
            <option value="30_DPD">30 Days Past Due</option>
            <option value="60_DPD">60 Days Past Due</option>
            <option value="90_DPD">90 Days Past Due</option>
            <option value="120_PLUS_CHARGE_OFF">120+ DPD / Pre-Chargeoff</option>
          </select>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-zinc-400 border-b border-zinc-800 uppercase tracking-wider font-semibold">
              <tr>
                <th className="pb-3 pl-2">Account / Debtor</th>
                <th className="pb-3">Creditor</th>
                <th className="pb-3">Current Balance</th>
                <th className="pb-3">Aging (DPD)</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">Max Settlement</th>
                <th className="pb-3 text-right pr-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
              {accounts.map((acc) => (
                <tr
                  key={acc.id}
                  onClick={() => setSelectedAccount(acc)}
                  className="hover:bg-zinc-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 pl-2">
                    <div className="font-bold text-white text-sm">{acc.name}</div>
                    <div className="text-[11px] text-zinc-400">{acc.id} • {acc.phone}</div>
                  </td>
                  <td className="py-3.5">
                    <div className="text-zinc-200">{acc.originalCreditor}</div>
                    <div className="text-[11px] text-zinc-400">{acc.accountNumber}</div>
                  </td>
                  <td className="py-3.5 font-bold text-white text-sm">
                    ${acc.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5">
                    <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-zinc-800 text-zinc-200 border border-zinc-700">
                      {acc.daysPastDue} DPD
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      acc.status === 'PROMISE_TO_PAY' ? 'bg-zinc-100 text-zinc-950 font-bold' :
                      'bg-zinc-800 text-zinc-300 border border-zinc-700'
                    }`}>
                      {acc.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <span className="text-zinc-300 font-medium">Up to {acc.maxDiscountPercent}% off</span>
                  </td>
                  <td className="py-3.5 text-right pr-2">
                    <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      <Link
                        href={`/dialer?accountId=${acc.id}`}
                        className="inline-flex items-center gap-1.5 bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs px-3 py-1.5 rounded-lg shadow transition-colors"
                      >
                        <PhoneCall className="w-3 h-3 text-zinc-950" />
                        <span>AI Call</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Account Details Slideover */}
      {selectedAccount && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-xl bg-zinc-900 border-l border-zinc-800 h-full overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700">
                  {selectedAccount.id}
                </span>
                <h2 className="text-xl font-bold text-white mt-1">{selectedAccount.name}</h2>
              </div>
              <button
                onClick={() => setSelectedAccount(null)}
                aria-label="Close account details"
                className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Action Bar */}
            <div className="flex gap-3">
              <Link
                href={`/dialer?accountId=${selectedAccount.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-xs py-2.5 rounded-xl shadow-lg shadow-white/5 transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-zinc-950" />
                <span>Launch Live AI Voice Call</span>
              </Link>
            </div>

            {/* Balances & DPD Details */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 uppercase font-semibold">Current Balance</span>
                <div className="text-xl font-bold text-white mt-1">
                  ${selectedAccount.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">Original: ${selectedAccount.originalBalance.toLocaleString()}</div>
              </div>

              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[11px] text-zinc-400 uppercase font-semibold">Days Past Due</span>
                <div className="text-xl font-bold text-zinc-100 mt-1">
                  {selectedAccount.daysPastDue} Days
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">Bucket: {selectedAccount.bucket}</div>
              </div>
            </div>

            {/* Creditor & Contact */}
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2 text-xs">
              <div className="font-semibold text-zinc-200">Account Overview</div>
              <div className="grid grid-cols-2 gap-2 text-zinc-400">
                <div>Original Creditor: <strong className="text-zinc-200">{selectedAccount.originalCreditor}</strong></div>
                <div>Phone: <strong className="text-zinc-200">{selectedAccount.phone}</strong></div>
                <div>Email: <strong className="text-zinc-200">{selectedAccount.email}</strong></div>
                <div>Max Discount: <strong className="text-zinc-200">{selectedAccount.maxDiscountPercent}%</strong></div>
              </div>
            </div>

            {/* Promise to Pay or Installment Plan summary */}
            {selectedAccount.promiseToPay && (
              <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-700 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-zinc-200 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>Scheduled Promise to Pay</span>
                </div>
                <div className="text-white text-sm font-semibold">
                  ${selectedAccount.promiseToPay.amount.toFixed(2)} on {selectedAccount.promiseToPay.date}
                </div>
                <div className="text-zinc-400 text-[11px]">
                  Method: {selectedAccount.promiseToPay.method} • Status: {selectedAccount.promiseToPay.status}
                </div>
              </div>
            )}

            {/* Notes & Activity Log */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
                <span>Account Activity &amp; Voice Logs</span>
                <span className="text-zinc-400">{selectedAccount.notes?.length || 0} entries</span>
              </div>

              <div className="flex gap-2">
                <label htmlFor="quick-note-input" className="sr-only">Add note</label>
                <input
                  id="quick-note-input"
                  type="text"
                  aria-label="Add note to account"
                  placeholder="Add operator note..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAddNote(selectedAccount.id); }}
                  className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                />
                <button
                  onClick={() => handleAddNote(selectedAccount.id)}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-2 rounded-xl text-xs font-semibold transition-colors"
                >
                  Add
                </button>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {selectedAccount.notes?.map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="font-semibold text-zinc-300">{n.author}</span>
                      <span>{n.date}</span>
                    </div>
                    <p className="text-zinc-200">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add New Account Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h2 className="text-base font-bold text-white">Create Debtor Account</h2>
              <button
                onClick={() => setShowNewModal(false)}
                aria-label="Close modal"
                className="text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAccount} className="space-y-3 text-xs">
              <div>
                <label htmlFor="new-acc-name" className="block text-zinc-300 mb-1 font-medium">Debtor Full Name</label>
                <input
                  id="new-acc-name"
                  type="text"
                  required
                  value={newForm.name}
                  onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                  placeholder="e.g. Robert Jackson"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-acc-phone" className="block text-zinc-300 mb-1 font-medium">Phone</label>
                  <input
                    id="new-acc-phone"
                    type="text"
                    required
                    value={newForm.phone}
                    onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
                <div>
                  <label htmlFor="new-acc-email" className="block text-zinc-300 mb-1 font-medium">Email</label>
                  <input
                    id="new-acc-email"
                    type="email"
                    value={newForm.email}
                    onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
                    placeholder="debtor@example.com"
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-acc-balance" className="block text-zinc-300 mb-1 font-medium">Current Balance ($)</label>
                  <input
                    id="new-acc-balance"
                    type="number"
                    required
                    value={newForm.currentBalance}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setNewForm({ ...newForm, currentBalance: val, originalBalance: val });
                    }}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
                <div>
                  <label htmlFor="new-acc-dpd" className="block text-zinc-300 mb-1 font-medium">Days Past Due (DPD)</label>
                  <input
                    id="new-acc-dpd"
                    type="number"
                    required
                    value={newForm.daysPastDue}
                    onChange={(e) => setNewForm({ ...newForm, daysPastDue: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="new-acc-creditor" className="block text-zinc-300 mb-1 font-medium">Original Creditor</label>
                <input
                  id="new-acc-creditor"
                  type="text"
                  required
                  value={newForm.originalCreditor}
                  onChange={(e) => setNewForm({ ...newForm, originalCreditor: e.target.value })}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-white hover:bg-zinc-200 text-zinc-950 rounded-xl font-bold shadow-lg shadow-white/5 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
