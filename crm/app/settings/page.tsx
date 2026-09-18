'use client';

import React, { useState, useEffect, useRef } from 'react';
import useSWR, { mutate } from 'swr';
import {
  Clock,
  RotateCcw,
  ShieldCheck,
  Check,
  Loader2,
  Sliders,
  AlertCircle,
  PhoneForwarded,
  Sparkles,
  Building2,
  Cloud,
} from 'lucide-react';
import { QueueSettings } from '@/lib/types';
import { fetcher } from '@/lib/fetcher';
import { PageHeader } from '@/components/layout/PageHeader';

const PRESET_INTERVALS = [
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '45 min', value: 45 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
  { label: '4 hours', value: 240 },
  { label: '24 hours', value: 1440 },
];

const PRESET_ATTEMPTS = [1, 2, 3, 4, 5];

export default function SettingsPage() {
  // Queue Settings SWR
  const { data: settings, isLoading: isQueueLoading } = useSWR<QueueSettings>(
    '/api/settings',
    fetcher,
    { revalidateOnFocus: false }
  );

  // Form states
  const [companyName, setCompanyName] = useState<string>('Recovra');
  const [intervalMinutes, setIntervalMinutes] = useState<number>(60);
  const [maxAttempts, setMaxAttempts] = useState<number>(3);
  const [autoEnabled, setAutoEnabled] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const initialLoadedRef = useRef(false);
  const lastSavedRef = useRef<{
    companyName: string;
    intervalMinutes: number;
    maxAttempts: number;
    autoEnabled: boolean;
  } | null>(null);

  useEffect(() => {
    if (settings && !initialLoadedRef.current) {
      const initialCompany = settings.companyName || settings.brandName || 'Recovra';
      const initialInterval = settings.reattemptIntervalMinutes || 60;
      const initialAttempts = settings.maxReattempts || 3;
      const initialAuto = settings.autoReattemptEnabled ?? true;

      setCompanyName(initialCompany);
      setIntervalMinutes(initialInterval);
      setMaxAttempts(initialAttempts);
      setAutoEnabled(initialAuto);

      lastSavedRef.current = {
        companyName: initialCompany,
        intervalMinutes: initialInterval,
        maxAttempts: initialAttempts,
        autoEnabled: initialAuto,
      };
      initialLoadedRef.current = true;
    }
  }, [settings]);

  // Debounced auto-save effect
  useEffect(() => {
    if (!initialLoadedRef.current || !lastSavedRef.current) return;

    const currentData = {
      companyName: companyName.trim() || 'Recovra',
      intervalMinutes,
      maxAttempts,
      autoEnabled,
    };

    const hasChanged =
      currentData.companyName !== lastSavedRef.current.companyName ||
      currentData.intervalMinutes !== lastSavedRef.current.intervalMinutes ||
      currentData.maxAttempts !== lastSavedRef.current.maxAttempts ||
      currentData.autoEnabled !== lastSavedRef.current.autoEnabled;

    if (!hasChanged) return;

    setSaveStatus('saving');
    setSaveError(null);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reattemptIntervalMinutes: currentData.intervalMinutes,
            maxReattempts: currentData.maxAttempts,
            autoReattemptEnabled: currentData.autoEnabled,
            companyName: currentData.companyName,
            brandName: currentData.companyName,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Failed to update settings');
        }

        const updated = await res.json();
        lastSavedRef.current = currentData;
        mutate('/api/settings', updated, false);
        mutate('/api/queue');
        setSaveStatus('saved');
        setTimeout(() => {
          setSaveStatus((prev) => (prev === 'saved' ? 'idle' : prev));
        }, 2500);
      } catch (err: any) {
        setSaveStatus('error');
        setSaveError(err.message || 'Auto-save failed');
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [companyName, intervalMinutes, maxAttempts, autoEnabled]);

  const formatIntervalDisplay = (minutes: number) => {
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes === 0) {
      return `${hours} hour${hours === 1 ? '' : 's'}`;
    }
    return `${hours}h ${remainingMinutes}m`;
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings"
        description="Manage your brand identity, voice outreach policies, and unanswered call retry configuration."
      />

      {/* Auto-Save Status Bar */}
      <div className="flex items-center justify-end border-b border-zinc-200 dark:border-zinc-800 pb-2">
        <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 transition-colors">
          {saveStatus === 'saving' && (
            <span className="text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-500" />
              <span>Saving changes...</span>
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span>All changes autosaved</span>
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-red-600 dark:text-red-400 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
              <span>{saveError || 'Save failed'}</span>
            </span>
          )}
          {saveStatus === 'idle' && (
            <span className="text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5" />
              <span>Autosave active</span>
            </span>
          )}
        </div>
      </div>

      {isQueueLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 text-zinc-400 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Setting: Brand & Company Identity */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-xs transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Brand &amp; Organization Name</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    The company name spoken by the AI voice agent when calling debtors (&ldquo;I am calling from &#123;company name&#125;&rdquo;).
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
                {companyName.trim() || 'Recovra'}
              </span>
            </div>

            <div className="pt-2 space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="company-name-input" className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                  Company / Brand Name
                </label>
                <input
                  id="company-name-input"
                  type="text"
                  maxLength={100}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Financial, Apex Capital, Recovra"
                  className="w-full max-w-md px-3.5 py-2 text-xs font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400 placeholder:text-zinc-400"
                />
              </div>

              {/* Dynamic Spoken Script Live Preview */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  Spoken Intro Script Preview
                </div>
                <p className="font-mono text-[11px] text-zinc-800 dark:text-zinc-200 italic">
                  &ldquo;Hello, this is Alex calling from <span className="font-bold underline decoration-zinc-400 underline-offset-2 text-zinc-950 dark:text-white not-italic">{companyName.trim() || 'Recovra'}</span>. Am I speaking with [Debtor Name]?&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Policy Overview Callout */}
          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-[#121214] border border-zinc-200 dark:border-[#222226] flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shrink-0 shadow-xs">
              <PhoneForwarded className="w-5 h-5" />
            </div>
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-zinc-900 dark:text-white text-sm">
                Call Reattempt Engine Policy
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                When a borrower fails to answer or an outbound attempt routes to voicemail, Recovra
                automatically places the debtor account into the reattempt queue based on your
                configured cadence below.
              </p>
            </div>
          </div>

          {/* Setting 1: Reattempt Time Gap */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-xs transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Reattempt Time Gap</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Minimum waiting duration between consecutive unanswered call attempts.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
                {formatIntervalDisplay(intervalMinutes)}
              </span>
            </div>

            {/* Quick Presets */}
            <div className="space-y-2 pt-2">
              <div className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Preset intervals</div>
              <div className="flex flex-wrap gap-2">
                {PRESET_INTERVALS.map((preset) => {
                  const isSelected = intervalMinutes === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setIntervalMinutes(preset.value)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white shadow-xs'
                          : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Input */}
            <div className="pt-2 flex items-center gap-3">
              <span className="text-xs text-zinc-500 font-medium">Or custom minutes:</span>
              <input
                type="number"
                min={5}
                max={10080}
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(Math.max(5, parseInt(e.target.value) || 5))}
                className="w-28 px-3 py-1.5 text-xs font-semibold rounded-lg bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-zinc-400"
              />
              <span className="text-xs text-zinc-400">minutes</span>
            </div>
          </div>

          {/* Setting 2: Number of Reattempts */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-xs transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Maximum Reattempts</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Maximum number of times Recovra will reattempt calling an unanswered debtor account.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
                {maxAttempts} {maxAttempts === 1 ? 'attempt' : 'attempts'} max
              </span>
            </div>

            {/* Attempt Presets */}
            <div className="space-y-2 pt-2">
              <div className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Number of tries</div>
              <div className="grid grid-cols-5 gap-2">
                {PRESET_ATTEMPTS.map((count) => {
                  const isSelected = maxAttempts === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setMaxAttempts(count)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white shadow-xs'
                          : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                      }`}
                    >
                      {count} {count === 1 ? 'Try' : 'Tries'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                FDCPA / TCPA Compliance: Keeping reattempt caps within 3-4 attempts protects portfolio outreach reputation.
              </span>
            </div>
          </div>

          {/* Setting 3: Auto-Reattempt Scheduler Active */}
          <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-xs transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Autonomous Queue Scheduling</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Automatically enqueue unanswered calls into the reattempt backlog.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAutoEnabled(!autoEnabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  autoEnabled ? 'bg-zinc-900 dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                    autoEnabled
                      ? 'translate-x-6 bg-white dark:bg-zinc-900'
                      : 'translate-x-1 bg-white dark:bg-zinc-400'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Live Dynamic Policy Summary */}
          <div className="p-4 rounded-xl bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong>Current Rule:</strong> Unanswered accounts will reattempt up to{' '}
                <strong>{maxAttempts} times</strong>, spaced{' '}
                <strong>{formatIntervalDisplay(intervalMinutes)}</strong> apart.
              </span>
            </div>
          </div>

          {/* Error Message if Auto-Save Fails */}
          {saveStatus === 'error' && saveError && (
            <div className="p-3.5 rounded-xl bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
              {saveError}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

