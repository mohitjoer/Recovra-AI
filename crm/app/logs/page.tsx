'use client';

import React, { useState, useMemo, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import useSWR from 'swr';
import {
  Clock,
  ChevronRight,
  Search,
  Filter,
  MessageSquareText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Voicemail,
  Loader2,
  FileText,
  PhoneOff,
  X,
} from 'lucide-react';
import { CallRecord, CallDisposition } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';
import { CallDetailDrawer } from '@/components/history/CallDetailDrawer';

type StatusFilter = 'ALL' | CallRecord['status'];
type DispositionFilter = 'ALL' | CallDisposition;

export const STATUS_META: Record<CallRecord['status'], { label: string; icon: React.ReactNode; className: string }> = {
  COMPLETED: {
    label: 'Completed',
    icon: <CheckCircle2 className="w-3 h-3" />,
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    icon: <Loader2 className="w-3 h-3 animate-spin" />,
    className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900',
  },
  FAILED: {
    label: 'Failed',
    icon: <XCircle className="w-3 h-3" />,
    className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900',
  },
  VOICEMAIL: {
    label: 'Voicemail',
    icon: <Voicemail className="w-3 h-3" />,
    className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900',
  },
};

export const SENTIMENT_META: Record<string, { color: string }> = {
  POSITIVE: { color: 'text-emerald-600 dark:text-emerald-400' },
  NEUTRAL: { color: 'text-zinc-500 dark:text-zinc-400' },
  DEFENSIVE: { color: 'text-amber-600 dark:text-amber-400' },
  ANXIOUS: { color: 'text-orange-600 dark:text-orange-400' },
  ANGRY: { color: 'text-red-600 dark:text-red-400' },
};

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

export function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return '';
  }
}

const subscribeNoop = () => () => {};
const returnTrue = () => true;
const returnFalse = () => false;

export default function LogsPage() {
  const { data, isLoading } = useSWR<{ calls: CallRecord[] }>('/api/calls', fetcher, {
    revalidateOnFocus: false,
  });

  const calls = data?.calls || [];

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [dispositionFilter, setDispositionFilter] = useState<DispositionFilter>('ALL');
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // SSR-safe mount detection — avoids useEffect setState flicker
  const mounted = useSyncExternalStore(subscribeNoop, returnTrue, returnFalse);

  // Close side panel with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCall(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const filtered = useMemo(() => {
    return calls.filter((call) => {
      if (statusFilter !== 'ALL' && call.status !== statusFilter) return false;
      if (dispositionFilter !== 'ALL' && call.disposition !== dispositionFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          call.debtorName.toLowerCase().includes(q) ||
          call.accountId.toLowerCase().includes(q) ||
          call.id.toLowerCase().includes(q) ||
          call.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [calls, searchQuery, statusFilter, dispositionFilter]);

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by name, account ID, call ID, or summary..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-700 transition-colors"
          />
        </div>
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
          {(statusFilter !== 'ALL' || dispositionFilter !== 'ALL') && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          )}
        </button>
      </div>

      {/* Expanded Filter Options */}
      {showFilters && (
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 flex flex-wrap gap-4 items-center">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="text-xs px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="FAILED">Failed</option>
              <option value="VOICEMAIL">Voicemail</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-zinc-400 tracking-wider block">Disposition</label>
            <select
              value={dispositionFilter}
              onChange={(e) => setDispositionFilter(e.target.value as DispositionFilter)}
              className="text-xs px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 focus:outline-none"
            >
              <option value="ALL">All Dispositions</option>
              <option value="PROMISE_TO_PAY">Promise to Pay</option>
              <option value="SETTLEMENT_OFFERED">Settlement Offered</option>
              <option value="PAYMENT_PLAN">Payment Plan</option>
              <option value="DISPUTE_RAISED">Dispute Raised</option>
              <option value="HARDSHIP">Hardship</option>
              <option value="CALL_BACK">Call Back</option>
              <option value="REFUSAL">Refusal</option>
              <option value="NO_ANSWER">No Answer</option>
              <option value="VOICEMAIL">Voicemail</option>
            </select>
          </div>
          {(statusFilter !== 'ALL' || dispositionFilter !== 'ALL') && (
            <div className="flex items-end">
              <button
                onClick={() => { setStatusFilter('ALL'); setDispositionFilter('ALL'); }}
                className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 underline underline-offset-2 cursor-pointer transition-colors"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Call Logs Table */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-zinc-500 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider font-semibold bg-zinc-50/70 dark:bg-zinc-900/50">
              <tr>
                <th className="py-3.5 pl-5">Call ID</th>
                <th className="py-3.5">Debtor & Account</th>
                <th className="py-3.5">Date & Time</th>
                <th className="py-3.5">Duration</th>
                <th className="py-3.5">Status</th>
                <th className="py-3.5">Disposition</th>
                <th className="py-3.5">Compliance</th>
                <th className="py-3.5">Sentiment</th>
                <th className="py-3.5 text-right pr-5">Transcript</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 text-zinc-700 dark:text-zinc-300">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-20 text-center">
                    <Loader2 className="w-6 h-6 text-zinc-400 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-20 text-center">
                    <PhoneOff className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      {calls.length === 0 ? 'No call logs recorded yet.' : 'No calls match your current filters.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((call) => {
                  const isSelected = selectedCall?.id === call.id;
                  const statusMeta = STATUS_META[call.status];
                  const sentimentMeta = SENTIMENT_META[call.sentiment] || SENTIMENT_META.NEUTRAL;

                  return (
                    <tr
                      key={call.id}
                      tabIndex={0}
                      role="button"
                      onClick={() => setSelectedCall(call)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedCall(call); } }}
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
                      <td className="py-3.5">
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">{formatDate(call.startTime)}</div>
                        <div className="text-[11px] text-zinc-400 dark:text-zinc-500">{formatTime(call.startTime)}</div>
                      </td>
                      <td className="py-3.5 font-medium text-zinc-700 dark:text-zinc-300">
                        {formatDuration(call.durationSeconds)}
                      </td>
                      <td className="py-3.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${statusMeta.className}`}>
                          {statusMeta.icon}
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span className="font-semibold text-xs text-zinc-800 dark:text-zinc-200">
                          {call.disposition.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span className={`font-bold text-xs ${call.complianceScore >= 90 ? 'text-emerald-600 dark:text-emerald-400' : call.complianceScore >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                          {call.complianceScore}%
                        </span>
                      </td>
                      <td className="py-3.5">
                        <span className={`font-semibold capitalize text-xs ${sentimentMeta.color}`}>
                          {call.sentiment.toLowerCase()}
                        </span>
                      </td>
                      <td className="py-3.5 text-right pr-5">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-white">
                          View
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Result Count */}
      {!isLoading && calls.length > 0 && (
        <div className="text-center text-xs text-zinc-400 dark:text-zinc-500 py-2">
          Showing {filtered.length} of {calls.length} call{calls.length !== 1 ? 's' : ''}
        </div>
      )}

      {/* Slide-Over Side Panel for Call Detail & Transcript via Portal */}
      {mounted && selectedCall && createPortal(
        <CallDetailDrawer
          call={selectedCall}
          onClose={() => setSelectedCall(null)}
        />,
        document.body
      )}
    </div>
  );
}
