'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';

const ROUTE_LABELS: Record<string, { category: string; title: string }> = {
  '/dashboard': { category: 'Portfolio', title: 'Dashboard' },
  '/accounts': { category: 'Accounts', title: 'Debtor Directory' },
  '/logs': { category: 'Activity', title: 'Call Logs & Transcripts' },
  '/database': { category: 'Ledger', title: 'Portfolio Database' },
};

export default function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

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
      <div className="flex shrink-0 items-center gap-3">
        <button
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-8 px-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-[#141416] dark:hover:bg-[#1f1f24] border border-zinc-200 dark:border-[#242428] flex items-center gap-1.5 text-xs text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer active:scale-95 shadow-sm"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-[11px]">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-zinc-700" />
              <span className="font-semibold text-[11px]">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
