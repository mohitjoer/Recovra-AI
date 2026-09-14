import React from 'react';
import { XCircle, CheckCircle2 } from 'lucide-react';

const BEFORE_POINTS = [
  'Siloed account status across spreadsheets and sticky notes',
  'Manual dialing with inconsistent agent follow-up cadences',
  'Rep fatigue leads to forgotten disclosures and compliance exposure',
  'Extended Days Sales Outstanding (DSO) and avoidable write-offs',
];

const AFTER_POINTS = [
  'Real-time portfolio ledger with continuous account context',
  'Autonomous multi-channel follow-up across voice, WhatsApp, and SMS',
  '100% statutory Mini-Miranda and TCPA compliance on every touchpoint',
  'Faster cash collection, structured settlements, and lower recovery overhead',
];

export function WhatChanges() {
  return (
    <section id="comparison" className="py-24 px-6 md:px-12 bg-[#09090b] border-t border-zinc-800/80">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">Operational Contrast</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-tight">
            What changes when ledger, outreach, negotiation, and compliance stop living in separate tools and start moving as one connected flow.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Disconnected / Before */}
          <div className="p-7 md:p-8 rounded-2xl bg-zinc-900/30 border border-zinc-800/80 space-y-5">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-zinc-300">Disconnected tools. Manual handoffs.</h3>
              <p className="text-xs text-zinc-500">Recovery gets stalled between spreadsheets, phone logs, and context gaps.</p>
            </div>
            <ul className="space-y-3 pt-2">
              {BEFORE_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-xs text-zinc-400">
                  <XCircle className="w-4 h-4 text-zinc-600 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Unified / After */}
          <div className="p-7 md:p-8 rounded-2xl bg-zinc-900/60 border border-zinc-700/80 space-y-5 shadow-lg">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">One flow. Full control.</h3>
              <p className="text-xs text-zinc-400">Recovra connects everything so your team recovers balances faster, compliantly.</p>
            </div>
            <ul className="space-y-3 pt-2">
              {AFTER_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-xs text-zinc-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-white shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
