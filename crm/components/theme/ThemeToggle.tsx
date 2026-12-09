'use client';

import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '@/components/theme/ThemeProvider';

const OPTIONS: { id: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function ThemeToggle({ className = '', variant = 'default' }: { className?: string; variant?: 'default' | 'paper' }) {
  const { preference, setPreference } = useTheme();
  const paper = variant === 'paper';

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={`inline-flex items-center rounded-full border p-0.5 ${
        paper
          ? 'border-[var(--line)] bg-transparent'
          : 'border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900'
      } ${className}`}
    >
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        const selected = preference === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${option.label} theme`}
            title={option.label}
            onClick={() => setPreference(option.id)}
            className={`inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors ${
              selected
                ? paper
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                : paper
                  ? 'text-[var(--muted)] hover:text-[var(--ink)]'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
