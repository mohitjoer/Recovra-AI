'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

const ROUTE_LABELS: Record<string, { category: string; title: string }> = {
  '/dashboard': { category: 'Portfolio', title: 'Dashboard' },
  '/accounts': { category: 'Accounts', title: 'Debtor Directory' },
  '/logs': { category: 'Activity', title: 'Call Logs & Transcripts' },
  '/queue': { category: 'Activity', title: 'Queued Calls' },
  '/agent': { category: 'Agent Controls', title: 'Cadence & Rules' },
  '/agent/prompt': { category: 'Agent Controls', title: 'Prompt Editor' },
  '/webhooks': { category: 'Integrations', title: 'Inbound Webhook' },
  '/settings': { category: 'Account & Billing', title: 'Billing & Security' },
};

export default function Header() {
  const pathname = usePathname();

  const currentRoute = ROUTE_LABELS[pathname] || {
    category: 'Console',
    title: pathname.replace('/', '').toUpperCase() || 'Recovra',
  };

  return (
    <header className="h-14 border-b border-zinc-200 dark:border-[#1e1e22] bg-white dark:bg-[#09090b] px-6 md:px-8 flex items-center justify-between gap-3 min-w-0 shrink-0 w-full z-20 transition-colors duration-200 select-none">
      {/* Left: Breadcrumbs / Section Title */}
      <div className="flex min-w-0 items-center gap-2 text-xs">
        <span className="shrink-0 text-zinc-500 dark:text-zinc-400 font-medium">
          {currentRoute.category}
        </span>
        <span className="shrink-0 text-zinc-300 dark:text-zinc-700 font-bold">/</span>
        <span title={currentRoute.title} className="min-w-0 truncate text-zinc-900 dark:text-zinc-100 font-bold tracking-tight text-sm">
          {currentRoute.title}
        </span>
      </div>

      {/* Right: Theme Toggle (Light / Dark) */}
      <ThemeToggle />
    </header>
  );
}
