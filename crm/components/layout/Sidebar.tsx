'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from '@/lib/auth-client';
import {
  LayoutDashboard,
  Users,
  FileText,
  Headphones,
  Radio,
  Database,
  LogOut,
  User
} from 'lucide-react';

interface SidebarItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
}

interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

const SECTIONS: SidebarSection[] = [
  {
    title: 'DISCOVER',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Debtor Accounts', href: '/accounts', icon: Users },
    ]
  },
  {
    title: 'ACTIVITY',
    items: [
      { label: 'Call Logs', href: '/logs', icon: FileText },
      { label: 'Portfolio Ledger', href: '/database', icon: Database },
    ]
  }
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      // ignore
    }
    router.replace('/auth/sign-in');
  };

  return (
    <>
      <nav aria-label="Mobile navigation" className="flex min-w-0 shrink-0 flex-wrap items-center gap-1 border-b border-zinc-200 bg-white p-2 dark:border-[#1e1e22] dark:bg-[#09090b] md:hidden">
        {SECTIONS.flatMap((section) => section.items).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname === item.href ? 'page' : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-medium ${
              pathname === item.href
                ? 'bg-zinc-900 text-white dark:bg-[#1c1c20]'
                : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-[#141417]'
            }`}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-[#141417]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </nav>
    <aside className="w-64 h-[100dvh] max-h-[100dvh] sticky top-0 bg-white dark:bg-[#09090b] border-r border-zinc-200 dark:border-[#1e1e22] flex flex-col justify-between hidden md:flex shrink-0 select-none overflow-hidden transition-colors duration-200">
      <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
        {/* Workspace Brand Header */}
        <div className="p-4 pb-2 shrink-0">
          <div className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100/80 dark:bg-[#141416] border border-zinc-200 dark:border-[#242428] flex items-center justify-between transition-colors">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center font-bold text-xs shrink-0">
                <Headphones className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-zinc-900 dark:text-white tracking-tight truncate">Recovra Workspace</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 text-zinc-700 dark:text-zinc-400">
              Live
            </span>
          </div>
        </div>

        {/* Section Navigation Groups */}
        <div className="px-3 py-2 space-y-6 flex-1">
          {SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-3 text-[10px] font-bold tracking-wider text-zinc-500 dark:text-zinc-500 uppercase">
                {section.title}
              </div>
              <div className="space-y-0.5 pt-1">
                {section.items.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-zinc-900 text-white shadow-sm font-semibold border border-zinc-900 dark:bg-[#1c1c20] dark:text-white dark:border-[#2c2c32]'
                          : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-[#141417]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-500 dark:text-zinc-400'}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.highlight && (
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider flex items-center gap-1 ${
                          isActive ? 'bg-zinc-800 text-zinc-200' : 'bg-zinc-200 text-zinc-700 border border-zinc-300 dark:bg-[#1a1a1e] dark:text-zinc-400 dark:border-[#2a2a2e]'
                        }`}>
                          <Radio className="w-2 h-2 animate-pulse text-emerald-500" /> Live
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* User Profile & Account Settings Bar at Bottom */}
      <div className="p-4 border-t border-zinc-200 dark:border-[#1e1e22] flex items-center justify-between shrink-0 bg-white dark:bg-[#09090b] transition-colors">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-[#18181b] border border-zinc-200 dark:border-[#2a2a2e] flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <User className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 truncate">
              {session?.user?.name || 'Account Profile'}
            </div>
            <div className="text-[10px] text-zinc-500 truncate">
              {session?.user?.email || 'Recovery Officer'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-[#18181b] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
    </>
  );
}
