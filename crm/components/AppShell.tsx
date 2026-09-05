'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLandingOrAuth = pathname === '/' || pathname.startsWith('/auth');

  if (isLandingOrAuth) {
    return <main className="w-full">{children}</main>;
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex antialiased selection:bg-zinc-100 selection:text-zinc-950">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <Header />
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
