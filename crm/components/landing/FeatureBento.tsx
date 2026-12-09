'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const CARDS = [
  {
    index: '02',
    title: 'Discount cap on the account',
    body: 'Each account has a maximum discount percent. The tool will quote at or below that cap. The quote is not stored as a settlement.',
    note: 'Balance on the record. Cap is maxDiscountPercent. Result is a spoken quote.',
  },
  {
    index: '03',
    title: 'Prompt rules, not a legal engine',
    body: 'The call record marks the disclosure present only when a transcript line contains “attempt to collect a debt.” There is no dialer clock, no 7-in-7 limit, and no automatic cease-and-desist hold.',
    note: 'Retry spacing is your reattempt interval and max attempts.',
  },
  {
    index: '04',
    title: 'Promises and plans on the account',
    body: 'A promise is saved when the amount is within the balance and the date is not in the past. An installment plan is saved only for 1–12 months when the payments match the balance within one cent.',
    note: 'No payment link, card, or bank debit is sent from the call.',
  },
];

export function FeatureBento() {
  return (
    <section id="platform" className="landing-wrap py-20">
      <div className="max-w-3xl">
        <p className="landing-kicker">What ships in this repo</p>
        <h2 className="mt-3 text-4xl leading-tight sm:text-5xl">
          Accounts, a voice worker, and a record of what was agreed.
        </h2>
        <p className="landing-muted mt-4 text-base leading-relaxed">
          Recovra is a collection workspace you run yourself. It does not take payments, send texts, or certify that a call met a statute.
        </p>
      </div>

      <div className="landing-frame mt-10">
        <article className="border-b border-[var(--line)] p-7 sm:p-10">
          <p className="landing-kicker">01 — Voice worker</p>
          <h3 className="mt-3 max-w-2xl text-3xl sm:text-4xl">A LiveKit agent that says it is automated.</h3>
          <p className="landing-muted mt-4 max-w-2xl text-sm leading-relaxed sm:text-base">
            The greeting asks whether it is speaking with the account holder. It does not use a human name, and it is instructed never to claim it is a person. You supply the LiveKit project and the SIP trunk.
          </p>
          <blockquote className="mt-6 max-w-2xl border-l-2 border-[var(--accent)] pl-4 text-lg italic">
            “Hello, this is an automated assistant calling from {'{company name}'}. Am I speaking with {'{name on the account}'}?”
          </blockquote>
          <p className="landing-muted mt-3 text-xs">No latency figure is measured or guaranteed.</p>
        </article>

        <div className="grid md:grid-cols-3">
          {CARDS.map((card) => (
            <article key={card.index} className="border-b border-[var(--line)] p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
              <p className="landing-kicker">{card.index}</p>
              <h3 className="mt-3 text-2xl">{card.title}</h3>
              <p className="landing-muted mt-3 text-sm leading-relaxed">{card.body}</p>
              <p className="mt-4 text-xs leading-relaxed">{card.note}</p>
            </article>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--line)] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <span className="font-semibold">Transcript after the call. </span>
            <span className="landing-muted">The transcript is written when the call ends. Sentiment on that record stays NEUTRAL because this worker does not classify tone.</span>
          </p>
          <Link href="/auth/sign-up" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold">
            Create a workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
