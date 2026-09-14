import React from 'react';
import Link from 'next/link';

export function LandingFooter() {
  return (
    <footer className="py-12 px-6 md:px-12 border-t border-zinc-800/80 bg-zinc-950/80 text-xs text-zinc-500">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 rounded bg-zinc-200 text-zinc-950 flex items-center justify-center font-bold text-[10px]">
            R
          </div>
          <span className="font-semibold text-white tracking-tight">Recovra</span>
          <span className="text-zinc-600">&bull;</span>
          <span className="text-zinc-400">Collections that run themselves.</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400">
          <a href="#platform" className="hover:text-white transition-colors">Platform</a>
          <a href="#comparison" className="hover:text-white transition-colors">Comparison</a>
          <Link href="/dashboard" className="hover:text-white text-zinc-200 font-medium transition-colors">
            Console
          </Link>
          <Link href="/auth/sign-in" className="hover:text-white transition-colors">
            Sign In
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto pt-6 mt-6 border-t border-zinc-850 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-600">
        <div>&copy; {new Date().getFullYear()} Recovra, Inc. All rights reserved.</div>
        <div className="flex items-center gap-4">
          <span className="text-zinc-500">FDCPA &amp; TCPA Compliant</span>
          <span>&bull;</span>
          <span className="text-zinc-500">256-Bit SSL Encryption</span>
        </div>
      </div>
    </footer>
  );
}
