'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

const CATEGORIES = [
  {
    name: 'Account intake',
    tools: ['In the app', 'Inbound webhook', 'Batch of 100'],
    description: 'Records belong to the workspace that owns the webhook secret. The secret is read from Authorization, x-webhook-secret, or x-api-key.',
  },
  {
    name: 'Voice',
    tools: ['LiveKit', 'SIP trunk you configure', 'Your caller ID'],
    description: 'The worker joins a LiveKit room. This repo does not include a Twilio, Telnyx, or Plivo connector, and it does not buy the phone number.',
  },
  {
    name: 'What is written back',
    tools: ['Promise to pay', 'Installment plan', 'Review flag', 'End-of-call transcript'],
    description: 'Those four outcomes are stored on the workspace account or call. Nothing is pushed to an outside ledger.',
  },
];

export function IntegrationsSection() {
  return (
    <section id="integrations" className="landing-wrap pb-20">
      <div className="max-w-3xl">
        <p className="landing-kicker">Data in and data out</p>
        <h2 className="mt-3 text-4xl leading-tight">Accounts in, call outcomes on the same record.</h2>
        <p className="landing-muted mt-4 text-sm leading-relaxed">
          There is no connector catalog. If a product name is not listed here, this app does not talk to it.
        </p>
      </div>

      <div className="landing-frame mt-10 grid md:grid-cols-3">
        {CATEGORIES.map((category) => (
          <article key={category.name} className="border-b border-[var(--line)] p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
            <h3 className="text-2xl">{category.name}</h3>
            <p className="landing-muted mt-3 text-sm leading-relaxed">{category.description}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {category.tools.map((tool) => (
                <li key={tool} className="rounded-full border border-[var(--line)] px-2.5 py-1 text-[11px]">
                  {tool}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="landing-muted text-sm">Another system can post accounts to the webhook. There is no custom-connector request.</p>
        <Link href="/auth/sign-up" className="inline-flex items-center gap-1 text-sm font-semibold">
          Create a workspace
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
