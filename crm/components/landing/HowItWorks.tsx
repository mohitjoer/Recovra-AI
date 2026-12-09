'use client';

import React from 'react';

const STAGES = [
  {
    step: '01',
    title: 'Add accounts',
    desc: 'Create them in the app, or post them to the inbound webhook with the workspace secret. One request accepts up to 100 records, and they are stored for that workspace.',
  },
  {
    step: '02',
    title: 'Set the call limits you control',
    desc: 'Company name, greeting, and operator notes (the voice worker keeps the first 2,000 characters). Retry spacing uses your reattempt interval and max attempts. Each account has its own discount cap.',
  },
  {
    step: '03',
    title: 'Place the call',
    desc: 'The LiveKit worker greets as an automated assistant and asks if it is speaking with the account holder. You configure the SIP trunk and caller ID. This app does not provision a phone number for you.',
  },
  {
    step: '04',
    title: 'Save only what the tools accept',
    desc: 'A promise, an installment plan that covers the balance in 1–12 months, or a hardship or dispute flag. A discount is quoted and not booked. The transcript is written when the call ends.',
  },
];

export function HowItWorks() {
  return (
    <section id="architecture" className="landing-wrap py-20">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="landing-kicker">What a call run looks like</p>
          <h2 className="mt-3 text-4xl leading-tight">From an account record to a saved outcome.</h2>
          <p className="landing-muted mt-4 text-sm leading-relaxed">
            Each step is something this codebase does. Payment collection, text messages, and a legal sign-off are not among them.
          </p>
        </div>
        <ol className="lg:col-span-8">
          {STAGES.map((stage, index) => (
            <li key={stage.step} className={`grid grid-cols-[4rem_1fr] gap-4 py-6 ${index === 0 ? '' : 'border-t border-[var(--line)]'}`}>
              <span className="serif text-3xl text-[var(--accent)]">{stage.step}</span>
              <div>
                <h3 className="text-2xl">{stage.title}</h3>
                <p className="landing-muted mt-2 text-sm leading-relaxed">{stage.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
