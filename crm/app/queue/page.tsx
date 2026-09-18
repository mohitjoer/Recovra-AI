'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import useSWR, { mutate } from 'swr';
import {
  Clock,
  PhoneCall,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Loader2,
  PhoneForwarded,
  Settings,
  RefreshCw,
  PhoneOff,
  ChevronRight,
  X,
  RotateCcw,
  ShieldCheck,
  Calendar,
  DollarSign,
  Voicemail,
} from 'lucide-react';
import { QueuedCall, QueueSettings, QueuedCallStatus } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';

interface QueueApiResponse {
  settings: QueueSettings;
  queuedCalls: QueuedCall[];
}

type StatusFilter = 'ALL' | QueuedCallStatus;

const QUEUE_STATUS_META: Record<
  QueuedCallStatus,
  { label: string; icon: React.ReactNode; className: string }
> = {
  DUE: {
    label: 'Due for Reattempt',
    icon: <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />,
    className:
      'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  QUEUED: {
    label: 'Scheduled',
    icon: <Clock className="w-3 h-3" />,
    className:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900',
  },
  IN_PROGRESS: {
    label: 'Dialing...',
    icon: <Loader2 className="w-3 h-3 animate-spin" />,
    className:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900',
  },
  COMPLETED: {
    label: 'Resolved',
    icon: <CheckCircle2 className="w-3 h-3" />,
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900',
  },
  CANCELLED: {
    label: 'Cancelled',
    icon: <XCircle className="w-3 h-3" />,
    className:
      'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
  },
  EXHAUSTED: {
    label: 'Max Retries Reached',
    icon: <PhoneOff className="w-3 h-3" />,
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900',
  },
};

function formatRelativeTime(isoString: string): string {
  try {
    const target = new Date(isoString).getTime();
    const diffMs = target - Date.now();
    const diffMins = Math.round(diffMs / (60 * 1000));

    if (diffMins <= 0) return 'Due now';
    if (diffMins < 60) return `in ${diffMins} min${diffMins === 1 ? '' : 's'}`;
    const diffHours = Math.round(diffMins / 60);
    if (diffHours < 24) return `in ${diffHours} hour${diffHours === 1 ? '' : 's'}`;
    const diffDays = Math.round(diffHours / 24);
    return `in ${diffDays} day${diffDays === 1 ? '' : 's'}`;
  } catch {
    return isoString;
  }
}

function formatDateOnly(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

function formatTimeOnly(isoString: string): string {
  try {
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

export default function QueuedCallsPage() {
  const { data, isLoading, isValidating } = useSWR<QueueApiResponse>('/api/queue', fetcher, {
    refreshInterval: 10000,
    revalidateOnFocus: true,
  });

  const queuedCalls = data?.queuedCalls || [];
  const settings = data?.settings;

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [selectedCall, setSelectedCall] = useState<QueuedCall | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close side panel on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCall(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filteredCalls = useMemo(() => {
    return queuedCalls.filter((call) => {
      if (statusFilter !== 'ALL' && call.status !== statusFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          call.debtorName.toLowerCase().includes(q) ||
          call.phoneNumber.toLowerCase().includes(q) ||
          call.accountId.toLowerCase().includes(q) ||
          call.originalCreditor.toLowerCase().includes(q) ||
          call.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [queuedCalls, searchQuery, statusFilter]);

  const handleReattemptNow = async (call: QueuedCall, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActionLoadingId(call.id);
    try {
      const res = await fetch('/api/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reattempt_now', id: call.id }),
      });

      if (!res.ok) throw new Error('Failed to initiate reattempt');

      // Dispatch outbound call attempt
      await fetch('/api/calls/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: call.accountId,
          phoneNumber: call.phoneNumber,
        }),
      }).catch(() => {});

      setSuccessMessage(`Reattempt initiated for ${call.debtorName}.`);
      mutate('/api/queue');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Could not reattempt call');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelCall = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActionLoadingId(id);
    try {
      const res = await fetch('/api/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel', id }),
      });
      if (res.ok) {
        mutate('/api/queue');
        if (selectedCall?.id === id) {
          setSelectedCall(null);
        }
      }
    } catch {
      // ignore
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Controls: Search Bar & Actions */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search queued calls by debtor name, phone, creditor, or account ID..."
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
            {statusFilter !== 'ALL' && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </button>

          <Link href="/settings">
            <button
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer shadow-sm"
              title="Configure Reattempt Policy"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Policy</span>
            </button>
          </Link>

          <button
            onClick={() => mutate('/api/queue')}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors cursor-pointer shadow-sm"
            title="Refresh Queue"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isValidating ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Expanded Filter Options */}
      {showFilters && (
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-4 items-center transition-colors">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">
              Queue Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="text-xs px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 focus:outline-none"
            >
              <option value="ALL">All Queue Statuses</option>
              <option value="DUE">Due for Reattempt</option>
              <option value="QUEUED">Scheduled</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Resolved</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="EXHAUSTED">Max Retries Reached</option>
            </select>
          </div>

          {statusFilter !== 'ALL' && (
            <div className="flex items-end">
              <button
                onClick={() => setStatusFilter('ALL')}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline underline-offset-2 cursor-pointer transition-colors"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          {successMessage}
        </div>
      )}

      {/* Queued Calls Table */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider font-semibold bg-zinc-50/70 dark:bg-zinc-900/50">
              <tr>
                <th className="py-3.5 pl-5">Queue ID</th>
                <th className="py-3.5">Debtor &amp; Account</th>
                <th className="py-3.5">Phone Number</th>
                <th className="py-3.5">Creditor &amp; Balance</th>
                <th className="py-3.5">Status</th>
                <th className="py-3.5">Retry Progress</th>
                <th className="py-3.5">Next Attempt</th>
                <th className="py-3.5 text-right pr-5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 text-zinc-700 dark:text-zinc-300">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center">
                    <Loader2 className="w-6 h-6 text-zinc-400 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : filteredCalls.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center">
                    <PhoneOff className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {queuedCalls.length === 0
                        ? 'No queued calls pending reattempt.'
                        : 'No queued calls match your current filters.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCalls.map((call) => {
                  const isSelected = selectedCall?.id === call.id;
                  const isDue =
                    call.status === 'DUE' ||
                    (call.status === 'QUEUED' && new Date(call.nextAttemptAt).getTime() <= Date.now());
                  const statusKey: QueuedCallStatus = isDue && call.status === 'QUEUED' ? 'DUE' : call.status;
                  const statusMeta = QUEUE_STATUS_META[statusKey] || QUEUE_STATUS_META.QUEUED;
                  const isActing = actionLoadingId === call.id;
                  const progressPct = Math.min(
                    100,
                    Math.round((call.attemptCount / (call.maxAttempts || 3)) * 100)
                  );

                  return (
                    <tr
                      key={call.id}
                      onClick={() => setSelectedCall(call)}
                      className={`cursor-pointer transition-colors group ${
                        isSelected
                          ? 'bg-zinc-100 dark:bg-zinc-800/70'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="py-3.5 pl-5">
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300">
                          {call.id}
                        </span>
                      </td>

                      <td className="py-3.5">
                        <div className="font-bold text-zinc-900 dark:text-white text-sm group-hover:underline">
                          {call.debtorName}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Acct: {call.accountId}
                        </div>
                      </td>

                      <td className="py-3.5 font-mono text-zinc-800 dark:text-zinc-200">
                        {call.phoneNumber}
                      </td>

                      <td className="py-3.5">
                        <div className="font-bold text-zinc-900 dark:text-white">
                          ${call.currentBalance.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {call.originalCreditor}
                        </div>
                      </td>

                      <td className="py-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1.5 ${statusMeta.className}`}
                        >
                          {statusMeta.icon}
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="py-3.5">
                        <div className="space-y-1 w-24">
                          <div className="text-[11px] font-semibold text-zinc-900 dark:text-white font-mono">
                            {call.attemptCount} / {call.maxAttempts || 3} tries
                          </div>
                          <div className="w-full h-1 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-zinc-900 dark:bg-white rounded-full transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5">
                        <div className="font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-zinc-400" />
                          <span>{formatRelativeTime(call.nextAttemptAt)}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                          {formatTimeOnly(call.nextAttemptAt)}
                        </div>
                      </td>

                      <td className="py-3.5 text-right pr-5">
                        <div className="flex items-center justify-end gap-2">
                          {call.status !== 'COMPLETED' && call.status !== 'CANCELLED' && (
                            <button
                              disabled={isActing}
                              onClick={(e) => handleReattemptNow(call, e)}
                              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isActing ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <PhoneCall className="w-3 h-3" />
                              )}
                              <span>Reattempt</span>
                            </button>
                          )}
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

      {/* Side Panel Drawer for Queued Call Inspection */}
      {mounted &&
        createPortal(
          selectedCall ? (
            <div className="fixed inset-0 z-[100] flex justify-end m-0 p-0">
              {/* Backdrop */}
              <div
                onClick={() => setSelectedCall(null)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
              />

              {/* Drawer Container */}
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Queue Details - ${selectedCall.debtorName}`}
                className="relative z-[101] w-full max-w-xl md:max-w-2xl bg-white dark:bg-[#09090b] border-l border-zinc-200 dark:border-[#1e1e22] shadow-2xl flex flex-col h-full max-h-screen overflow-hidden animate-in slide-in-from-right duration-200 m-0 p-0"
              >
                {/* Drawer Header */}
                <div className="p-6 border-b border-zinc-200 dark:border-[#1e1e22] flex items-center justify-between shrink-0 bg-zinc-50/50 dark:bg-[#0c0c0e]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
                        {selectedCall.id}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                          (QUEUE_STATUS_META[selectedCall.status] || QUEUE_STATUS_META.QUEUED).className
                        }`}
                      >
                        {(QUEUE_STATUS_META[selectedCall.status] || QUEUE_STATUS_META.QUEUED).icon}
                        {(QUEUE_STATUS_META[selectedCall.status] || QUEUE_STATUS_META.QUEUED).label}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-white truncate">
                      {selectedCall.debtorName}
                    </h2>
                  </div>

                  <button
                    onClick={() => setSelectedCall(null)}
                    aria-label="Close panel"
                    className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-xl hover:bg-zinc-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Drawer Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Inline Metadata Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 px-4 rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Phone</span>
                      <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                        {selectedCall.phoneNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Account</span>
                      <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                        {selectedCall.accountId}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Balance</span>
                      <span className="font-bold text-zinc-900 dark:text-white">
                        ${selectedCall.currentBalance.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block">Creditor</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate block">
                        {selectedCall.originalCreditor}
                      </span>
                    </div>
                  </div>

                  {/* Retry Schedule & Progress */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Retry Cadence &amp; Policy
                    </h3>
                    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-600 dark:text-zinc-400">Reattempt Gap:</span>
                        <span className="font-bold text-zinc-900 dark:text-white">
                          {settings?.reattemptIntervalMinutes || 60} minutes
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-600 dark:text-zinc-400">Next Reattempt At:</span>
                        <span className="font-mono font-bold text-zinc-900 dark:text-white">
                          {formatDateOnly(selectedCall.nextAttemptAt)} at{' '}
                          {formatTimeOnly(selectedCall.nextAttemptAt)} (
                          {formatRelativeTime(selectedCall.nextAttemptAt)})
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-600 dark:text-zinc-400">Retry Attempts:</span>
                        <span className="font-mono font-bold text-zinc-900 dark:text-white">
                          {selectedCall.attemptCount} of {selectedCall.maxAttempts || 3} max allowed
                        </span>
                      </div>
                      <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-zinc-900 dark:bg-white rounded-full transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (selectedCall.attemptCount / (selectedCall.maxAttempts || 3)) * 100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Previous Attempt Summary */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Previous Attempt Audit
                    </h3>
                    <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-600 dark:text-zinc-400">Last Dialed:</span>
                        <span className="text-zinc-800 dark:text-zinc-200 font-medium">
                          {formatDateOnly(selectedCall.lastAttemptAt)} at{' '}
                          {formatTimeOnly(selectedCall.lastAttemptAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-600 dark:text-zinc-400">Disposition:</span>
                        <span className="font-bold text-zinc-900 dark:text-white uppercase tracking-wider text-[10px] px-2 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700">
                          {selectedCall.lastDisposition === 'VOICEMAIL' ? 'Voicemail' : 'No Answer'}
                        </span>
                      </div>
                      {selectedCall.notes && (
                        <p className="text-zinc-600 dark:text-zinc-400 text-xs pt-1 border-t border-zinc-200 dark:border-zinc-800">
                          {selectedCall.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Drawer Footer Actions */}
                <div className="p-4 border-t border-zinc-200 dark:border-[#1e1e22] flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#09090b]">
                  {selectedCall.status !== 'CANCELLED' && selectedCall.status !== 'COMPLETED' ? (
                    <button
                      disabled={actionLoadingId === selectedCall.id}
                      onClick={() => handleCancelCall(selectedCall.id)}
                      className="px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel Reattempts
                    </button>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedCall(null)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Close
                    </button>

                    {selectedCall.status !== 'COMPLETED' && selectedCall.status !== 'CANCELLED' && (
                      <button
                        disabled={actionLoadingId === selectedCall.id}
                        onClick={() => handleReattemptNow(selectedCall)}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                      >
                        {actionLoadingId === selectedCall.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5" />
                        )}
                        <span>Reattempt Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : null,
          document.body
        )}
    </div>
  );
}
