'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function CtaBanner() {
  return (
    <section className="landing-wrap py-16">
      <div className="landing-invert rounded-[2rem] px-7 py-12 text-center sm:px-12">
        <h2 className="text-4xl leading-tight sm:text-5xl">Create a workspace and add an account.</h2>
        <p className="landing-muted mx-auto mt-4 max-w-xl text-sm leading-relaxed sm:text-base">
          Signup does not charge a subscription. LiveKit, speech, and phone usage are billed by the providers you configure. You run the database yourself.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/auth/sign-up" className="landing-btn">
            Start free workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/auth/sign-in" className="landing-btn-line">
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
