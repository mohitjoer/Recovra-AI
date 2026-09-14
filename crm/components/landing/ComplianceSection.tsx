import React from 'react';
import { ShieldCheck, Clock, Lock, FileText, type LucideIcon } from 'lucide-react';

interface CompliancePillar {
  title: string;
  desc: string;
  icon: LucideIcon;
}

const COMPLIANCE_PILLARS: CompliancePillar[] = [
  {
    title: 'Statutory Mini-Miranda Enforcement',
    desc: 'The agent identifies itself and delivers the mandatory debt collection disclosure before any balance details are discussed.',
    icon: ShieldCheck,
  },
  {
    title: 'TCPA Calling Window Guardrails',
    desc: 'Calls and messages are strictly constrained to 8:00 AM – 9:00 PM in the debtor’s local time zone to eliminate violation risks.',
    icon: Clock,
  },
  {
    title: 'Cease & Desist / Hardship Freezes',
    desc: 'Verbal revocation of consent or hardship declaration instantly freezes outreach across all channels and alerts your legal team.',
    icon: Lock,
  },
  {
    title: 'Full Audit Trail & Call Transcripts',
    desc: 'Every call recording, verbatim transcript, and promise-to-pay agreement is cryptographically logged with tamper-proof timestamps.',
    icon: FileText,
  },
];

export function ComplianceSection() {
  return (
    <section id="compliance" className="py-24 px-6 md:px-12 bg-zinc-950 border-t border-zinc-800/80">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">Governance &amp; Guardrails</p>
          <h2 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight leading-tight">
            Compliance built directly into the agent runtime.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Financial recovery is heavily regulated. Recovra enforces FDCPA, TCPA, and regional banking guidelines inside the execution loop rather than relying on manual audits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {COMPLIANCE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 hover:border-zinc-700/80 transition-colors space-y-3"
              >
                <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white tracking-tight">{item.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
