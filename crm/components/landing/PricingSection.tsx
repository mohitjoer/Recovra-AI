import React from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function PricingSection() {
  return (
    <section id="pricing" className="py-20 px-6 md:px-12 bg-zinc-950 border-t border-zinc-800/80">
      <div className="max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Transparent Plans</h2>
          <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">SaaS Subscription Tiers</p>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Predictable pricing designed to pay for itself from the first recovered payment.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Starter Tier */}
          <div className="p-8 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Starter</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white">$499</span>
                <span className="text-xs text-zinc-400">/month</span>
              </div>
              <p className="text-xs text-zinc-400">For startups and boutique lenders automating early dues.</p>
              <ul className="space-y-2 text-xs text-zinc-300 pt-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 2,500 Voice Agent Minutes</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> WhatsApp &amp; SMS Integration</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Automated FDCPA &amp; RBI Guard</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Promise-to-Pay Ledger Sync</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 3 Team Operator Seats</li>
              </ul>
            </div>
            <Link
              href="/auth/sign-up"
              className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs rounded-xl text-center transition-colors border border-zinc-700"
            >
              Start Free Trial
            </Link>
          </div>

          {/* Growth Tier */}
          <div className="p-8 rounded-3xl bg-zinc-900 border-2 border-white space-y-6 flex flex-col justify-between shadow-2xl relative">
            <div className="absolute -top-3 right-6">
              <Badge variant="default">
                Most Popular
              </Badge>
            </div>
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-white">Growth</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white">$1,499</span>
                <span className="text-xs text-zinc-400">/month</span>
              </div>
              <p className="text-xs text-zinc-400">For mid-market recovery firms scaling automated follow-ups.</p>
              <ul className="space-y-2 text-xs text-zinc-300 pt-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 10,000 Voice Agent Minutes</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Auto-Dialer Campaign Queues</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Custom Settlement Discount Rules</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Multi-Tenant Workspace Switching</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 10 Team Operator Seats</li>
              </ul>
            </div>
            <Link
              href="/auth/sign-up"
              className="w-full py-3 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-xs rounded-xl text-center transition-colors shadow-lg"
            >
              Start 14-Day Free Trial
            </Link>
          </div>

          {/* Enterprise Tier */}
          <div className="p-8 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Enterprise</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-extrabold text-white">Custom</span>
              </div>
              <p className="text-xs text-zinc-400">For major banking institutions, NBFCs, and national loan servicers.</p>
              <ul className="space-y-2 text-xs text-zinc-300 pt-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Unlimited Voice Minutes &amp; SIP Trunks</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Custom Payment Gateway Webhooks</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Dedicated Compliance Auditor SLA</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Custom DPD Outreach Logic</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Unlimited Multi-Tenant Seats</li>
              </ul>
            </div>
            <Link
              href="/auth/sign-in"
              className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs rounded-xl text-center transition-colors border border-zinc-700"
            >
              Contact Sales
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
