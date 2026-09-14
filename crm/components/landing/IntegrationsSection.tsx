'use client';

import React from 'react';
import { Layers, ArrowUpRight } from 'lucide-react';

export interface IntegrationsSectionProps {
  onOpenDemoModal?: () => void;
}

const CATEGORIES = [
  {
    name: 'Billing & Accounting',
    tools: ['Stripe', 'QuickBooks', 'Xero', 'NetSuite', 'Razorpay', 'Zoho Books'],
    description: 'Sync outstanding balances, credit memos, and payment link receipts in real time.',
  },
  {
    name: 'Telephony & Voice',
    tools: ['Twilio', 'LiveKit WebRTC', 'Telnyx', 'SIP Trunking', 'Plivo'],
    description: 'Ultra-low latency bidirectional audio streams with dynamic localized caller IDs.',
  },
  {
    name: 'CRM & Data Systems',
    tools: ['Salesforce', 'HubSpot', 'Zoho CRM', 'MongoDB Atlas', 'CSV / S3'],
    description: 'Stream call dispositions, promise-to-pay logs, and audio recordings into your record of truth.',
  },
];

export function IntegrationsSection({ onOpenDemoModal }: IntegrationsSectionProps) {
  return (
    <section id="integrations" className="py-24 px-6 md:px-12 bg-[#09090b] border-t border-zinc-800/80">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">Integrations</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-tight">
            Connects with your billing, telephony, and CRM stack.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Recovra is designed to fit existing financial infrastructure without requiring rip-and-replace migrations.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              className="p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800/80 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{cat.name}</h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{cat.description}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-zinc-800/60">
                {cat.tools.map((tool) => (
                  <span
                    key={tool}
                    className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-300"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-5 rounded-2xl bg-zinc-900/30 border border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <span>Need a bespoke billing connector or enterprise custom webhook integration?</span>
          <button
            onClick={onOpenDemoModal}
            className="inline-flex items-center gap-1.5 text-white hover:text-zinc-300 font-semibold transition-colors cursor-pointer"
          >
            <span>Request custom connector</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
