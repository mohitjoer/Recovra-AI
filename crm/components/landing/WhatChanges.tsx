'use client';

import React from 'react';

const NOT_INCLUDED = [
  'No subscription charge and no share of money collected. This app does not bill.',
  'No Stripe, QuickBooks, Salesforce, or other named finance or CRM connector.',
  'No text messages, payment links, or card and bank capture on the call.',
  'No measured latency target, no 8am–9pm dialer clock, and no live supervisor takeover.',
];

const INCLUDED = [
  'Accounts for the signed-in workspace, added in the app or through the inbound webhook.',
  'A LiveKit voice worker. You configure the SIP trunk and caller ID.',
  'The assistant identifies itself, confirms the name, then says the call is an attempt to collect a debt.',
  'A saved promise, a balanced installment plan, a discount quote, or a review flag. The transcript is stored when the call ends.',
];

export function WhatChanges() {
  return (
    <section id="comparison" className="landing-wrap pb-20">
      <div className="max-w-3xl">
        <p className="landing-kicker">Scope of this app</p>
        <h2 className="mt-3 text-4xl leading-tight">Included in the workspace, and left out on purpose.</h2>
        <p className="landing-muted mt-4 text-sm leading-relaxed">
          The lists below describe this repository. They are not a comparison with any agency&apos;s fees or results.
        </p>
      </div>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <div>
          <h3 className="text-2xl">Not in this app</h3>
          <p className="landing-muted mt-1 text-sm">Claims that used to appear here and are not implemented.</p>
          <ul className="mt-5 space-y-4">
            {NOT_INCLUDED.map((point) => (
              <li key={point} className="border-t border-[var(--line)] pt-4 text-sm leading-relaxed text-[var(--muted)]">
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="landing-sheet p-6 sm:p-8">
          <h3 className="text-2xl">In this app</h3>
          <p className="landing-muted mt-1 text-sm">Behavior you can find in the CRM and the voice worker.</p>
          <ul className="mt-5 space-y-4">
            {INCLUDED.map((point) => (
              <li key={point} className="border-t border-[var(--line)] pt-4 text-sm font-medium leading-relaxed">
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
