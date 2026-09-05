'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Headphones, ShieldCheck, ArrowRight, Lock, Mail, Building2, User } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(() => {
      router.push('/dashboard');
    });
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 space-y-6 shadow-2xl shadow-black">
        {/* Brand */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-950 flex items-center justify-center shadow-lg">
            <Headphones className="w-6 h-6 text-zinc-950" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">Create SaaS Recovery Workspace</h1>
          <p className="text-xs text-zinc-400">Launch autonomous AI voice collection infrastructure</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="signup-name-input" className="block text-zinc-300 font-medium mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-name-input"
                type="text"
                required
                placeholder="Sarah Jenkins"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-org-input" className="block text-zinc-300 font-medium mb-1">Agency / Creditor Organization</label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-org-input"
                type="text"
                required
                placeholder="Apex Financial Recovery LLC"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email-input" className="block text-zinc-300 font-medium mb-1">Work Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-email-input"
                type="email"
                required
                placeholder="sarah@agency.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password-input" className="block text-zinc-300 font-medium mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-password-input"
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3 bg-white hover:bg-zinc-200 text-zinc-950 font-bold rounded-xl shadow-lg shadow-white/5 transition-colors flex items-center justify-center gap-2 mt-2"
          >
            <span>{isPending ? 'Creating Tenant...' : 'Start Free 14-Day Trial'}</span>
            <ArrowRight className="w-4 h-4 text-zinc-950" />
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-800 text-center text-xs text-zinc-400 space-y-2">
          <div>
            Already registered?{' '}
            <Link href="/auth/sign-in" className="text-white font-semibold hover:underline">
              Sign In
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-500">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>FDCPA Compliant Infrastructure &amp; Dedicated Tenant Storage</span>
          </div>
        </div>
      </div>
    </div>
  );
}
