'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const SCENARIOS = {
  ptp: {
    label: 'Promise to pay',
    description: 'Example script. A promise is saved only when the amount is within the balance and the date is not in the past.',
    outcome: 'Saved only if the promise tool succeeds',
    disposition: 'PROMISE_IF_SAVED',
    messages: [
      {
        id: '1',
        speaker: 'agent',
        text: 'Hello, this is an automated assistant calling from {company name}. Am I speaking with {name on the account}?',
      },
      {
        id: '2',
        speaker: 'borrower',
        text: 'Yes. I can pay $300 this Friday.',
      },
      {
        id: '3',
        speaker: 'agent',
        text: 'Thank you, {name on the account}. This is an automated assistant for {company name}. This is an attempt to collect a debt and any information obtained will be used for that purpose. If you confirm $300 on Friday, I can save that promise. I will only say it is scheduled if the save succeeds.',
      },
    ],
  },
  discount: {
    label: 'Discount quote',
    description: 'Example script. The tool returns a quote at or below the account cap. It does not mark the account settled.',
    outcome: 'Quote only. The account is not settled.',
    disposition: 'QUOTE_ONLY',
    messages: [
      {
        id: '4',
        speaker: 'borrower',
        text: 'Is there a discount if I pay the balance today?',
      },
      {
        id: '5',
        speaker: 'agent',
        text: 'I can quote a discount up to the maximum on this account. The quote is not a booked settlement, and I cannot send a payment link.',
      },
    ],
  },
  hardship: {
    label: 'Hardship flag',
    description: 'Example script. Hardship is stored as a flag for review. The tool does not apply a hold.',
    outcome: 'Account flagged for review',
    disposition: 'FLAGGED_FOR_REVIEW',
    messages: [
      {
        id: '8',
        speaker: 'borrower',
        text: 'I had a medical emergency and have no income this month.',
      },
      {
        id: '9',
        speaker: 'agent',
        text: 'I can flag this account for review. I cannot place a hold or stop other outreach from this call.',
      },
    ],
  },
  dispute: {
    label: 'Dispute flag',
    description: 'Example script. A dispute is stored as a flag for review. The tool does not mail a letter.',
    outcome: 'Account flagged for review',
    disposition: 'FLAGGED_FOR_REVIEW',
    messages: [
      {
        id: '10',
        speaker: 'borrower',
        text: 'I do not recognize this charge and I want it reviewed.',
      },
      {
        id: '11',
        speaker: 'agent',
        text: 'I can flag the account as a dispute for review. I cannot mail a verification letter from this call.',
      },
    ],
  },
} as const;

type Key = keyof typeof SCENARIOS;

export function VoiceDemoSimulator() {
  const [active, setActive] = useState<Key>('ptp');
  const current = SCENARIOS[active];

  return (
    <section id="simulator" className="border-y border-[var(--line)] bg-[var(--sheet)]">
      <div className="landing-wrap py-20">
        <div className="max-w-2xl">
          <p className="landing-kicker">Example scripts</p>
          <h2 className="mt-3 text-4xl sm:text-5xl">Sample lines, matched to the tools.</h2>
          <p className="landing-muted mt-4 text-sm leading-relaxed sm:text-base">
            These are written examples. They are not a live call, and selecting one does not dial anyone.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-4" role="tablist" aria-label="Example scripts">
            {(Object.keys(SCENARIOS) as Key[]).map((key) => {
              const selected = active === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActive(key)}
                  className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                      : 'border-[var(--line)] bg-transparent text-[var(--ink)] hover:bg-[var(--accent-soft)]'
                  }`}
                >
                  <span className="block text-sm font-semibold">{SCENARIOS[key].label}</span>
                  <span className={`mt-1 block text-xs leading-relaxed ${selected ? 'text-[color-mix(in_srgb,var(--paper)_75%,transparent)]' : 'landing-muted'}`}>
                    {SCENARIOS[key].description}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="landing-sheet bg-[var(--paper)] lg:col-span-8" role="tabpanel">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4 text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
              <span>Example script · {current.label}</span>
              <span>Not a live call</span>
            </div>
            <div className="space-y-5 px-5 py-6">
              {current.messages.map((message) => {
                const isAgent = message.speaker === 'agent';
                return (
                  <div key={message.id} className={isAgent ? '' : 'border-l-2 border-[var(--accent)] pl-4'}>
                    <p className="landing-kicker">{isAgent ? 'Automated assistant' : 'Account holder'}</p>
                    <p className="mt-1 text-sm leading-relaxed">{message.text}</p>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col gap-3 border-t border-[var(--line)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold">{current.outcome}</p>
              <div className="flex items-center gap-4">
                <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">{current.disposition}</span>
                <Link href="/auth/sign-up" className="inline-flex items-center gap-1 text-sm font-semibold">
                  Create a workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
