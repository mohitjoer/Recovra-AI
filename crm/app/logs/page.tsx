'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  LayoutDashboard,
  Phone,
  Clock,
  Shield,
  ChevronDown,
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
  TrendingUp,
  PhoneOff,
} from 'lucide-react';
import { CallRecord, CallDisposition } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';

type StatusFilter = 'ALL' | CallRecord['status'];
type DispositionFilter = 'ALL' | CallDisposition;

const STATUS_META: Record<CallRecord['status'], { label: string; icon: React.ReactNode; className: string }> = {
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

const SENTIMENT_META: Record<string, { color: string }> = {
  POSITIVE: { color: 'text-emerald-600 dark:text-emerald-400' },
  NEUTRAL: { color: 'text-zinc-500 dark:text-zinc-400' },
  DEFENSIVE: { color: 'text-amber-600 dark:text-amber-400' },
  ANXIOUS: { color: 'text-orange-600 dark:text-orange-400' },
  ANGRY: { color: 'text-red-600 dark:text-red-400' },
};

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return '';
  }
}

export default function LogsPage() {
  const { data, isLoading } = useSWR<{ calls: CallRecord[] }>('/api/calls', fetcher, {
    revalidateOnFocus: false,
  });

  const calls = data?.calls || [];

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [dispositionFilter, setDispositionFilter] = useState<DispositionFilter>('ALL');
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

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

  // Stats
  const totalCalls = calls.length;
  const completedCalls = calls.filter((c) => c.status === 'COMPLETED').length;
  const avgDuration = totalCalls > 0 ? Math.round(calls.reduce((a, c) => a + c.durationSeconds, 0) / totalCalls) : 0;
  const avgCompliance = totalCalls > 0 ? Math.round(calls.reduce((a, c) => a + c.complianceScore, 0) / totalCalls) : 0;
  const totalPromised = calls.reduce((a, c) => a + (c.amountPromised || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Call Logs & Transcripts"
        description="Complete audit trail of all AI voice collection sessions with full transcripts and compliance scores."
        action={
          <Link href="/dashboard">
            <Button variant="default" className="font-bold px-4 py-2.5 rounded-xl shadow-sm">
              <LayoutDashboard className="w-4 h-4 text-zinc-950 dark:text-zinc-950" />
              <span>Back to Dashboard</span>
            </Button>
          </Link>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
            <Phone className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Calls</span>
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">{totalCalls}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Completed</span>
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">{completedCalls}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
            <Clock className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Avg Duration</span>
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">{formatDuration(avgDuration)}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Avg Compliance</span>
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">{avgCompliance}%</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-colors">
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Promised</span>
          </div>
          <div className="text-2xl font-bold text-zinc-900 dark:text-white">
            ${totalPromised.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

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

      {/* Filter Dropdowns */}
      {showFilters && (
        <div className="flex flex-wrap gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="block px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-600"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="FAILED">Failed</option>
              <option value="VOICEMAIL">Voicemail</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Disposition</label>
            <select
              value={dispositionFilter}
              onChange={(e) => setDispositionFilter(e.target.value as DispositionFilter)}
              className="block px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-600"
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

      {/* Call Log List */}
      <div className="space-y-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 space-y-3">
            <PhoneOff className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-600" />
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {calls.length === 0 ? 'No call logs recorded yet.' : 'No calls match your current filters.'}
            </p>
          </div>
        ) : (
          filtered.map((call) => {
            const isExpanded = expandedCallId === call.id;
            const statusMeta = STATUS_META[call.status];
            const sentimentMeta = SENTIMENT_META[call.sentiment] || SENTIMENT_META.NEUTRAL;

            return (
              <div
                key={call.id}
                className="rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-all hover:border-zinc-300 dark:hover:border-zinc-700"
              >
                {/* Call Row Header */}
                <button
                  onClick={() => setExpandedCallId(isExpanded ? null : call.id)}
                  className="w-full px-5 py-4 flex items-center gap-4 cursor-pointer text-left"
                >
                  {/* Expand Chevron */}
                  <div className="shrink-0 text-zinc-400 dark:text-zinc-500">
                    {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </div>

                  {/* Call ID & Time */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 font-mono">
                        {call.id}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${statusMeta.className}`}>
                        {statusMeta.icon}
                        {statusMeta.label}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-white">{call.debtorName}</span>
                      <span className="text-xs text-zinc-400 dark:text-zinc-500">Acct: {call.accountId}</span>
                    </div>
                  </div>

                  {/* Metrics */}
                  <div className="hidden md:flex items-center gap-4 shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-semibold text-zinc-400 dark:text-zinc-500">Date</div>
                      <div className="font-medium text-zinc-700 dark:text-zinc-300">{formatDate(call.startTime)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-semibold text-zinc-400 dark:text-zinc-500">Time</div>
                      <div className="font-medium text-zinc-700 dark:text-zinc-300">{formatTime(call.startTime)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-semibold text-zinc-400 dark:text-zinc-500">Duration</div>
                      <div className="font-medium text-zinc-700 dark:text-zinc-300">{formatDuration(call.durationSeconds)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-semibold text-zinc-400 dark:text-zinc-500">Compliance</div>
                      <div className={`font-bold ${call.complianceScore >= 90 ? 'text-emerald-600 dark:text-emerald-400' : call.complianceScore >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                        {call.complianceScore}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-semibold text-zinc-400 dark:text-zinc-500">Sentiment</div>
                      <div className={`font-bold capitalize ${sentimentMeta.color}`}>
                        {call.sentiment.toLowerCase()}
                      </div>
                    </div>
                  </div>
                </button>

                {/* Expanded Detail Panel */}
                {isExpanded && (
                  <div className="px-5 pb-5 space-y-4 border-t border-zinc-100 dark:border-zinc-800 animate-in fade-in slide-in-from-top-1 duration-200">
                    {/* Mobile-visible metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 md:hidden">
                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Duration</span>
                        <span className="font-bold text-zinc-900 dark:text-white">{formatDuration(call.durationSeconds)}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Compliance</span>
                        <span className="font-bold text-zinc-900 dark:text-white">{call.complianceScore}%</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Sentiment</span>
                        <span className={`font-bold capitalize ${sentimentMeta.color}`}>{call.sentiment.toLowerCase()}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Date</span>
                        <span className="font-bold text-zinc-900 dark:text-white">{formatDate(call.startTime)}</span>
                      </div>
                    </div>

                    {/* Disposition & Financial Details */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 md:pt-4">
                      <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Disposition</span>
                        <span className="font-bold text-zinc-900 dark:text-white mt-0.5 block">
                          {call.disposition.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Mini-Miranda</span>
                        <span className={`font-bold mt-0.5 block ${call.miniMirandaPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {call.miniMirandaPassed ? '✓ Passed' : '✗ Failed'}
                        </span>
                      </div>
                      {call.amountPromised !== undefined && call.amountPromised > 0 && (
                        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                          <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Amount Promised</span>
                          <span className="font-bold text-zinc-900 dark:text-white mt-0.5 block">
                            ${call.amountPromised.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      )}
                      {call.promisedDate && (
                        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                          <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Promised Date</span>
                          <span className="font-bold text-zinc-900 dark:text-white mt-0.5 block">{call.promisedDate}</span>
                        </div>
                      )}
                    </div>

                    {/* AI Summary */}
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <FileText className="w-3 h-3 text-zinc-400" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Call Summary</span>
                      </div>
                      <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{call.summary}</p>
                    </div>

                    {/* Transcript */}
                    {call.transcript && call.transcript.length > 0 ? (
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 overflow-hidden">
                        <div className="px-4 py-2.5 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
                          <MessageSquareText className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                            Voice Transcript — {call.transcript.length} messages
                          </span>
                        </div>
                        <div className="max-h-80 overflow-y-auto p-4 space-y-3">
                          {call.transcript.map((t) => (
                            <div key={t.id} className="text-xs space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className={`font-bold ${
                                  t.speaker === 'agent'
                                    ? 'text-zinc-900 dark:text-white'
                                    : t.speaker === 'system'
                                    ? 'text-zinc-400 dark:text-zinc-500 italic'
                                    : 'text-zinc-600 dark:text-zinc-300'
                                }`}>
                                  {t.speaker === 'agent' ? 'Recovra Specialist' : t.speaker === 'system' ? 'System' : call.debtorName}
                                </span>
                                <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">{t.timestamp}</span>
                                {t.sentiment && (
                                  <span className={`text-[9px] uppercase font-bold ${
                                    SENTIMENT_META[t.sentiment.toUpperCase()]?.color || 'text-zinc-400'
                                  }`}>
                                    {t.sentiment}
                                  </span>
                                )}
                              </div>
                              <p className="text-zinc-600 dark:text-zinc-300 pl-3 border-l-2 border-zinc-200 dark:border-zinc-700 leading-relaxed">
                                {t.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-center">
                        <AlertTriangle className="w-5 h-5 mx-auto text-zinc-300 dark:text-zinc-600 mb-2" />
                        <p className="text-xs text-zinc-400 dark:text-zinc-500">No transcript available for this call.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Result Count */}
      {!isLoading && calls.length > 0 && (
        <div className="text-center text-xs text-zinc-400 dark:text-zinc-500 py-2">
          Showing {filtered.length} of {calls.length} call{calls.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}
