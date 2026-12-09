'use client';

import React from 'react';
import {
  LandingNav,
  HeroSection,
  IntegrationsStrip,
  FeatureBento,
  VoiceDemoSimulator,
  HowItWorks,
  WhatChanges,
  IntegrationsSection,
  ComplianceSection,
  PricingSection,
  FaqSection,
  CtaBanner,
  LandingFooter,
} from '@/components/landing';

export default function LandingPage() {
  return (
    <div className="landing flex min-h-screen w-full flex-col antialiased">
      <LandingNav />
      <HeroSection />
      <IntegrationsStrip />
      <FeatureBento />
      <VoiceDemoSimulator />
      <HowItWorks />
      <WhatChanges />
      <IntegrationsSection />
      <ComplianceSection />
      <PricingSection />
      <FaqSection />
      <CtaBanner />
      <LandingFooter />
    </div>
  );
}
