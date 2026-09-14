'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Activity } from 'lucide-react';

const SCENARIOS = {
  ptp: {
    label: 'Promise to Pay',
    metric: 'PTP $300 Scheduled',
    messages: [
      { id: '1', speaker: 'agent', text: 'Hello Marcus, this is Alex with Recovra regarding your account. This is a call to resolve past-due balance of $1,450. How can we work together on this today?' },
      { id: '2', speaker: 'debtor', text: 'I can pay $300 this Friday when my direct deposit clears.' },
      { id: '3', speaker: 'agent', text: 'Understood. I logged a $300 Promise to Pay for Friday. An SMS confirmation link has been sent.' }
    ]
  },
  discount: {
    label: 'Settlement Discount',
    metric: 'Settled $1,160 (-20%)',
    messages: [
      { id: '4', speaker: 'debtor', text: 'Is there any discount if I pay the full balance today?' },
      { id: '5', speaker: 'agent', text: 'Yes, I can authorize a 20% discount today, bringing your total from $1,450 down to $1,160.' },
      { id: '6', speaker: 'debtor', text: 'Great, let us process that payment right now.' }
    ]
  },
  hardship: {
    label: 'Hardship Hold',
    metric: '30-Day Freeze Active',
    messages: [
      { id: '7', speaker: 'debtor', text: 'I had an emergency and cannot make payments this month.' },
      { id: '8', speaker: 'agent', text: 'I am sorry to hear that. I have placed an immediate 30-day hardship hold on your account for review.' }
    ]
  }
} as const;

type Key = keyof typeof SCENARIOS;

export function VoiceDemoSimulator() {
  const [active, setActive] = useState<Key>('ptp');
  const current = SCENARIOS[active];

  return (
    <section id="runtime" className="py-20 px-6 md:px-12 bg-zinc-950 border-t border-zinc-800/80">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">Runtime</p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Inspect autonomous negotiations in real time.
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(SCENARIOS) as Key[]).map((k) => (
            <button
              key={k}
              onClick={() => setActive(k)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                active === k
                  ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                  : 'bg-zinc-900/60 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
              }`}
            >
              {SCENARIOS[k].label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-zinc-900/40 border border-zinc-800/80 overflow-hidden shadow-xl">
          <div className="px-5 py-3 border-b border-zinc-800/80 bg-zinc-950/60 flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2 text-zinc-300 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>LIVE VOICE TURN</span>
            </div>
            <div className="flex items-center gap-2 text-zinc-500 text-[11px]">
              <Activity className="w-3 h-3 text-zinc-500" />
              <span>240ms Latency</span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-3">
            {current.messages.map((m) => {
              const isAgent = m.speaker === 'agent';
              return (
                <div key={m.id} className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'} space-y-1`}>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase">
                    {isAgent ? 'Recovra Agent' : 'Marcus'}
                  </span>
                  <div
                    className={`p-3.5 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                      isAgent
                        ? 'bg-zinc-900 text-zinc-200 border border-zinc-800 rounded-tl-sm'
                        : 'bg-zinc-950 text-zinc-300 border border-zinc-850 rounded-tr-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-5 py-3 border-t border-zinc-800/80 bg-zinc-950/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-zinc-300 text-[11px] font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Outcome: {current.metric}</span>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-white text-xs transition-colors"
            >
              <span>Open Console</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
