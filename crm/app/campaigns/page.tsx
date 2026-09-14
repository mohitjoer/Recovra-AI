'use client';

import React from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { Play, Pause, LayoutDashboard } from 'lucide-react';
import { Campaign } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';

export default function CampaignsPage() {
  const { data, mutate } = useSWR<{ campaigns: Campaign[] }>('/api/campaigns', fetcher, {
    revalidateOnFocus: false,
  });

  const campaigns = data?.campaigns || [];

  const toggleCampaign = async (id: string) => {
    const target = campaigns.find((c) => c.id === id);
    if (!target) return;
    const newStatus = target.status === 'RUNNING' ? 'PAUSED' : 'RUNNING';

    // Optimistic UI update
    const updated = campaigns.map((c) => (c.id === id ? { ...c, status: newStatus as 'RUNNING' | 'PAUSED' } : c));
    mutate({ campaigns: updated }, false);

    try {
      const res = await fetch('/api/campaigns', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (!res.ok) {
        mutate();
      }
    } catch (err) {
      console.error('Failed to update campaign in DB', err);
      mutate();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Collection Campaigns"
        description="Automate high-volume empathetic voice calling runs segmented by delinquency stage."
        action={
          <Link href="/dashboard">
            <Button variant="default" className="font-bold px-4 py-2.5 rounded-xl shadow-sm">
              <LayoutDashboard className="w-4 h-4 text-zinc-950 dark:text-zinc-950" />
              <span>Back to Dashboard</span>
            </Button>
          </Link>
        }
      />

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {campaigns.map((c) => (
          <div
            key={c.id}
            className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4 hover:border-zinc-400 dark:hover:border-zinc-700 transition-colors flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700">
                  {c.id}
                </span>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    c.status === 'RUNNING'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-bold'
                      : 'bg-zinc-100 text-zinc-600 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                  }`}
                >
                  {c.status}
                </span>
              </div>

              <h2 className="text-base font-bold text-zinc-900 dark:text-white">{c.name}</h2>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Target: <strong className="text-zinc-800 dark:text-zinc-200">{c.targetBucket}</strong>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 transition-colors">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block uppercase font-semibold">Total Accounts</span>
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">{c.totalAccounts}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 transition-colors">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block uppercase font-semibold">Completed Calls</span>
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">{c.completedCalls}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 transition-colors">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block uppercase font-semibold">Connect Rate</span>
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200">{c.connectedRate}%</span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 transition-colors">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block uppercase font-semibold">PTP Conversion</span>
                  <span className="text-sm font-bold text-zinc-900 dark:text-white">{c.ptpRate}%</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs flex items-center justify-between transition-colors">
                <span className="text-zinc-500 dark:text-zinc-400">Recovered / Promised:</span>
                <span className="text-zinc-900 dark:text-white font-bold text-sm">
                  ${c.recoveredAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => toggleCampaign(c.id)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  c.status === 'RUNNING'
                    ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 font-bold shadow'
                }`}
              >
                {c.status === 'RUNNING' ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause Campaign</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-white dark:text-zinc-950" />
                    <span>Resume Auto-Dialer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
