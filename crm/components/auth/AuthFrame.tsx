'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

const POINTS = [
  'One workspace per operator, with accounts and call records kept apart.',
  'An automated voice assistant that discloses itself and logs what was said.',
  'Inbound webhooks, a dialer, and a promise-to-pay ledger in the same console.',
];

export function AuthFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f6f7f9] text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-zinc-200 bg-white/80 px-5 backdrop-blur-md dark:border-zinc-800 dark:bg-[#09090b]/80 md:px-8">
        <Link href="/" className="flex items-center">
          <Image src="/full_logo_dark.png" alt="Recovra" width={120} height={40} priority className="h-7 w-auto dark:hidden" />
          <Image src="/full_logo.png" alt="Recovra" width={120} height={40} priority className="hidden h-7 w-auto dark:block" />
        </Link>
        <ThemeToggle />
      </header>

      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl lg:grid-cols-2">
        <aside className="hidden flex-col justify-between border-r border-zinc-200 px-10 py-14 dark:border-zinc-800 lg:flex">
          <div className="space-y-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">Recovra workspace</p>
            <h2 className="max-w-md text-4xl font-semibold tracking-tight text-zinc-950 dark:text-white">
              Collections software your team can sign in to.
            </h2>
            <ul className="space-y-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {POINTS.map((point) => (
                <li key={point} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-900 dark:bg-zinc-100" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-zinc-500">Light, dark, and system themes stay on this browser.</p>
        </aside>

        <div className="flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-3xl border border-zinc-200 bg-white p-8 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/40">
            <div className="mb-6 space-y-1 text-center">
              <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">{title}</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
