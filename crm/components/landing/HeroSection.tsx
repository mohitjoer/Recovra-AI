'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface HeroSectionProps {
  onOpenDemoModal?: () => void;
}

const TOOLS = ['Stripe', 'QuickBooks', 'Salesforce', 'Twilio', 'Plaid', 'HubSpot'];

export function HeroSection({ onOpenDemoModal }: HeroSectionProps) {
  return (
    <section className="pt-24 pb-16 px-6 md:px-12 max-w-4xl mx-auto text-center space-y-8">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-mono text-zinc-300">
        <span className="h-1.5 w-1.5 rounded-full bg-white"></span>
        <span>Collections that run themselves</span>
      </div>

      <div className="space-y-4">
        <h1 className="text-4xl sm:text-6xl font-semibold text-white tracking-tight leading-[1.08]">
          Collections that run themselves.
        </h1>
        <p className="text-base sm:text-lg text-zinc-400 max-w-xl mx-auto leading-relaxed">
          Recovra coordinates your debtors, voice agents, payment plans, and compliance from delinquency to resolution.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Button
          size="lg"
          variant="default"
          onClick={onOpenDemoModal}
          className="w-full sm:w-auto h-11 px-6 rounded-full font-semibold text-xs tracking-tight shadow-sm cursor-pointer"
        >
          <span>Book demo</span>
          <ArrowUpRight className="w-3.5 h-3.5 ml-1.5 text-zinc-950" />
        </Button>
        <Link
          href="/dashboard"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold h-11 px-6 rounded-full border border-zinc-800 transition-colors"
        >
          <span>Explore Console</span>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
        </Link>
      </div>

      <div className="pt-10">
        <p className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider mb-4">
          Works with the tools your team already uses
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {TOOLS.map((tool) => (
            <span
              key={tool}
              className="px-3 py-1 rounded-full bg-zinc-900/60 border border-zinc-800 text-xs text-zinc-300"
            >
              {tool}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
