'use client';

import React from 'react';
import Link from 'next/link';
import { PhoneCall, Activity, Database } from 'lucide-react';

export default function Header() {
  return (
    <header className="h-16 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs text-zinc-400 font-medium">
          <span className="h-2 w-2 rounded-full bg-white"></span>
          <span>System: <strong className="text-zinc-200">Operational</strong></span>
          <span className="text-zinc-700">|</span>
          <span className="flex items-center gap-1 text-zinc-300">
            <Activity className="w-3.5 h-3.5 text-zinc-400" />
            Voice Engine: <strong className="text-zinc-200">Active</strong>
          </span>
          <span className="text-zinc-700 hidden sm:inline">|</span>
          <Link
            href="/database"
            className="hidden sm:flex items-center gap-1 text-zinc-400 hover:text-white transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-zinc-400" />
            Ledger: <strong className="text-zinc-200">Synchronized</strong>
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/database"
          className="inline-flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-semibold px-3 py-2 rounded-xl transition-colors"
        >
          <Database className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Portfolio Ledger</span>
        </Link>
        <Link
          href="/dialer"
          className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-bold px-4 py-2 rounded-xl shadow-lg shadow-white/5 transition-colors active:scale-95"
        >
          <PhoneCall className="w-3.5 h-3.5 text-zinc-950" />
          <span>Launch AI Call</span>
        </Link>
      </div>
    </header>
  );
}
