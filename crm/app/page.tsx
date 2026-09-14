'use client';

import React, { useState } from 'react';
import {
  LandingNav,
  HeroSection,
  ProblemSection,
  ControlPlaneSection,
  WhatChanges,
  EarlyAccessSection,
  EarlyAccessModal,
  LandingFooter,
} from '@/components/landing';

export default function LandingPage() {
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);

  const openDemoModal = () => setIsDemoModalOpen(true);
  const closeDemoModal = () => setIsDemoModalOpen(false);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 selection:bg-zinc-100 selection:text-zinc-950 flex flex-col w-full font-sans antialiased relative overflow-x-hidden">
      {/* Subtle ambient light aura for high-end visual depth */}
      <div 
        aria-hidden="true" 
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[360px] bg-white/[0.03] blur-[120px] rounded-full" 
      />

      <LandingNav onOpenDemoModal={openDemoModal} />
      <HeroSection onOpenDemoModal={openDemoModal} />
      <ProblemSection />
      <ControlPlaneSection />
      <WhatChanges />
      <EarlyAccessSection onOpenDemoModal={openDemoModal} />
      <LandingFooter />

      <EarlyAccessModal
        isOpen={isDemoModalOpen}
        onClose={closeDemoModal}
      />
    </div>
  );
}
