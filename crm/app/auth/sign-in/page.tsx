'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Headphones, ShieldCheck, ArrowRight, Lock, Mail, Building2 } from 'lucide-react';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@apexrecovery.com');
  const [password, setPassword] = useState('••••••••••••');
  const [organization, setOrganization] = useState('Apex Financial Recovery (Enterprise)');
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
          <h1 className="text-xl font-bold text-white tracking-tight">Sign in to ApexCollect</h1>
          <p className="text-xs text-zinc-400">Enterprise Voice Recovery &amp; Debt Resolution SaaS</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="auth-org-select" className="block text-zinc-300 font-medium mb-1">Organization Workspace</label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <select
                id="auth-org-select"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="Apex Financial Recovery (Enterprise)">Apex Financial Recovery (Enterprise)</option>
                <option value="Cascade Recovery Group (Growth)">Cascade Recovery Group (Growth)</option>
                <option value="Veritas Global Solutions">Veritas Global Solutions</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="auth-email-input" className="block text-zinc-300 font-medium mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="auth-email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password-input" className="block text-zinc-300 font-medium mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="auth-password-input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3 bg-white hover:bg-zinc-200 text-zinc-950 font-bold rounded-xl shadow-lg shadow-white/5 transition-colors flex items-center justify-center gap-2"
          >
            <span>{isPending ? 'Authenticating...' : 'Sign In to Workspace'}</span>
            <ArrowRight className="w-4 h-4 text-zinc-950" />
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-800 text-center text-xs text-zinc-400 space-y-2">
          <div>
            Don&apos;t have an account?{' '}
            <Link href="/auth/sign-up" className="text-white font-semibold hover:underline">
              Create organization
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-500">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Encrypted Identity &amp; Tenant Isolation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
