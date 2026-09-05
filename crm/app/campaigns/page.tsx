'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Megaphone,
  Play,
  Pause,
  PhoneCall
} from 'lucide-react';
import { Campaign } from '@/lib/types';

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadCampaigns() {
      try {
        const res = await fetch('/api/campaigns');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setCampaigns(data.campaigns || []);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadCampaigns();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleCampaign = async (id: string) => {
    const target = campaigns.find(c => c.id === id);
    if (!target) return;
    const newStatus = target.status === 'RUNNING' ? 'PAUSED' : 'RUNNING';

    // Optimistic UI update
    setCampaigns(campaigns.map(c => (c.id === id ? { ...c, status: newStatus } : c)));

    try {
      const res = await fetch('/api/campaigns', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus })
      });
      if (!res.ok) {
        // Rollback on error
        setCampaigns(campaigns.map(c => (c.id === id ? { ...c, status: target.status } : c)));
      }
    } catch (err) {
      console.error('Failed to update campaign in DB', err);
      setCampaigns(campaigns.map(c => (c.id === id ? { ...c, status: target.status } : c)));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">AI Collection Campaigns</h1>
          <p className="text-sm text-zinc-400">Automate high-volume empathetic voice calling runs segmented by delinquency stage.</p>
        </div>
        <Link
          href="/dialer"
          className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-white/5 transition-colors self-start sm:self-auto"
        >
          <PhoneCall className="w-4 h-4 text-zinc-950" />
          <span>Launch Immediate Call</span>
        </Link>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {campaigns.map((c) => (
          <div key={c.id} className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4 hover:border-zinc-700 transition-colors flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700">
                  {c.id}
                </span>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  c.status === 'RUNNING' ? 'bg-zinc-100 text-zinc-950 font-bold' : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                }`}>
                  {c.status}
                </span>
              </div>

              <h2 className="text-base font-bold text-white">{c.name}</h2>
              <div className="text-xs text-zinc-400">Target: <strong className="text-zinc-200">{c.targetBucket}</strong></div>

              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                  <span className="text-[10px] text-zinc-400 block uppercase font-semibold">Total Accounts</span>
                  <span className="text-sm font-bold text-white">{c.totalAccounts}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                  <span className="text-[10px] text-zinc-400 block uppercase font-semibold">Completed Calls</span>
                  <span className="text-sm font-bold text-white">{c.completedCalls}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                  <span className="text-[10px] text-zinc-400 block uppercase font-semibold">Connect Rate</span>
                  <span className="text-sm font-bold text-zinc-200">{c.connectedRate}%</span>
                </div>
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800">
                  <span className="text-[10px] text-zinc-400 block uppercase font-semibold">PTP Conversion</span>
                  <span className="text-sm font-bold text-white">{c.ptpRate}%</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs flex items-center justify-between">
                <span className="text-zinc-400">Recovered / Promised:</span>
                <span className="text-white font-bold text-sm">${c.recoveredAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                onClick={() => toggleCampaign(c.id)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  c.status === 'RUNNING'
                    ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
                    : 'bg-white hover:bg-zinc-200 text-zinc-950 font-bold shadow'
                }`}
              >
                {c.status === 'RUNNING' ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause Campaign</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-zinc-950" />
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
