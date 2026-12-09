'use client';

import React from 'react';
import Link from 'next/link';

const LINKS = [
  { href: '#platform', label: 'Platform' },
  { href: '#simulator', label: 'Simulator' },
  { href: '#architecture', label: 'Architecture' },
  { href: '#comparison', label: 'Comparison' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#compliance', label: 'Compliance' },
  { href: '#faq', label: 'FAQ' },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-[var(--line)]">
      <div className="landing-wrap flex flex-col gap-6 py-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="serif text-3xl">Recovra</p>
            <p className="landing-muted mt-1 text-sm">Accounts, calls, and saved outcomes.</p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {LINKS.map((item) => (
              <a key={item.href} href={item.href} className="text-[var(--muted)] hover:text-[var(--ink)]">
                {item.label}
              </a>
            ))}
            <Link href="/auth/sign-up" className="font-semibold">
              Start free
            </Link>
            <Link href="/auth/sign-in" className="text-[var(--muted)] hover:text-[var(--ink)]">
              Sign in
            </Link>
          </nav>
        </div>
        <div className="flex flex-col gap-2 border-t border-[var(--line)] pt-5 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Recovra</p>
          <p>Automated collection workspace. Review calling rules before you dial.</p>
        </div>
      </div>
    </footer>
  );
}
