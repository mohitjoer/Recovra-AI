'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { Search, Plus } from 'lucide-react';
import { Account } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';
import { PageHeader } from '@/components/layout/PageHeader';
import { AccountsTable } from '@/components/accounts/AccountsTable';
import { AccountDetailModal } from '@/components/accounts/AccountDetailModal';
import { NewAccountModal } from '@/components/accounts/NewAccountModal';
import { Button } from '@/components/ui/button';

export default function AccountsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [bucketFilter, setBucketFilter] = useState('ALL');
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // Construct query string
  let queryUrl = '/api/accounts?';
  if (statusFilter !== 'ALL') queryUrl += `status=${statusFilter}&`;
  if (bucketFilter !== 'ALL') queryUrl += `bucket=${bucketFilter}&`;
  if (searchQuery) queryUrl += `q=${encodeURIComponent(searchQuery)}`;

  const { data, mutate } = useSWR<{ accounts: Account[] }>(queryUrl, fetcher, {
    revalidateOnFocus: false,
  });

  const accounts = data?.accounts || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Debtor Portfolio Accounts"
        description="Manage delinquent balances, workout agreements, and trigger AI calling sessions."
        action={
          <Button
            onClick={() => setShowNewModal(true)}
            variant="default"
            className="font-bold px-4 py-2.5 rounded-xl shadow-sm"
          >
            <Plus className="w-4 h-4 text-zinc-950 dark:text-zinc-950" />
            <span>Add New Account</span>
          </Button>
        }
      />

      {/* Filters & Search */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-colors">
        <div className="relative">
          <label htmlFor="account-search-input" className="sr-only">
            Search accounts
          </label>
          <Search className="w-4 h-4 text-zinc-400 dark:text-zinc-400 absolute left-3.5 top-3" />
          <input
            id="account-search-input"
            type="text"
            aria-label="Search by name, account ID, phone"
            placeholder="Search by name, account ID, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
          />
        </div>

        <div>
          <label htmlFor="status-filter-select" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter-select"
            aria-label="Filter accounts by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-800 dark:text-zinc-300 focus:outline-none focus:border-zinc-500 transition-colors"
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
          <label htmlFor="bucket-filter-select" className="sr-only">
            Filter by aging bucket
          </label>
          <select
            id="bucket-filter-select"
            aria-label="Filter accounts by aging bucket"
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-800 dark:text-zinc-300 focus:outline-none focus:border-zinc-500 transition-colors"
          >
            <option value="ALL">All Aging Buckets</option>
            <option value="CURRENT">Current (0-29 DPD)</option>
            <option value="30_DPD">30 Days Past Due</option>
            <option value="60_DPD">60 Days Past Due</option>
            <option value="90_DPD">90 Days Past Due</option>
            <option value="120_PLUS_CHARGE_OFF">120+ DPD / Pre-Chargeoff</option>
          </select>
        </div>
      </div>

      {/* Accounts Table */}
      <AccountsTable accounts={accounts} onSelectAccount={(acc) => setSelectedAccount(acc)} />

      {/* Account Detail Drawer/Modal */}
      {selectedAccount && (
        <AccountDetailModal
          account={selectedAccount}
          onClose={() => setSelectedAccount(null)}
          onAccountUpdated={(updated) => {
            setSelectedAccount(updated);
            mutate();
          }}
        />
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
