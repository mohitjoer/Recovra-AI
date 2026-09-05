'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  PhoneCall,
  Megaphone,
  History,
  ShieldCheck,
  Headphones,
  Radio,
  Database,
  Building2,
  ChevronDown,
  LogOut
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Debtor Accounts', href: '/accounts', icon: Users },
  { label: 'Live AI Dialer', href: '/dialer', icon: PhoneCall, highlight: true },
  { label: 'Campaigns', href: '/campaigns', icon: Megaphone },
  { label: 'Call History & Audits', href: '/history', icon: History },
  { label: 'Portfolio Ledger', href: '/database', icon: Database },
];

const ORGS = [
  'Apex Financial (Enterprise)',
  'Cascade Recovery Group',
  'Veritas Global Solutions'
];

export default function Sidebar() {
  const pathname = usePathname();
  const [activeOrg, setActiveOrg] = useState(ORGS[0]);
  const [showOrgMenu, setShowOrgMenu] = useState(false);

  return (
    <aside className="w-64 bg-[#09090b] border-r border-zinc-800/80 flex flex-col justify-between hidden md:flex shrink-0">
      <div>
        {/* Brand */}
        <div className="p-6 border-b border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-950 flex items-center justify-center shadow-lg shadow-white/5">
              <Headphones className="w-5 h-5 text-zinc-950" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-bold text-lg text-white tracking-tight">
                Apex<span className="text-zinc-400">Collect</span>
                <span className="text-[10px] font-semibold uppercase bg-zinc-800 text-zinc-200 px-1.5 py-0.5 rounded border border-zinc-700">SaaS</span>
              </div>
              <p className="text-xs text-zinc-400 font-medium">Autonomous Recovery Platform</p>
            </div>
          </div>
        </div>

        {/* Tenant Organization Switcher */}
        <div className="px-4 pt-4 relative">
          <button
            onClick={() => setShowOrgMenu(!showOrgMenu)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between text-left hover:border-zinc-700 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Building2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <div className="truncate">
                <div className="text-[10px] text-zinc-500 font-semibold uppercase">Organization</div>
                <div className="text-xs font-bold text-white truncate">{activeOrg}</div>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0 ml-1" />
          </button>

          {showOrgMenu && (
            <div className="absolute top-16 left-4 right-4 z-40 bg-zinc-900 border border-zinc-700 rounded-xl p-1 shadow-2xl space-y-0.5">
              {ORGS.map((org) => (
                <button
                  key={org}
                  onClick={() => {
                    setActiveOrg(org);
                    setShowOrgMenu(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                    activeOrg === org ? 'bg-white text-zinc-950 font-bold' : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {org}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Voice Agent Worker Status */}
        <div className="px-4 pt-3">
          <div className="px-3.5 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
              </span>
              <span className="text-xs font-medium text-zinc-300">Voice Recovery Agents</span>
            </div>
            <span className="text-[10px] font-semibold text-zinc-200 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full">Ready</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1.5">
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Recovery Platform
          </div>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-zinc-100 text-zinc-950 shadow-md shadow-white/10 font-semibold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-zinc-950' : 'text-zinc-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.highlight && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isActive ? 'bg-zinc-950 text-white' : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                  }`}>
                    <Radio className="w-2.5 h-2.5 animate-pulse" /> Live
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile & SaaS Footer */}
      <div className="p-4 border-t border-zinc-800/80 space-y-3">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-xs text-white">
              SJ
            </div>
            <div>
              <div className="text-xs font-bold text-white">Sarah Jenkins</div>
              <div className="text-[10px] text-zinc-400">Administrator • Enterprise</div>
            </div>
          </div>
          <Link
            href="/auth/sign-in"
            aria-label="Sign out"
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        </div>

        <div className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-400 space-y-1">
          <div className="flex items-center gap-1.5 text-zinc-200 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-zinc-300" />
            <span>FDCPA &amp; Regulatory Shield</span>
          </div>
          <p className="leading-tight text-[10px] text-zinc-500">
            Encrypted tenant partitioning &amp; real-time compliance audit enforcement.
          </p>
        </div>
      </div>
    </aside>
  );
}
