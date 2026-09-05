'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  History,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Search,
  FileText,
  X,
  PhoneCall
} from 'lucide-react';
import { CallRecord } from '@/lib/types';

export default function HistoryPage() {
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isMounted = true;
    async function loadCalls() {
      try {
        const res = await fetch('/api/calls');
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setCalls(data.calls || []);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadCalls();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredCalls = calls.filter(c =>
    c.debtorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.accountId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.disposition.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Call History &amp; FDCPA Audits</h1>
          <p className="text-sm text-zinc-400">Complete immutable record of AI voice interactions, transcripts, and compliance scores.</p>
        </div>
        <Link
          href="/dialer"
          className="inline-flex items-center gap-2 bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-white/5 transition-colors self-start sm:self-auto"
        >
          <PhoneCall className="w-4 h-4 text-zinc-950" />
          <span>Launch New Call</span>
        </Link>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center gap-3">
        <label htmlFor="history-search-input" className="sr-only">Filter call logs</label>
        <Search className="w-4 h-4 text-zinc-400" />
        <input
          id="history-search-input"
          type="text"
          aria-label="Filter call logs by debtor, account ID, or disposition"
          placeholder="Filter call logs by debtor, account ID, or disposition..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-transparent border-none text-xs text-white placeholder-zinc-500 focus:outline-none"
        />
      </div>

      {/* Calls Table */}
      <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-zinc-400 border-b border-zinc-800 uppercase tracking-wider font-semibold">
              <tr>
                <th className="pb-3 pl-2">Session ID / Debtor</th>
                <th className="pb-3">Disposition</th>
                <th className="pb-3">Duration</th>
                <th className="pb-3">Sentiment</th>
                <th className="pb-3">FDCPA Score</th>
                <th className="pb-3">Date / Time</th>
                <th className="pb-3 text-right pr-2">Transcript</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
              {filteredCalls.map((call) => (
                <tr
                  key={call.id}
                  onClick={() => setSelectedCall(call)}
                  className="hover:bg-zinc-800/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 pl-2">
                    <div className="font-bold text-white text-sm">{call.debtorName}</div>
                    <div className="text-[11px] text-zinc-400">{call.id} • {call.accountId}</div>
                  </td>
                  <td className="py-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      call.disposition === 'PROMISE_TO_PAY' ? 'bg-zinc-100 text-zinc-950 font-bold' :
                      'bg-zinc-800 text-zinc-300 border border-zinc-700'
                    }`}>
                      {call.disposition.replace(/_/g, ' ')}
                    </span>
                    {call.amountPromised && (
                      <div className="text-[11px] text-zinc-200 font-semibold mt-1">
                        ${call.amountPromised.toFixed(2)} (due {call.promisedDate})
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 font-mono">
                    {Math.floor(call.durationSeconds / 60)}m {call.durationSeconds % 60}s
                  </td>
                  <td className="py-3.5">
                    <span className="text-zinc-300 font-medium capitalize">{call.sentiment}</span>
                  </td>
                  <td className="py-3.5">
                    <span className="inline-flex items-center gap-1 text-white font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 text-white" />
                      {call.complianceScore}%
                    </span>
                  </td>
                  <td className="py-3.5 text-zinc-400">
                    {call.startTime.slice(0, 10)} {call.startTime.slice(11, 16)}
                  </td>
                  <td className="py-3.5 text-right pr-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCall(call);
                      }}
                      className="inline-flex items-center gap-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border border-zinc-700"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Review</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filteredCalls.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-zinc-500 text-xs">
                    No call logs recorded yet in SQLite ledger. Initiate a call from the AI Dialer to record live sessions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transcript Review Modal */}
      {selectedCall && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700">
                  {selectedCall.id}
                </span>
                <h2 className="text-base font-bold text-white mt-1">Call Audit: {selectedCall.debtorName} ({selectedCall.accountId})</h2>
              </div>
              <button
                onClick={() => setSelectedCall(null)}
                aria-label="Close call audit"
                className="text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Call Metrics Summary */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Disposition</span>
                <div className="font-bold text-white mt-0.5">{selectedCall.disposition.replace(/_/g, ' ')}</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Compliance</span>
                <div className="font-bold text-white mt-0.5">{selectedCall.complianceScore}% Passed</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Call Duration</span>
                <div className="font-bold text-white mt-0.5">{Math.floor(selectedCall.durationSeconds / 60)}m {selectedCall.durationSeconds % 60}s</div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300">
              <strong className="text-white">AI Summary: </strong>
              {selectedCall.summary}
            </div>

            {/* Transcript Area */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 border border-zinc-800 rounded-xl p-4 bg-zinc-950">
              <div className="text-[11px] font-bold text-zinc-400 uppercase">Verbatim Voice Session Transcript:</div>
              {selectedCall.transcript.map((t) => (
                <div key={t.id} className="text-xs space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className={`font-bold ${t.speaker === 'agent' ? 'text-white' : 'text-zinc-300'}`}>
                      {t.speaker === 'agent' ? 'AI Specialist (Alex)' : selectedCall.debtorName}
                    </span>
                    <span className="text-[10px] text-zinc-400">{t.timestamp}</span>
                  </div>
                  <p className="text-zinc-200 pl-2 border-l border-zinc-800">{t.text}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedCall(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-xl border border-zinc-700 transition-colors"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
