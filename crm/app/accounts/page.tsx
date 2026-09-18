'use client';

import React, { useState, useMemo, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import useSWR from 'swr';
import {
  Search,
  Filter,
  Plus,
  Users,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  PhoneCall,
  DollarSign,
  ChevronRight,
  X,
  Send,
  Loader2,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { Account, AccountStatus, DpdBucket } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';
import { NewAccountModal } from '@/components/accounts/NewAccountModal';
import { AccountDossierDrawer } from '@/components/accounts/AccountDossierDrawer';

export const ACCOUNT_STATUS_META: Record<
  AccountStatus,
  { label: string; className: string }
> = {
  ACTIVE: {
    label: 'Active Delinquency',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900',
  },
  PROMISE_TO_PAY: {
    label: 'Promise to Pay',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900',
  },
  INSTALLMENT_PLAN: {
    label: 'Installment Plan',
    className:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900',
  },
  SETTLED: {
    label: 'Settled in Full',
    className:
      'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  },
  DISPUTED: {
    label: 'Disputed',
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900',
  },
  HARDSHIP_HOLD: {
    label: 'Hardship Hold',
    className:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900',
  },
  UNREACHABLE: {
    label: 'Unreachable',
    className:
      'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
  },
};

function getPropensityMeta(acc: Account) {
  if (acc.status === 'SETTLED') return { score: 100, label: 'Settled', color: 'text-zinc-500' };
  if (acc.status === 'PROMISE_TO_PAY') return { score: 94, label: '94% High', color: 'text-emerald-500' };
  if (acc.status === 'INSTALLMENT_PLAN') return { score: 88, label: '88% High', color: 'text-emerald-500' };
  if (acc.status === 'DISPUTED') return { score: 26, label: '26% Low', color: 'text-red-500' };
  if (acc.status === 'HARDSHIP_HOLD') return { score: 22, label: '22% Hold', color: 'text-blue-500' };

  if (acc.daysPastDue < 30) return { score: 91, label: '91% High', color: 'text-emerald-500' };
  if (acc.daysPastDue < 60) return { score: 76, label: '76% Med', color: 'text-amber-500' };
  if (acc.daysPastDue < 90) return { score: 54, label: '54% Med', color: 'text-amber-500' };
  return { score: 32, label: '32% Low', color: 'text-zinc-400' };
}

const subscribeNoop = () => () => {};
const returnTrue = () => true;
const returnFalse = () => false;
const EMPTY_ACCOUNTS: Account[] = [];

export default function AccountsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [bucketFilter, setBucketFilter] = useState('ALL');
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // SSR-safe mount detection — avoids useEffect setState flicker
  const mounted = useSyncExternalStore(subscribeNoop, returnTrue, returnFalse);

  // Close drawer on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedAccount(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  let queryUrl = '/api/accounts?';
  if (statusFilter !== 'ALL') queryUrl += `status=${statusFilter}&`;
  if (bucketFilter !== 'ALL') queryUrl += `bucket=${bucketFilter}&`;
  if (searchQuery) queryUrl += `q=${encodeURIComponent(searchQuery)}`;

  const { data, mutate, isLoading } = useSWR<{ accounts: Account[] }>(queryUrl, fetcher, {
    revalidateOnFocus: false,
  });

  const accounts = data?.accounts ?? EMPTY_ACCOUNTS;

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (statusFilter !== 'ALL' && acc.status !== statusFilter) return false;
      if (bucketFilter !== 'ALL' && acc.bucket !== bucketFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          acc.name.toLowerCase().includes(q) ||
          acc.id.toLowerCase().includes(q) ||
          acc.phone.toLowerCase().includes(q) ||
          acc.originalCreditor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [accounts, searchQuery, statusFilter, bucketFilter]);

  const hasActiveFilters = statusFilter !== 'ALL' || bucketFilter !== 'ALL';

  return (
    <div className="space-y-6">
      {/* Search & Top Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            aria-label="Search debtor accounts"
            placeholder="Search debtor accounts by name, account ID, phone, or creditor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-700 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              showFilters
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white'
                : 'bg-white dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filters
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </button>

          <button
            onClick={() => setShowNewModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* Expanded Filter Options */}
      {showFilters && (
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-4 items-center transition-colors">
          <div className="space-y-1">
            <label htmlFor="status-filter" className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
              Account Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 focus:outline-none"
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

          <div className="space-y-1">
            <label htmlFor="bucket-filter" className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
              Aging Bucket
            </label>
            <select
              id="bucket-filter"
              value={bucketFilter}
              onChange={(e) => setBucketFilter(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 focus:outline-none"
            >
              <option value="ALL">All Aging Buckets</option>
              <option value="30_DPD">30 Days Past Due</option>
              <option value="60_DPD">60 Days Past Due</option>
              <option value="90_DPD">90 Days Past Due</option>
              <option value="120_PLUS_CHARGE_OFF">120+ DPD / Charge-off</option>
            </select>
          </div>

          {hasActiveFilters && (
            <div className="flex items-end">
              <button
                onClick={() => {
                  setStatusFilter('ALL');
                  setBucketFilter('ALL');
                }}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline underline-offset-2 cursor-pointer transition-colors"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Debtor Accounts Table */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider font-semibold bg-zinc-50/70 dark:bg-zinc-900/50">
              <tr>
                <th className="py-3.5 pl-5">Account ID</th>
                <th className="py-3.5">Debtor &amp; Contact</th>
                <th className="py-3.5">Original Creditor</th>
                <th className="py-3.5">Current Balance</th>
                <th className="py-3.5">Aging &amp; DPD</th>
                <th className="py-3.5">Status</th>
                <th className="py-3.5">AI Propensity</th>
                <th className="py-3.5 text-right pr-5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 text-zinc-700 dark:text-zinc-300">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center">
                    <Loader2 className="w-6 h-6 text-zinc-400 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center">
                    <Users className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {accounts.length === 0
                        ? 'No accounts found in portfolio ledger.'
                        : 'No accounts match your current filters.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelected = selectedAccount?.id === acc.id;
                  const statusMeta =
                    ACCOUNT_STATUS_META[acc.status] || ACCOUNT_STATUS_META.ACTIVE;
                  const propensity = getPropensityMeta(acc);

                  return (
                    <tr
                      key={acc.id}
                      tabIndex={0}
                      role="button"
                      onClick={() => setSelectedAccount(acc)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedAccount(acc); } }}
                      className={`cursor-pointer transition-colors group ${
                        isSelected
                          ? 'bg-zinc-100 dark:bg-zinc-800/70'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="py-3.5 pl-5">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                          {acc.id}
                        </span>
                      </td>

                      <td className="py-3.5">
                        <div className="font-bold text-zinc-900 dark:text-white text-sm group-hover:underline">
                          {acc.name}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {acc.phone} &bull; {acc.email || 'No email'}
                        </div>
                      </td>

                      <td className="py-3.5 font-medium text-zinc-800 dark:text-zinc-200">
                        {acc.originalCreditor}
                      </td>

                      <td className="py-3.5">
                        <div className="font-bold text-zinc-900 dark:text-white">
                          ${acc.currentBalance.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                          Orig: ${acc.originalBalance.toLocaleString()}
                        </div>
                      </td>

                      <td className="py-3.5">
                        <div className="font-semibold text-zinc-900 dark:text-white">
                          {acc.daysPastDue} Days
                        </div>
                        <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
                          {acc.bucket.replace(/_/g, ' ')}
                        </div>
                      </td>

                      <td className="py-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5">
                        <div className="space-y-1 w-24">
                          <div className={`text-[11px] font-mono font-bold ${propensity.color}`}>
                            {propensity.label}
                          </div>
                          <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-zinc-900 dark:bg-white rounded-full"
                              style={{ width: `${propensity.score}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 text-right pr-5">
                        <div className="flex items-center justify-end">
                          <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-200 transition-colors" />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Side Panel Drawer for Account Dossier */}
      {mounted &&
        selectedAccount &&
        createPortal(
          <AccountDossierDrawer
            account={selectedAccount}
            onClose={() => setSelectedAccount(null)}
            onAccountUpdated={(updated) => {
              setSelectedAccount(updated);
              mutate();
            }}
          />,
          document.body
        )}

      {/* Add New Account Modal */}
      {showNewModal && (
        <NewAccountModal
          onClose={() => setShowNewModal(false)}
          onSuccess={() => mutate()}
        />
      )}
    </div>
  );
}
