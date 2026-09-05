'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  CheckCircle2,
  TrendingUp,
  PhoneCall,
  ShieldCheck,
  Clock,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { Account, CallRecord } from '@/lib/types';

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [metrics, setMetrics] = useState({
    totalOutstanding: 0,
    totalPtp: 0,
    activeCount: 0,
    settledCount: 0,
    ptpCount: 0,
    totalCalls: 0,
    averageCompliance: 100,
    averageDurationSeconds: 0,
    miniMirandaPassRate: 100,
    recoveryRate: 0,
    bucketSummary: [] as Array<{
      id: string;
      label: string;
      count: number;
      amount: number;
      color: string;
      bar: string;
    }>
  });

  useEffect(() => {
    let isMounted = true;
    async function fetchData() {
      try {
        const [accRes, callRes] = await Promise.all([
          fetch('/api/accounts'),
          fetch('/api/calls')
        ]);
        if (accRes.ok && callRes.ok) {
          const accData = await accRes.json();
          const callData = await callRes.json();
          if (isMounted) {
            setAccounts(accData.accounts || []);
            setMetrics(accData.metrics || {});
            setCalls(callData.calls || []);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900/60 p-6 rounded-2xl border border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-zinc-300" /> Autonomous Recovery Engine
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Collection Portfolio &amp; Voice Operations
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Autonomous empathetic voice agents negotiating resolutions, settlements, and promise-to-pays.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dialer"
            className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-sm px-5 py-2.5 rounded-xl shadow-lg shadow-white/5 transition-colors active:scale-95"
          >
            <PhoneCall className="w-4 h-4 animate-pulse text-zinc-950" />
            <span>Open AI Dialer Console</span>
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Active Portfolio</span>
            <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-200 flex items-center justify-center border border-zinc-700">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-3">
            ${metrics.totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-2">
            <span className="text-zinc-200 font-medium">{metrics.activeCount} Active</span> of {accounts.length} Total Accounts
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Promise to Pay (PTP)</span>
            <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-200 flex items-center justify-center border border-zinc-700">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-3">
            ${metrics.totalPtp.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-2">
            <span className="text-zinc-200 font-medium">{metrics.ptpCount} Scheduled</span> ({metrics.recoveryRate}% Recovery Rate)
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">FDCPA Compliance</span>
            <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-200 flex items-center justify-center border border-zinc-700">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-3">{metrics.averageCompliance}%</div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-300 mt-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-zinc-300" /> {metrics.miniMirandaPassRate}% Mini-Miranda Verified
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">AI Voice Sessions</span>
            <div className="w-9 h-9 rounded-xl bg-zinc-800 text-zinc-200 flex items-center justify-center border border-zinc-700">
              <PhoneCall className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white mt-3">{metrics.totalCalls} Calls</div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-2">
            <span className="text-zinc-200 font-medium">Avg duration {formatDuration(metrics.averageDurationSeconds)}</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Delinquency Stage Buckets */}
        <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Delinquency Age (DPD)</h2>
            <span className="text-xs text-zinc-400">Aging breakdown</span>
          </div>

          <div className="space-y-4">
            {(metrics.bucketSummary || []).map((b) => (
              <div key={b.id} className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-300">{b.label}</span>
                  <span className="font-bold text-white">${b.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-full ${b.color} ${b.bar} rounded-full`}></div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{b.count} Accounts</span>
                  <Link href="/accounts" className="text-zinc-300 hover:text-white hover:underline">
                    View queue &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Outreach Queue */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Priority AI Outreach Queue</h2>
              <p className="text-xs text-zinc-400">Accounts scheduled for next automated voice engagement</p>
            </div>
            <Link
              href="/accounts"
              className="text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-1"
            >
              View all ({accounts.length}) <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-zinc-400 border-b border-zinc-800 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="pb-3 pl-1">Debtor</th>
                  <th className="pb-3">Creditor</th>
                  <th className="pb-3">Balance</th>
                  <th className="pb-3">DPD</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right pr-1">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                {accounts.slice(0, 4).map((account) => (
                  <tr key={account.id} className="hover:bg-zinc-800/40 transition-colors">
                    <td className="py-3.5 pl-1">
                      <div className="font-semibold text-white">{account.name}</div>
                      <div className="text-[11px] text-zinc-400">{account.id} • {account.phone}</div>
                    </td>
                    <td className="py-3.5 text-zinc-300">{account.originalCreditor}</td>
                    <td className="py-3.5 font-bold text-white">${account.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded font-semibold text-[11px] bg-zinc-800 text-zinc-200 border border-zinc-700">
                        {account.daysPastDue} DPD
                      </span>
                    </td>
                    <td className="py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        account.status === 'PROMISE_TO_PAY' ? 'bg-zinc-100 text-zinc-950 font-bold' :
                        'bg-zinc-800 text-zinc-300 border border-zinc-700'
                      }`}>
                        {account.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 text-right pr-1">
                      <Link
                        href={`/dialer?accountId=${account.id}`}
                        className="inline-flex items-center gap-1.5 bg-zinc-100 hover:bg-white text-zinc-950 font-bold text-xs px-3 py-1.5 rounded-lg shadow transition-colors"
                      >
                        <PhoneCall className="w-3 h-3 text-zinc-950" />
                        <span>Call</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Call Records Feed */}
      <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Recent AI Call Activity &amp; Dispositions</h2>
            <p className="text-xs text-zinc-400">Live logs from autonomous recovery sessions</p>
          </div>
          <Link href="/history" className="text-xs font-semibold text-zinc-300 hover:text-white">
            View All Call Logs &rarr;
          </Link>
        </div>

        <div className="space-y-3">
          {calls.map((call) => (
            <div key={call.id} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">{call.debtorName}</span>
                  <span className="text-xs text-zinc-400">({call.accountId})</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    call.disposition === 'PROMISE_TO_PAY' ? 'bg-zinc-100 text-zinc-950 font-bold' :
                    'bg-zinc-800 text-zinc-300 border border-zinc-700'
                  }`}>
                    {call.disposition.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] bg-zinc-800 text-zinc-300 border border-zinc-700 px-2 py-0.5 rounded-full font-medium">
                    Sentiment: {call.sentiment}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-1">{call.summary}</p>
              </div>

              <div className="flex items-center gap-4 text-xs text-zinc-400 shrink-0">
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{Math.floor(call.durationSeconds / 60)}m {call.durationSeconds % 60}s</span>
                </div>
                <div className="flex items-center gap-1 text-zinc-200 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-zinc-300" />
                  <span>{call.complianceScore}% Compliant</span>
                </div>
                <Link
                  href="/history"
                  className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                >
                  Inspect Transcript
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
