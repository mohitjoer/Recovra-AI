'use client';

import React from 'react';

const PILLARS = [
  {
    title: 'Disclosure is an instruction',
    desc: 'After the person confirms their name, the prompt tells the assistant to say it is automated and that the call is an attempt to collect a debt. The call record marks that line present only if the transcript contains that phrase.',
  },
  {
    title: 'Retries you configure',
    desc: 'The queue waits for your reattempt interval and stops after your max attempts. It does not look up a local time zone or block calls outside 8:00 AM to 9:00 PM.',
  },
  {
    title: 'Hardship and dispute are flags',
    desc: 'The tool stores a category and a note for review. It does not freeze dialing, apply a 30-day hold, or mail a validation letter.',
  },
  {
    title: 'Transcript at the end of the call',
    desc: 'The transcript is saved when the call ends. It is not a cryptographic audit log, and sentiment on the record stays NEUTRAL because nothing classifies it.',
  },
];

export function ComplianceSection() {
  return (
    <section id="compliance" className="border-y border-[var(--line)] bg-[var(--sheet)]">
      <div className="landing-wrap py-20">
        <div className="max-w-3xl">
          <p className="landing-kicker">Calling rules in the software</p>
          <h2 className="mt-3 text-4xl leading-tight">The prompt asks for a disclosure. It does not certify the call.</h2>
          <p className="landing-muted mt-4 text-sm leading-relaxed">
            Review your own calling program before you dial. This workspace does not enforce FDCPA, TCPA, or Regulation F, and it does not replace that review.
          </p>
        </div>
        <div className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2">
          {PILLARS.map((item, index) => (
            <article key={item.title} className="bg-[var(--paper)] p-6">
              <p className="serif text-3xl text-[var(--accent)]">0{index + 1}</p>
              <h3 className="mt-3 text-2xl">{item.title}</h3>
              <p className="landing-muted mt-2 text-sm leading-relaxed">{item.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
