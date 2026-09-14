'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Headphones, ShieldCheck, ArrowRight, Lock, Mail, Building2, User, AlertCircle } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setError(null);

    try {
      const res = await authClient.signUp.email({
        email,
        password,
        name: name || orgName || 'Recovery Officer',
      });

      if (res.error) {
        setError(res.error.message || 'Registration failed. Please try again.');
        setIsPending(false);
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during signup.');
      setIsPending(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-8 space-y-6 shadow-xl dark:shadow-2xl dark:shadow-black transition-colors">
        {/* Brand */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 flex items-center justify-center shadow-lg transition-colors">
            <Headphones className="w-6 h-6 text-white dark:text-zinc-950" />
          </div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white tracking-tight">Create SaaS Recovery Workspace</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Launch autonomous AI voice collection infrastructure</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-xl flex items-center gap-2 text-red-700 dark:text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="signup-name-input" className="block text-zinc-700 dark:text-zinc-300 font-medium mb-1">
              Full Officer Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-name-input"
                type="text"
                required
                placeholder="e.g. Alex Mercer"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-org-input" className="block text-zinc-700 dark:text-zinc-300 font-medium mb-1">
              Company / Agency Workspace Name
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-org-input"
                type="text"
                required
                placeholder="e.g. Veritas Recovery Partners"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email-input" className="block text-zinc-700 dark:text-zinc-300 font-medium mb-1">
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-email-input"
                type="email"
                required
                placeholder="officer@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password-input" className="block text-zinc-700 dark:text-zinc-300 font-medium mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 top-3" />
              <input
                id="signup-password-input"
                type="password"
                required
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3 bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-white dark:hover:bg-zinc-200 dark:text-zinc-950 font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <span>{isPending ? 'Provisioning Account...' : 'Deploy CRM Workspace'}</span>
            <ArrowRight className="w-4 h-4 text-white dark:text-zinc-950" />
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-500 dark:text-zinc-400 space-y-2 transition-colors">
          <div>
            Already have an account?{' '}
            <Link href="/auth/sign-in" className="text-zinc-900 dark:text-white font-semibold hover:underline">
              Sign in
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1 text-[11px] text-zinc-500">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>FDCPA Compliant &amp; SOC2 Type II Certified</span>
          </div>
        </div>
      </div>
    </div>
  );
}
