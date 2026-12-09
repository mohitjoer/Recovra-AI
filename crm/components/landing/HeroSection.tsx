'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const PILLARS = [
  { title: 'Automated assistant, not a person', detail: 'The prompt forbids claiming to be human.' },
  { title: 'Name confirmed before the balance', detail: 'Creditor and past-due status come after that.' },
  { title: 'Promises and plans saved on the account', detail: 'Only when the tool accepts the values.' },
  { title: 'LiveKit voice, your SIP trunk', detail: 'You configure the trunk and caller ID.' },
];

const NOTES = [
  {
    label: 'Before the balance',
    title: 'Asks if it is speaking with the account holder',
    body: 'The balance, creditor, and past-due status come only after that confirmation. Then it says the call is an attempt to collect a debt.',
  },
  {
    label: 'Discount tool',
    title: 'Returns a quote, up to the account cap',
    body: 'The quote is not saved as a settlement, and the account is not marked settled.',
  },
  {
    label: 'Hardship or dispute',
    title: 'Flags the account for review',
    body: 'The tool does not apply a hold, stop other outreach, or mail a letter.',
  },
];

export function HeroSection() {
  return (
    <section className="landing-wrap pb-8 pt-14 md:pt-20">
      <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6 lg:pt-6">
          <p className="landing-kicker">Recovra workspace</p>
          <h1 className="mt-4 text-5xl leading-[1.02] text-[var(--ink)] sm:text-6xl md:text-7xl">
            A workspace for <em>collection calls.</em>
          </h1>
          <p className="landing-muted mt-6 max-w-xl text-base leading-relaxed sm:text-lg">
            Add overdue accounts, place calls with a LiveKit voice worker, and save a promise, a payment plan, or a review flag. The assistant says it is automated and does not book a settlement.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/auth/sign-up" className="landing-btn">
              Start free workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="#simulator" className="landing-btn-line">
              Read an example call
            </Link>
            <Link href="/auth/sign-in" className="px-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)]">
              Sign in
            </Link>
          </div>
        </div>

        <div className="landing-sheet lg:col-span-6 p-6 sm:p-7">
          <div className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Example script</p>
              <h2 className="mt-1 text-2xl">Promise to pay</h2>
            </div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">Not a live call</p>
          </div>

          <div className="mt-5 space-y-4 text-sm leading-relaxed">
            <p>
              <span className="landing-kicker">Assistant</span>
              <span className="mt-1 block">
                “Hello, this is an automated assistant calling from {'{company name}'}. Am I speaking with {'{name on the account}'}?”
              </span>
            </p>
            <p className="border-l-2 border-[var(--accent)] pl-4">
              <span className="landing-kicker">Account holder</span>
              <span className="mt-1 block">“Yes. I can pay $300 this Friday.”</span>
            </p>
            <p>
              <span className="landing-kicker">Assistant</span>
              <span className="mt-1 block">
                “Thank you, {'{name on the account}'}. This is an automated assistant for {'{company name}'}. This is an attempt to collect a debt and any information obtained will be used for that purpose. If you confirm $300 on Friday, I can save that promise. I will only say it is scheduled if the save succeeds.”
              </span>
            </p>
          </div>
          <p className="landing-muted mt-5 border-t border-[var(--line)] pt-4 text-xs">
            Saved only when the promise tool accepts the amount and date.
          </p>
        </div>
      </div>

      <dl className="mt-12 grid gap-6 border-t border-[var(--line)] pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((item) => (
          <div key={item.title}>
            <dt className="text-sm font-semibold">{item.title}</dt>
            <dd className="landing-muted mt-1 text-sm leading-relaxed">{item.detail}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-px overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--line)] md:grid-cols-3">
        {NOTES.map((note) => (
          <div key={note.label} className="bg-[var(--sheet)] p-5">
            <p className="landing-kicker">{note.label}</p>
            <h3 className="mt-2 text-xl">{note.title}</h3>
            <p className="landing-muted mt-2 text-sm leading-relaxed">{note.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 text-right">
        <Link href="/auth/sign-up" className="text-sm font-semibold underline decoration-[var(--line)] underline-offset-4 hover:decoration-[var(--ink)]">
          Create a free workspace
        </Link>
      </div>
    </section>
  );
}
