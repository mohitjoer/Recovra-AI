'use client';

import React from 'react';
import { Phone, PhoneOff, Mic, MicOff } from 'lucide-react';
import { Account, CallDisposition } from '@/lib/types';

interface DialerCallStatusProps {
  selectedAccount: Account | null;
  callActive: boolean;
  callDuration: number;
  formatTime: (secs: number) => string;
  isSpeaking: 'agent' | 'debtor' | 'idle';
  isMuted: boolean;
  setIsMuted: (val: boolean) => void;
  handleStartCall: () => void;
  handleEndCall: (disposition: CallDisposition) => void;
  simulatedVoiceOutput: boolean;
  setSimulatedVoiceOutput: (val: boolean) => void;
}

const WAVE_BARS = [
  { active: 'h-12', inactive: 'h-3' },
  { active: 'h-16', inactive: 'h-4' },
  { active: 'h-10', inactive: 'h-2' },
  { active: 'h-14', inactive: 'h-5' },
  { active: 'h-16', inactive: 'h-3' },
  { active: 'h-11', inactive: 'h-4' },
  { active: 'h-14', inactive: 'h-2' },
];

function AudioVisualizer({
  callActive,
  isSpeaking,
}: {
  callActive: boolean;
  isSpeaking: 'agent' | 'debtor' | 'idle';
}) {
  if (!callActive) {
    return (
      <div className="flex flex-col items-center gap-2 text-zinc-400 text-xs">
        <div className="w-12 h-12 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-400">
          <Phone className="w-5 h-5" />
        </div>
        <span>Ready to initiate AI voice session</span>
      </div>
    );
  }

  const speaking = isSpeaking !== 'idle';
  return (
    <div className="flex items-center gap-1.5 h-16">
      {WAVE_BARS.map((bar, i) => (
        <div
          key={i}
          className={`w-1.5 bg-white rounded-full ${
            speaking ? `audio-bar ${bar.active}` : `${bar.inactive} opacity-30`
          }`}
        />
      ))}
    </div>
  );
}

function CallActiveControls({
  callDuration,
  formatTime,
  isMuted,
  setIsMuted,
  onEndCall,
}: {
  callDuration: number;
  formatTime: (secs: number) => string;
  isMuted: boolean;
  setIsMuted: (val: boolean) => void;
  onEndCall: () => void;
}) {
  return (
    <div className="flex items-center gap-4 relative z-10">
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950 border border-zinc-800 text-xs text-zinc-300">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
        </span>
        <span className="font-mono font-bold text-white">{formatTime(callDuration)}</span>
      </div>

      <button
        onClick={() => setIsMuted(!isMuted)}
        aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
        className={`p-3 rounded-full border transition-colors ${
          isMuted ? 'bg-zinc-800 border-zinc-600 text-zinc-200' : 'bg-zinc-900 border-zinc-700 text-zinc-200'
        }`}
      >
        {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </button>

      <button
        onClick={onEndCall}
        className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs border border-zinc-600 shadow-lg transition-colors active:scale-95"
      >
        <PhoneOff className="w-4 h-4 text-white" />
        <span>End &amp; Save Call</span>
      </button>
    </div>
  );
}

function CallIdleControls({ onStartCall }: { onStartCall: () => void }) {
  return (
    <button
      onClick={onStartCall}
      className="flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-sm shadow-xl shadow-white/5 transition-colors active:scale-95"
    >
      <Phone className="w-4 h-4 animate-bounce text-zinc-950" />
      <span>Connect Voice Agent</span>
    </button>
  );
}

export function DialerCallStatus({
  selectedAccount,
  callActive,
  callDuration,
  formatTime,
  isSpeaking,
  isMuted,
  setIsMuted,
  handleStartCall,
  handleEndCall,
  simulatedVoiceOutput,
  setSimulatedVoiceOutput,
}: DialerCallStatusProps) {
  return (
    <div className="p-6 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden">
      {/* Target Debtor Card */}
      <div className="space-y-1 relative z-10">
        <div className="flex items-center justify-center gap-2">
          <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">{selectedAccount?.id}</span>
          <span className="text-zinc-600">•</span>
          <span className="text-xs text-zinc-300 font-semibold">{selectedAccount?.originalCreditor}</span>
        </div>
        <h2 className="text-2xl font-bold text-white">{selectedAccount?.name}</h2>
        <div className="text-xs text-zinc-400">
          Phone: <span className="text-zinc-200">{selectedAccount?.phone}</span> • Balance:{' '}
          <span className="text-white font-bold">
            ${selectedAccount?.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Audio Wave Visualizer */}
      <div className="h-24 flex items-center justify-center gap-1.5 relative z-10 w-full">
        <AudioVisualizer callActive={callActive} isSpeaking={isSpeaking} />
      </div>

      {/* Call State & Controls */}
      {callActive ? (
        <CallActiveControls
          callDuration={callDuration}
          formatTime={formatTime}
          isMuted={isMuted}
          setIsMuted={setIsMuted}
          onEndCall={() => handleEndCall('PROMISE_TO_PAY')}
        />
      ) : (
        <CallIdleControls onStartCall={handleStartCall} />
      )}

      {/* Audio Voice Toggle */}
      <div className="pt-2 flex items-center gap-2 text-[11px] text-zinc-400">
        <label htmlFor="voice-output-checkbox" className="flex items-center gap-1.5 cursor-pointer">
          <input
            id="voice-output-checkbox"
            type="checkbox"
            checked={simulatedVoiceOutput}
            onChange={(e) => setSimulatedVoiceOutput(e.target.checked)}
            className="rounded bg-zinc-950 border-zinc-800 text-white"
          />
          <span>Voice Audio Synthesis (Agent Speech)</span>
        </label>
      </div>
    </div>
  );
}
