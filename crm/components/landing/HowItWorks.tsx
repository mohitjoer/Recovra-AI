import React from 'react';
import { Database, PhoneCall, ShieldCheck, CheckCircle2, type LucideIcon } from 'lucide-react';

interface StageItem {
  step: string;
  title: string;
  desc: string;
  icon: LucideIcon;
}

const STAGES: StageItem[] = [
  {
    step: '01',
    title: 'Ingest & Reconcile Ledger',
    desc: 'Connect billing tools or upload delinquent accounts. Recovra unifies balances, contact details, payment history, and prior notes into one context graph.',
    icon: Database,
  },
  {
    step: '02',
    title: 'Autonomous Multi-Channel Outreach',
    desc: 'Voice agents, WhatsApp messages, and SMS notifications deploy on automated cadences, escalating tone appropriately as invoices age.',
    icon: PhoneCall,
  },
  {
    step: '03',
    title: 'In-Loop Verification & Negotiation',
    desc: 'FDCPA Mini-Miranda disclosures and identity verification run before balance discussion. Agents negotiate settlements and split payment plans in real time.',
    icon: ShieldCheck,
  },
  {
    step: '04',
    title: 'Instant Resolution & Ledger Sync',
    desc: 'Promises to pay, dispute flags, and payment links are recorded immediately into your persistent CRM ledger with zero manual data entry.',
    icon: CheckCircle2,
  },
];

export function HowItWorks() {
  return (
    <section id="architecture" className="py-24 px-6 md:px-12 bg-[#09090b] border-t border-zinc-800/80">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">The Loop</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-tight">
            How Recovra orchestrates the path from overdue invoice to settled payment.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Every step is automated, compliant, and visible inside your real-time operations console.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STAGES.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-zinc-500 font-semibold">{s.step}</span>
                    <Icon className="w-4 h-4 text-zinc-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-white tracking-tight">{s.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
