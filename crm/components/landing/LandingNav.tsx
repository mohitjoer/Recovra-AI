'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

const NAV_LINKS = [
  { href: '#platform', label: 'Product' },
  { href: '#architecture', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_88%,transparent)] backdrop-blur-md">
      <div className="landing-wrap flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center" onClick={() => setOpen(false)}>
            <Image src="/full_logo_dark.png" alt="Recovra" width={120} height={40} priority className="h-7 w-auto dark:hidden" />
            <Image src="/full_logo.png" alt="Recovra" width={120} height={40} priority className="hidden h-7 w-auto dark:block" />
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-[var(--muted)] md:flex">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} className="hover:text-[var(--ink)]">
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle variant="paper" />
          <Link href="/auth/sign-in" className="px-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]">
            Sign in
          </Link>
          <Link href="/auth/sign-up" className="landing-btn min-h-9 px-3.5 text-sm">
            Start free
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle variant="paper" />
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)]"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[var(--line)] bg-[var(--paper)] px-5 py-4 md:hidden">
          <nav className="landing-wrap flex flex-col gap-3 px-0 text-sm">
            {NAV_LINKS.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)} className="py-1 text-[var(--ink)]">
                {item.label}
              </a>
            ))}
            <Link href="/auth/sign-in" onClick={() => setOpen(false)} className="py-1 font-medium">
              Sign in
            </Link>
            <Link href="/auth/sign-up" onClick={() => setOpen(false)} className="landing-btn mt-1">
              Start free
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
