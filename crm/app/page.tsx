'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Headphones,
  PhoneCall,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Database,
  Sparkles,
  ChevronRight
} from 'lucide-react';

const DEMO_CONVERSATIONS = {
  negotiation: [
    { id: 'd-1', speaker: 'agent', text: 'Hello Marcus, this is Alex with Apex Financial calling on a recorded line regarding your account. This is an attempt to collect a debt and any information obtained will be used for that purpose. I see a past-due balance of $1,450.00. How can we work together to resolve this today?' },
    { id: 'd-2', speaker: 'debtor', text: 'I cannot pay $1,450 all at once, but I can make a payment of $300 on my next paycheck this Friday.' },
    { id: 'd-3', speaker: 'agent', text: 'I appreciate you working with us, Marcus. I have scheduled a Promise to Pay of $300 for Friday. You will receive an SMS confirmation with your secure payment link.' }
  ],
  settlement: [
    { id: 'd-4', speaker: 'debtor', text: 'If I pay the entire balance today in one lump sum, is there any discount available?' },
    { id: 'd-5', speaker: 'agent', text: 'Yes, Marcus! I can authorize an immediate 20% settlement discount. That reduces your full payoff from $1,450.00 down to $1,160.00, saving you $290.00 today.' },
    { id: 'd-6', speaker: 'debtor', text: 'That works for me. Let us process that one-time settlement.' }
  ],
  hardship: [
    { id: 'd-7', speaker: 'debtor', text: 'I recently lost my job and had an emergency medical expense. I cannot afford any payments right now.' },
    { id: 'd-8', speaker: 'agent', text: 'I am truly sorry to hear you are going through this difficult time. I am placing a 30-day hardship hold on your account immediately so our review team can evaluate income-based relief options.' }
  ]
};

const DEMO_TABS = [
  { key: 'negotiation', label: 'Promise to Pay (PTP)' },
  { key: 'settlement', label: 'Settlement Discount' },
  { key: 'hardship', label: 'Hardship Hold' }
] as const;

export default function LandingPage() {
  const [activeDemoTab, setActiveDemoTab] = useState<'negotiation' | 'hardship' | 'settlement'>('negotiation');

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 selection:bg-zinc-100 selection:text-zinc-950 flex flex-col w-full">
      {/* Public Landing Navigation Bar */}
      <header className="h-20 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md px-6 md:px-12 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 text-zinc-950 flex items-center justify-center shadow-lg shadow-white/5">
            <Headphones className="w-5 h-5 text-zinc-950" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-lg text-white tracking-tight">
              Apex<span className="text-zinc-400">Collect</span>
              <span className="text-[10px] font-semibold uppercase bg-zinc-800 text-zinc-200 px-1.5 py-0.5 rounded border border-zinc-700">AI SaaS</span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">Autonomous Recovery Platform</p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-zinc-400">
          <a href="#features" className="hover:text-white transition-colors">Core Capabilities</a>
          <a href="#interactive-demo" className="hover:text-white transition-colors">Live Demo</a>
          <a href="#compliance" className="hover:text-white transition-colors">FDCPA Guard</a>
          <a href="#pricing" className="hover:text-white transition-colors">Enterprise Pricing</a>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/auth/sign-in"
            className="text-xs font-semibold text-zinc-300 hover:text-white px-3 py-2 rounded-xl transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-white/5 transition-colors"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-950" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-28 px-6 md:px-12 max-w-6xl mx-auto text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 shadow-inner">
          <span className="h-2 w-2 rounded-full bg-white animate-pulse"></span>
          <span>Next-Generation Autonomous Financial Recovery Engine</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight max-w-4xl mx-auto leading-[1.1]">
          Empathetic AI Voice Agents for <span className="underline decoration-zinc-600 underline-offset-8">High-Recovery</span> Debt Resolution
        </h1>

        <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed font-normal">
          Autonomous conversational voice agents that verify debtor identities, negotiate discounted lump-sum payoffs, structure installment plans, and log promises to pay with 100% regulatory compliance.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/dialer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-sm font-bold px-8 py-4 rounded-2xl shadow-xl shadow-white/10 transition-colors active:scale-95"
          >
            <PhoneCall className="w-4 h-4 text-zinc-950" />
            <span>Launch Live Voice Console</span>
          </Link>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-sm font-semibold px-8 py-4 rounded-2xl border border-zinc-800 transition-colors"
          >
            <span>Explore Portfolio Dashboard</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Key Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-12 text-left">
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="text-2xl sm:text-3xl font-bold text-white">41.2%</div>
            <div className="text-xs text-zinc-400 mt-1">Promise-to-Pay Conversion</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="text-2xl sm:text-3xl font-bold text-white">99.8%</div>
            <div className="text-xs text-zinc-400 mt-1">FDCPA Compliance Accuracy</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="text-2xl sm:text-3xl font-bold text-white">2m 14s</div>
            <div className="text-xs text-zinc-400 mt-1">Average Call Resolution</div>
          </div>
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800">
            <div className="text-2xl sm:text-3xl font-bold text-white">70%</div>
            <div className="text-xs text-zinc-400 mt-1">Operational Cost Reduction</div>
          </div>
        </div>
      </section>

      {/* Interactive Voice Demo Section */}
      <section id="interactive-demo" className="py-16 px-6 md:px-12 bg-zinc-950 border-y border-zinc-800/80">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Interactive Simulation</h2>
            <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Experience Real-Time Voice Resolution</p>
          </div>

          <div className="flex justify-center gap-2">
            {DEMO_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveDemoTab(tab.key)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  activeDemoTab === tab.key
                    ? 'bg-white text-zinc-950 font-bold'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6 md:p-8 rounded-3xl bg-zinc-900/90 border border-zinc-800 space-y-4 max-w-3xl mx-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse"></span>
                <span className="font-bold text-white">Active Voice Dialogue Stream</span>
              </div>
              <span className="text-zinc-400 font-mono">Simulated Audio Track</span>
            </div>

            <div className="space-y-3 pt-2">
              {DEMO_CONVERSATIONS[activeDemoTab].map((msg) => {
                const isAgent = msg.speaker === 'agent';
                return (
                  <div key={msg.id} className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'} space-y-1`}>
                    <span className="text-[10px] text-zinc-400 font-bold uppercase">
                      {isAgent ? 'AI Recovery Agent (Alex)' : 'Debtor (Marcus)'}
                    </span>
                    <div className={`p-3.5 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                      isAgent
                        ? 'bg-zinc-800 text-zinc-100 rounded-tl-sm border border-zinc-700'
                        : 'bg-zinc-950 text-zinc-300 rounded-tr-sm border border-zinc-800'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 flex justify-end">
              <Link
                href="/dialer"
                className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-bold px-4 py-2 rounded-xl shadow transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-zinc-950" />
                <span>Test Live Interactive Console</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6 md:px-12 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Enterprise Pillars</h2>
          <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Built for Compliant &amp; Scalable Recovery</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-base font-bold text-white">Autonomous Negotiation</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Dynamically calculates authorized settlement discounts, schedules flexible payday commitments, and generates recurring installment arrangements.
            </p>
          </div>

          <div id="compliance" className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-base font-bold text-white">FDCPA &amp; Regulatory Shield</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Automates mandatory Mini-Miranda disclosures, recording consent verifications, and enforces zero-harassment language filters on every call.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
              <Database className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-base font-bold text-white">Portfolio Data Ledger</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Complete ACID transactional persistence of debtor accounts, promise-to-pay schedules, and verbatim audio call transcripts with custom SQL search.
            </p>
          </div>
        </div>
      </section>

      {/* SaaS Pricing Matrix */}
      <section id="pricing" className="py-20 px-6 md:px-12 bg-zinc-950 border-t border-zinc-800/80">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Transparent Plans</h2>
            <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">SaaS Subscription Tiers</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-8 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Starter</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">$499</span>
                  <span className="text-xs text-zinc-400">/month</span>
                </div>
                <p className="text-xs text-zinc-400">For boutique collection agencies and small credit unions.</p>
                <ul className="space-y-2 text-xs text-zinc-300 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 2,500 Voice Agent Minutes</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Automated Mini-Miranda Guard</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Promise-to-Pay CRM Sync</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 3 Team Operator Seats</li>
                </ul>
              </div>
              <Link
                href="/auth/sign-up"
                className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs rounded-xl text-center transition-colors border border-zinc-700"
              >
                Get Started
              </Link>
            </div>

            <div className="p-8 rounded-3xl bg-zinc-900 border-2 border-white space-y-6 flex flex-col justify-between shadow-2xl relative">
              <div className="absolute -top-3 right-6 bg-white text-zinc-950 font-bold text-[10px] uppercase px-2.5 py-0.5 rounded-full">
                Most Popular
              </div>
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-white">Growth</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">$1,499</span>
                  <span className="text-xs text-zinc-400">/month</span>
                </div>
                <p className="text-xs text-zinc-400">For mid-market recovery firms scaling autonomous outreach.</p>
                <ul className="space-y-2 text-xs text-zinc-300 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 10,000 Voice Agent Minutes</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Auto-Dialer Campaign Queues</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Custom Settlement Discount Rules</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Dedicated Data Partitioning</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> 10 Team Operator Seats</li>
                </ul>
              </div>
              <Link
                href="/auth/sign-up"
                className="w-full py-3 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-xs rounded-xl text-center transition-colors shadow-lg"
              >
                Start 14-Day Trial
              </Link>
            </div>

            <div className="p-8 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Enterprise</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">Custom</span>
                </div>
                <p className="text-xs text-zinc-400">For major banking institutions and national debt buyers.</p>
                <ul className="space-y-2 text-xs text-zinc-300 pt-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Unlimited Voice Minutes &amp; SIP Trunks</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Custom FinTech Gateway Webhooks</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Dedicated Compliance Auditor SLA</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-white" /> Unlimited Multi-Tenant Seats</li>
                </ul>
              </div>
              <Link
                href="/auth/sign-in"
                className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs rounded-xl text-center transition-colors border border-zinc-700"
              >
                Contact Enterprise Sales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 md:px-12 border-t border-zinc-800/80 text-xs text-zinc-500 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Headphones className="w-4 h-4 text-white" />
          <span className="font-bold text-white">ApexCollect AI SaaS</span>
          <span>© 2026. All rights reserved.</span>
        </div>
        <div className="flex items-center gap-6">
          <a href="#compliance" className="hover:text-zinc-300 transition-colors">FDCPA Compliance Notice</a>
          <Link href="/auth/sign-in" className="hover:text-zinc-300 transition-colors">Operator Login</Link>
        </div>
      </footer>
    </div>
  );
}
