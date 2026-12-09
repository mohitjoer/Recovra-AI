'use client';

import React from 'react';
import Link from 'next/link';

const INCLUDED = [
  'Creating a workspace does not start a subscription in this app',
  'Accounts, the dial queue, and call records for that workspace',
  'LiveKit, speech, and phone charges come from the providers you connect. You run the database yourself',
  'No seats, minute packs, trial clock, or support SLA are sold here',
];

export function PricingSection() {
  return (
    <section id="pricing" className="landing-wrap py-20">
      <div className="landing-sheet grid items-center gap-8 p-7 sm:p-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="landing-kicker">Pricing</p>
          <h2 className="mt-3 text-4xl leading-tight">This app does not charge you.</h2>
          <p className="serif mt-6 text-7xl">$0</p>
          <p className="landing-muted mt-2 text-sm">from Recovra</p>
        </div>
        <div className="lg:col-span-7">
          <p className="landing-muted text-sm leading-relaxed">
            Signup creates a workspace. This app has no plan price and no trial clock. LiveKit, speech, and telephony are billed by the providers you connect. You run the database yourself.
          </p>
          <ul className="mt-6 space-y-3">
            {INCLUDED.map((item) => (
              <li key={item} className="border-t border-[var(--line)] pt-3 text-sm leading-relaxed">
                {item}
              </li>
            ))}
          </ul>
          <Link href="/auth/sign-up" className="landing-btn mt-8">
            Start free workspace
          </Link>
        </div>
      </div>
    </section>
  );
}
