'use client';

import React, { useState } from 'react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: 'How does Recovra handle collection disclosures?',
    answer:
      'The voice assistant is instructed to identify itself as automated, confirm it is speaking with the account holder, and then say the call is an attempt to collect a debt before it states the balance. The call record marks that disclosure present only when the transcript contains that phrase. Recovra does not replace a review of your own calling program.',
  },
  {
    question: 'Does the voice agent sound like a person, and how fast is it?',
    answer:
      'It is instructed never to claim it is a human. Speech quality and turn time depend on the LiveKit, speech, and phone providers you connect. This app does not measure or guarantee a latency number, and it does not publish a promise-to-pay rate.',
  },
  {
    question: 'Can someone listen in or take over a live call?',
    answer:
      'No. The transcript is written when the call ends. There is no live listen-in, whisper, or takeover, and sentiment on the call record stays NEUTRAL because the worker does not classify tone.',
  },
  {
    question: 'How do accounts get into the workspace?',
    answer:
      'Add them in the app, or POST them to the inbound webhook for that workspace. The secret is accepted as a bearer token, x-webhook-secret, or x-api-key, and one request can include up to 100 records. There is no Stripe, QuickBooks, Xero, or Salesforce sync.',
  },
  {
    question: 'What happens when someone asks for a discount, a plan, or reports hardship?',
    answer:
      'A discount tool quotes an amount at or below that account’s maximum percent and does not mark the account settled. An installment plan is saved only for 1 to 12 months when the payments match the balance within one cent. A promise is saved only when the amount is within the balance and the date is not in the past. Hardship or a dispute is stored as a flag for review. None of these send a payment link or apply an automatic hold.',
  },
  {
    question: 'How do we place a call?',
    answer:
      'Run the CRM and the voice worker, then configure LiveKit and a SIP trunk yourself. This app does not provision a phone number, and it does not promise a go-live time.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="landing-wrap pb-8">
      <div className="max-w-2xl">
        <p className="landing-kicker">Frequently asked questions</p>
        <h2 className="mt-3 text-4xl leading-tight">What the workspace does, in plain terms.</h2>
        <p className="landing-muted mt-4 text-sm leading-relaxed">
          Answers match the voice prompt, the four call tools, and the account webhook.
        </p>
      </div>

      <div className="mt-8 border-t border-[var(--line)]">
        {FAQS.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div key={faq.question} className="border-b border-[var(--line)]">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex w-full items-start justify-between gap-6 py-5 text-left"
                aria-expanded={isOpen}
              >
                <span className="serif text-xl sm:text-2xl">{faq.question}</span>
                <span className="mt-1 text-sm text-[var(--muted)]" aria-hidden="true">{isOpen ? '–' : '+'}</span>
              </button>
              {isOpen && <p className="landing-muted max-w-3xl pb-5 text-sm leading-relaxed">{faq.answer}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
