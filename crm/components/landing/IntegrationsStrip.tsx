'use client';

import React from 'react';

const CONNECTIONS = [
  { name: 'In-app accounts', category: 'Add them yourself' },
  { name: 'Inbound webhook', category: 'Up to 100 per request' },
  { name: 'LiveKit voice', category: 'The call worker' },
  { name: 'Your SIP trunk', category: 'You configure it' },
  { name: 'Saved promises', category: 'On the account' },
  { name: 'Call transcript', category: 'Written when the call ends' },
];

const SPECS = [
  { label: 'Voice worker', desc: 'A LiveKit agent speaks from the built-in prompt. You can append operator notes, kept to 2,000 characters.' },
  { label: 'Disclosure in the prompt', desc: 'It identifies as an automated assistant, confirms the name, then says the call is an attempt to collect a debt.' },
  { label: 'What gets saved', desc: 'A promise, an installment plan that covers the balance in 1–12 months, or a review flag. A discount is a quote only.' },
  { label: 'After the call', desc: 'The transcript is stored when the call ends. There is no live listen-in, whisper, or takeover.' },
];

export function IntegrationsStrip() {
  return (
    <section className="mt-16 border-y border-[var(--line)] bg-[var(--sheet)]">
      <div className="landing-wrap py-12">
        <p className="landing-kicker">Connections that exist in this app</p>
        <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3 lg:grid-cols-6">
          {CONNECTIONS.map((item) => (
            <li key={item.name} className="border-t border-[var(--accent)] pt-3">
              <p className="text-sm font-semibold">{item.name}</p>
              <p className="landing-muted mt-1 text-xs">{item.category}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-10 grid gap-6 border-t border-[var(--line)] pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {SPECS.map((spec) => (
            <div key={spec.label}>
              <dt className="text-sm font-semibold">{spec.label}</dt>
              <dd className="landing-muted mt-2 text-sm leading-relaxed">{spec.desc}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
