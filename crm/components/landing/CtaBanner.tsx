import React from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';

export function CtaBanner() {
  return (
    <section className="py-20 px-6 md:px-12 bg-[#09090b] border-t border-zinc-800/80 text-center">
      <div className="max-w-4xl mx-auto space-y-6">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Stop chasing payments. Let AI do the follow-up.
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto">
          Get started in minutes. Connect your overdue accounts, launch compliant voice and messaging campaigns, and recover what is owed to you.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/auth/sign-up"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-sm font-bold px-8 py-4 rounded-2xl shadow-xl shadow-white/10 transition-colors"
          >
            <span>Start Free Trial</span>
            <ArrowRight className="w-4 h-4 text-zinc-950" />
          </Link>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-sm font-semibold px-8 py-4 rounded-2xl border border-zinc-800 transition-colors"
          >
            <span>Open Dashboard</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
