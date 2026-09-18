'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Send, Loader2, FileText } from 'lucide-react';
import { Account } from '@/lib/types';
import { ACCOUNT_STATUS_META } from '@/app/accounts/page';

interface AccountDossierDrawerProps {
  account: Account;
  onClose: () => void;
  onAccountUpdated: (updated: Account) => void;
}

export function AccountDossierDrawer({
  account,
  onClose,
  onAccountUpdated,
}: AccountDossierDrawerProps) {
  const [noteText, setNoteText] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    setIsSavingNote(true);
    const newNote = {
      id: `n-${Date.now()}`,
      text: noteText.trim(),
      date: new Date().toISOString().split('T')[0],
      author: 'Recovery Officer',
    };
    const updatedNotes = [newNote, ...(account.notes || [])];

    try {
      const res = await fetch(`/api/accounts/${account.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: updatedNotes }),
      });
      if (res.ok) {
        const updated = await res.json();
        onAccountUpdated(updated);
        setNoteText('');
      }
    } catch (err) {
      console.error('Failed to add note', err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const statusMeta = ACCOUNT_STATUS_META[account.status] || ACCOUNT_STATUS_META.ACTIVE;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end m-0 p-0">
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close drawer"
        tabIndex={-1}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity border-none p-0 w-full h-full cursor-default text-left"
      />

      {/* Drawer Container strictly pinned to right edge */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Account Details - ${account.name}`}
        className="fixed inset-y-0 right-0 left-auto m-0 ml-auto z-[101] w-full max-w-xl md:max-w-2xl bg-white dark:bg-[#09090b] border-l border-zinc-200 dark:border-[#1e1e22] shadow-2xl flex flex-col h-full max-h-screen overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* Drawer Header */}
        <div className="p-6 border-b border-zinc-200 dark:border-[#1e1e22] flex items-center justify-between shrink-0 bg-zinc-50/50 dark:bg-[#0c0c0e]">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200">
                {account.id}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${statusMeta.className}`}
              >
                {statusMeta.label}
              </span>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white truncate">
              {account.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-xl hover:bg-zinc-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Inline Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-3 px-4 rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Phone</span>
              <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {account.phone}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Email</span>
              <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate block">
                {account.email || 'None'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Country</span>
              <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate block">
                {account.country || 'United States'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Balance</span>
              <span className="font-bold text-zinc-900 dark:text-white">
                ${account.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-zinc-400 block">Aging</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {account.daysPastDue}d ({account.bucket.replace(/_/g, ' ')})
              </span>
            </div>
          </div>

          {/* Financial & Settlement Terms */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Balance &amp; Settlement Architecture
            </h3>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Original Creditor:</span>
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {account.originalCreditor}
                </span>
              </div>
              {account.overdueAmount != null && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">Overdue Balance:</span>
                  <span className="font-semibold font-mono text-zinc-900 dark:text-white">
                    ${account.overdueAmount.toFixed(2)}
                  </span>
                </div>
              )}
              {account.predueAmount != null && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">Pre-due (Upcoming) Balance:</span>
                  <span className="font-mono text-zinc-700 dark:text-zinc-300">
                    ${account.predueAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Original Balance:</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                  ${account.originalBalance.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-600 dark:text-zinc-400">Max Approved Discount:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {account.maxDiscountPercent}% ($
                  {Math.round(
                    account.currentBalance * (1 - account.maxDiscountPercent / 100)
                  ).toLocaleString()}{' '}
                  payoff)
                </span>
              </div>
              {account.promiseToPay && (
                <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <span className="text-zinc-600 dark:text-zinc-400">Active Promise to Pay:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ${account.promiseToPay.amount.toFixed(2)} on {account.promiseToPay.date} (
                    {account.promiseToPay.status})
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Account Activity & Notes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Account Notes &amp; Audit Trail
              </h3>
              <span className="text-[10px] text-zinc-500">
                {(account.notes || []).length} recorded
              </span>
            </div>

            {/* Add Note Input */}
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Add account note"
                placeholder="Add operational or workout note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddNote();
                }}
                className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-700"
              />
              <button
                disabled={isSavingNote || !noteText.trim()}
                onClick={handleAddNote}
                className="px-3 py-2 bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 rounded-xl text-xs font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50 flex items-center gap-1 cursor-pointer"
              >
                {isSavingNote ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Save</span>
              </button>
            </div>

            {/* Notes List */}
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {(account.notes || []).length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  No notes logged for this debtor account yet.
                </p>
              ) : (
                account.notes.map((note) => (
                  <div
                    key={note.id}
                    className="p-3 rounded-xl bg-zinc-50 dark:bg-[#121215] border border-zinc-200 dark:border-[#1e1e24] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                        {note.author}
                      </span>
                      <span>{note.date}</span>
                    </div>
                    <p className="text-zinc-800 dark:text-zinc-200">{note.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-4 border-t border-zinc-200 dark:border-[#1e1e22] flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#09090b]">
          <Link href="/logs">
            <button className="px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>View Audit Logs</span>
            </button>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
