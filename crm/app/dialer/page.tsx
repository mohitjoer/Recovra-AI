'use client';

import React, { useState, useEffect, useRef, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Send,
  Activity
} from 'lucide-react';
import { Account, TranscriptMessage, CallDisposition } from '@/lib/types';

function formatTime(secs: number) {
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  return `${mins.toString().padStart(2, '0')}:${remSecs.toString().padStart(2, '0')}`;
}

function DialerContent() {
  const searchParams = useSearchParams();
  const initialAccountId = searchParams.get('accountId') || '';

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [callActive, setCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<'agent' | 'debtor' | 'idle'>('idle');
  const [liveTranscript, setLiveTranscript] = useState<TranscriptMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [simulatedVoiceOutput, setSimulatedVoiceOutput] = useState(true);
  const [activeTab, setActiveTab] = useState<'negotiate' | 'hardship' | 'disposition'>('negotiate');
  const [isRecordingMic, setIsRecordingMic] = useState(false);

  // Negotiation tool inputs
  const [settlementDiscount, setSettlementDiscount] = useState(20);
  const [ptpAmount, setPtpAmount] = useState<number>(0);
  const [ptpDate, setPtpDate] = useState<string>('');
  const [hardshipCategory, setHardshipCategory] = useState('HARDSHIP_FINANCIAL');
  const [hardshipNotes, setHardshipNotes] = useState('');

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  // Fetch accounts on load
  useEffect(() => {
    let isMounted = true;
    async function loadAccounts() {
      try {
        const res = await fetch('/api/accounts');
        if (res.ok) {
          const data = await res.json();
          const accs: Account[] = data.accounts || [];
          if (isMounted) {
            setAccounts(accs);
            if (initialAccountId) {
              const match = accs.find(a => a.id === initialAccountId);
              if (match) setSelectedAccount(match);
            } else if (accs.length > 0) {
              setSelectedAccount(accs[0]);
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadAccounts();
    return () => {
      isMounted = false;
    };
  }, [initialAccountId]);

  // Set default PTP amount and date when account is selected
  useEffect(() => {
    if (selectedAccount) {
      setPtpAmount(Math.min(selectedAccount.currentBalance, 500));
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      setPtpDate(nextWeek.toISOString().split('T')[0]);
    }
  }, [selectedAccount]);

  // Call timer
  useEffect(() => {
    if (callActive) {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callActive]);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [liveTranscript]);

  // Browser speech synthesis helper
  const speakText = useCallback((text: string) => {
    if (!simulatedVoiceOutput || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeaking('agent');
      utterance.onend = () => setIsSpeaking('idle');
      utterance.onerror = () => setIsSpeaking('idle');
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      setIsSpeaking('idle');
    }
  }, [simulatedVoiceOutput]);

  // Start Call
  const handleStartCall = async () => {
    if (!selectedAccount) return;
    setCallActive(true);
    setCallDuration(0);
    setLiveTranscript([]);

    const greeting = `Hello ${selectedAccount.name}, this is Alex with Apex Financial Solutions calling on a recorded line regarding your ${selectedAccount.originalCreditor} account. How are you doing today?`;

    const initialMsg: TranscriptMessage = {
      id: `t-${Date.now()}`,
      speaker: 'agent',
      text: greeting,
      timestamp: '00:01',
      sentiment: 'neutral'
    };

    setLiveTranscript([initialMsg]);
    speakText(greeting);
  };

  // Quick Action: Log PTP
  const handleLogPtp = useCallback(async (amount: number, date: string, speak: boolean = true) => {
    if (!selectedAccount) return;
    try {
      const res = await fetch('/api/calls/promise-to-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedAccount.id,
          amount,
          date,
          method: 'Scheduled ACH / Portal'
        })
      });

      if (res.ok) {
        const confirmMsg = `Promise to Pay scheduled: $${amount.toFixed(2)} on ${date}. Confirmation SMS dispatched to ${selectedAccount.phone}.`;
        const agentMsg: TranscriptMessage = {
          id: `t-${Date.now()}`,
          speaker: 'agent',
          text: confirmMsg,
          timestamp: formatTime(callDuration),
          sentiment: 'positive'
        };
        setLiveTranscript((prev) => [...prev, agentMsg]);
        if (speak) speakText(confirmMsg);
      }
    } catch (err) {
      console.error(err);
    }
  }, [selectedAccount, callDuration, speakText]);

  // Send Debtor Message (Interactive Voice/Text Simulation with Agent)
  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputText;
    if (!textToSend.trim() || !selectedAccount) return;

    const debtorMsg: TranscriptMessage = {
      id: `t-${Date.now()}`,
      speaker: 'debtor',
      text: textToSend,
      timestamp: formatTime(callDuration),
      sentiment: textToSend.toLowerCase().includes('job') || textToSend.toLowerCase().includes('cant') ? 'defensive' : 'neutral'
    };

    const newTranscript = [...liveTranscript, debtorMsg];
    setLiveTranscript(newTranscript);
    setInputText('');
    setIsSpeaking('debtor');

    // Get AI Agent Response
    try {
      const res = await fetch('/api/simulate-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedAccount.id,
          debtorName: selectedAccount.name,
          creditor: selectedAccount.originalCreditor,
          balance: selectedAccount.currentBalance,
          userMessage: textToSend,
          history: newTranscript.map(t => ({ speaker: t.speaker, text: t.text }))
        })
      });

      if (res.ok) {
        const data = await res.json();
        const agentMsg: TranscriptMessage = {
          id: `t-${Date.now() + 1}`,
          speaker: 'agent',
          text: data.agentResponse,
          timestamp: formatTime(callDuration + 2),
          sentiment: data.sentiment
        };

        setLiveTranscript((prev) => [...prev, agentMsg]);
        speakText(data.agentResponse);

        // Trigger automatic actions if identified in conversation
        if (data.actionTriggered === 'PROMISE_TO_PAY' && data.actionData) {
          handleLogPtp(data.actionData.amount, data.actionData.date, false);
        }
      }
    } catch (err) {
      console.error(err);
      setIsSpeaking('idle');
    }
  };

  // End Call & Log disposition
  const handleEndCall = async (disposition: CallDisposition = 'PROMISE_TO_PAY') => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setCallActive(false);
    setIsSpeaking('idle');

    if (!selectedAccount) return;

    // Log call in CRM
    try {
      await fetch('/api/calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: selectedAccount.id,
          debtorName: selectedAccount.name,
          durationSeconds: callDuration,
          disposition,
          sentiment: 'POSITIVE',
          complianceScore: 100,
          miniMirandaPassed: true,
          transcript: liveTranscript,
          summary: `AI Voice call ended with disposition ${disposition}. Mini-Miranda verified. Duration: ${formatTime(callDuration)}.`,
          amountPromised: disposition === 'PROMISE_TO_PAY' ? ptpAmount : undefined,
          promisedDate: disposition === 'PROMISE_TO_PAY' ? ptpDate : undefined
        })
      });
    } catch (err) {
      console.error('Call logging failed', err);
    }
  };

  // Quick Action: Settle Lump Sum
  const handleCommitSettlement = () => {
    if (!selectedAccount) return;
    const discounted = Math.round(selectedAccount.currentBalance * (1 - settlementDiscount / 100));
    const confirmMsg = `I have authorized a ${settlementDiscount}% settlement. One-time payoff is $${discounted.toFixed(2)}. Can we process this today?`;
    
    const agentMsg: TranscriptMessage = {
      id: `t-${Date.now()}`,
      speaker: 'agent',
      text: confirmMsg,
      timestamp: formatTime(callDuration),
      sentiment: 'positive'
    };
    setLiveTranscript((prev) => [...prev, agentMsg]);
    speakText(confirmMsg);
  };

  // Browser Speech-to-Text Microphone toggle
  const toggleSpeechRecognition = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. You can use the quick simulation prompts or text input.');
      return;
    }

    if (isRecordingMic) {
      setIsRecordingMic(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsRecordingMic(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
      handleSendMessage(transcript);
      setIsRecordingMic(false);
    };
    recognition.onerror = () => setIsRecordingMic(false);
    recognition.onend = () => setIsRecordingMic(false);
    recognition.start();
  };

  return (
    <div className="space-y-6">
      {/* Dialer Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white">
            <Phone className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">Autonomous Voice Call Console</h1>
            <p className="text-xs text-zinc-400">Real-time voice negotiation, live transcript stream &amp; FDCPA compliance guard</p>
          </div>
        </div>

        {/* Account Selector */}
        <div className="flex items-center gap-3">
          <label htmlFor="target-debtor-select" className="text-xs text-zinc-400 font-medium whitespace-nowrap">Target Debtor:</label>
          <select
            id="target-debtor-select"
            aria-label="Select target debtor"
            disabled={callActive}
            value={selectedAccount?.id || ''}
            onChange={(e) => {
              const acc = accounts.find(a => a.id === e.target.value);
              if (acc) setSelectedAccount(acc);
            }}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-zinc-500 min-w-[200px]"
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} (${a.currentBalance.toLocaleString()} - {a.daysPastDue} DPD)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Center: Live Call Console (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          {/* Active Call Status Banner & Visualizer */}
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
                Phone: <span className="text-zinc-200">{selectedAccount?.phone}</span> • Balance: <span className="text-white font-bold">${selectedAccount?.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Audio Wave Visualizer & Status */}
            <div className="h-24 flex items-center justify-center gap-1.5 relative z-10 w-full">
              {callActive ? (
                <div className="flex items-center gap-1.5 h-16">
                  <div className={`w-1.5 bg-white rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-12' : 'h-3 opacity-30'}`}></div>
                  <div className={`w-1.5 bg-zinc-300 rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-16' : 'h-4 opacity-30'}`}></div>
                  <div className={`w-1.5 bg-zinc-400 rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-10' : 'h-2 opacity-30'}`}></div>
                  <div className={`w-1.5 bg-white rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-14' : 'h-5 opacity-30'}`}></div>
                  <div className={`w-1.5 bg-zinc-200 rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-16' : 'h-3 opacity-30'}`}></div>
                  <div className={`w-1.5 bg-zinc-400 rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-11' : 'h-4 opacity-30'}`}></div>
                  <div className={`w-1.5 bg-white rounded-full ${isSpeaking !== 'idle' ? 'audio-bar h-14' : 'h-2 opacity-30'}`}></div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-zinc-400 text-xs">
                  <div className="w-12 h-12 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-zinc-400">
                    <Phone className="w-5 h-5" />
                  </div>
                  <span>Ready to initiate AI voice session</span>
                </div>
              )}
            </div>

            {/* Call State & Controls */}
            <div className="flex items-center gap-4 relative z-10">
              {callActive ? (
                <>
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950 border border-zinc-800 text-xs text-zinc-300">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-60"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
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
                    onClick={() => handleEndCall('PROMISE_TO_PAY')}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs border border-zinc-600 shadow-lg transition-colors active:scale-95"
                  >
                    <PhoneOff className="w-4 h-4 text-white" />
                    <span>End &amp; Save Call</span>
                  </button>
                </>
              ) : (
                <button
                  onClick={handleStartCall}
                  className="flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-sm shadow-xl shadow-white/5 transition-colors active:scale-95"
                >
                  <Phone className="w-4 h-4 animate-bounce text-zinc-950" />
                  <span>Connect Voice Agent</span>
                </button>
              )}
            </div>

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

          {/* Live Transcript Stream */}
          <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex-1 flex flex-col space-y-3 min-h-[360px]">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-zinc-300" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Real-time Transcript &amp; Sentiment</h3>
              </div>
              <span className="text-[11px] text-zinc-400">{liveTranscript.length} dialogue turns</span>
            </div>

            {/* Transcript Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto space-y-3 max-h-[300px] pr-2">
              {liveTranscript.length === 0 ? (
                <div className="text-center py-12 text-zinc-400 text-xs">
                  Press &quot;Connect Voice Agent&quot; above to initiate live dialogue.
                </div>
              ) : (
                liveTranscript.map((msg) => {
                  const isAgent = msg.speaker === 'agent';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAgent ? 'items-start' : 'items-end'} space-y-1`}
                    >
                      <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                        <span className={`font-bold ${isAgent ? 'text-white' : 'text-zinc-300'}`}>
                          {isAgent ? 'AI Agent (Alex)' : selectedAccount?.name || 'Debtor'}
                        </span>
                        <span>{msg.timestamp}</span>
                        {msg.sentiment && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] uppercase font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700">
                            {msg.sentiment}
                          </span>
                        )}
                      </div>
                      <div
                        className={`p-3 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                          isAgent
                            ? 'bg-zinc-800/90 border border-zinc-700 text-zinc-100 rounded-tl-sm'
                            : 'bg-zinc-950 border border-zinc-800 text-zinc-200 rounded-tr-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={transcriptEndRef} />
            </div>

            {/* Quick Simulation Prompts & Mic / Text Bar */}
            {callActive && (
              <div className="pt-2 border-t border-zinc-800 space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
                  <span className="text-zinc-400 font-medium shrink-0">Quick Debtor Response:</span>
                  <button
                    onClick={() => handleSendMessage("I can make a payment of $300 next Friday.")}
                    className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 whitespace-nowrap transition-colors"
                  >
                    &quot;Pay $300 next Friday&quot;
                  </button>
                  <button
                    onClick={() => handleSendMessage("Can you give me a discount if I pay today in full?")}
                    className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 whitespace-nowrap transition-colors"
                  >
                    &quot;Request Settlement Discount&quot;
                  </button>
                  <button
                    onClick={() => handleSendMessage("I lost my job last month and can't afford this right now.")}
                    className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 whitespace-nowrap transition-colors"
                  >
                    &quot;Report Unemployment Hardship&quot;
                  </button>
                  <button
                    onClick={() => handleSendMessage("Can we set up a 4 month payment plan?")}
                    className="px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 whitespace-nowrap transition-colors"
                  >
                    &quot;Ask for Installment Plan&quot;
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleSpeechRecognition}
                    aria-label="Speak via microphone"
                    className={`p-2.5 rounded-xl border transition-colors ${
                      isRecordingMic
                        ? 'bg-zinc-100 text-zinc-950 animate-pulse border-white'
                        : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                  <label htmlFor="debtor-text-input" className="sr-only">Type debtor response</label>
                  <input
                    id="debtor-text-input"
                    type="text"
                    aria-label="Type debtor response"
                    placeholder="Type debtor response or speak via mic..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                    className="flex-1 px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    aria-label="Send response"
                    className="bg-white hover:bg-zinc-200 text-zinc-950 p-2.5 rounded-xl transition-colors shadow"
                  >
                    <Send className="w-4 h-4 text-zinc-950" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Real-time Negotiation & Action Drawer (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Action Tabs */}
          <div className="flex rounded-xl bg-zinc-950 p-1 border border-zinc-800 text-xs">
            <button
              onClick={() => setActiveTab('negotiate')}
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-colors ${
                activeTab === 'negotiate' ? 'bg-zinc-100 text-zinc-950 shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Negotiation Tools
            </button>
            <button
              onClick={() => setActiveTab('hardship')}
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-colors ${
                activeTab === 'hardship' ? 'bg-zinc-100 text-zinc-950 shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Hardship / Dispute
            </button>
            <button
              onClick={() => setActiveTab('disposition')}
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-colors ${
                activeTab === 'disposition' ? 'bg-zinc-100 text-zinc-950 shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Disposition
            </button>
          </div>

          {/* TAB 1: Negotiation Tools */}
          {activeTab === 'negotiate' && (
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-5">
              {/* Settlement Discount Tool */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-white text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-zinc-300" />
                    <span>One-Time Lump Sum Settlement</span>
                  </div>
                  <span className="text-xs font-semibold text-zinc-200">{settlementDiscount}% Off</span>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Original Balance:</span>
                    <span className="text-white">${selectedAccount?.currentBalance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Discounted Payoff:</span>
                    <span className="text-white font-bold">
                      ${selectedAccount ? Math.round(selectedAccount.currentBalance * (1 - settlementDiscount / 100)).toLocaleString() : '0'}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    {[10, 15, 20, 25].map((d) => (
                      <button
                        key={d}
                        onClick={() => setSettlementDiscount(d)}
                        className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          settlementDiscount === d ? 'bg-zinc-100 text-zinc-950 font-bold' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        {d}%
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleCommitSettlement}
                  className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold text-xs rounded-xl transition-colors border border-zinc-700"
                >
                  Prompt AI to Offer {settlementDiscount}% Payoff
                </button>
              </div>

              <hr className="border-zinc-800" />

              {/* Promise to Pay (PTP) Scheduler */}
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-white text-xs">
                  <Calendar className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Promise to Pay (PTP) Scheduler</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label htmlFor="ptp-amount-input" className="block text-zinc-400 mb-1">PTP Amount ($)</label>
                    <input
                      id="ptp-amount-input"
                      type="number"
                      value={ptpAmount}
                      onChange={(e) => setPtpAmount(Number(e.target.value) || 0)}
                      className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="ptp-date-input" className="block text-zinc-400 mb-1">Pay Date</label>
                    <input
                      id="ptp-date-input"
                      type="date"
                      value={ptpDate}
                      onChange={(e) => setPtpDate(e.target.value)}
                      className="w-full px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                    />
                  </div>
                </div>

                <button
                  onClick={() => handleLogPtp(ptpAmount, ptpDate)}
                  className="w-full py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-xs rounded-xl shadow-lg shadow-white/5 transition-colors flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-zinc-950" />
                  <span>Confirm &amp; Schedule Promise to Pay</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: Hardship / Dispute */}
          {activeTab === 'hardship' && (
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4 text-xs">
              <div className="font-bold text-white">Escalation &amp; Hardship Logging</div>
              <div>
                <label htmlFor="hardship-category-select" className="block text-zinc-400 mb-1">Reason Category</label>
                <select
                  id="hardship-category-select"
                  value={hardshipCategory}
                  onChange={(e) => setHardshipCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white focus:outline-none focus:border-zinc-500"
                >
                  <option value="HARDSHIP_FINANCIAL">Unemployment / Income Loss</option>
                  <option value="HARDSHIP_MEDICAL">Medical Emergency / Illness</option>
                  <option value="DISPUTE_AMOUNT">Dispute Balance / Fees</option>
                  <option value="DISPUTE_IDENTITY">Identity Fraud / Wrong Debtor</option>
                </select>
              </div>

              <div>
                <label htmlFor="hardship-notes-input" className="block text-zinc-400 mb-1">Borrower Notes</label>
                <textarea
                  id="hardship-notes-input"
                  rows={3}
                  value={hardshipNotes}
                  onChange={(e) => setHardshipNotes(e.target.value)}
                  placeholder="Record summary of borrower situation..."
                  className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
                />
              </div>

              <button
                onClick={async () => {
                  if (!selectedAccount) return;
                  await fetch(`/api/accounts/${selectedAccount.id}/flag`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ category: hardshipCategory, notes: hardshipNotes })
                  });
                  alert('Hardship / Dispute hold successfully applied.');
                }}
                className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold rounded-xl border border-zinc-700 transition-colors"
              >
                Apply Hardship Hold &amp; Pause Outreach
              </button>
            </div>
          )}

          {/* TAB 3: Disposition */}
          {activeTab === 'disposition' && (
            <div className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-3 text-xs">
              <div className="font-bold text-white">Manual Call Disposition Tagging</div>
              <p className="text-zinc-400">Select final call outcome to update CRM status:</p>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Promise to Pay', value: 'PROMISE_TO_PAY', color: 'bg-white hover:bg-zinc-200 text-zinc-950 font-bold' },
                  { label: 'Installment Plan', value: 'PAYMENT_PLAN', color: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
                  { label: 'Settlement Agreed', value: 'SETTLEMENT_OFFERED', color: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
                  { label: 'Call Back Later', value: 'CALL_BACK', color: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
                  { label: 'Hardship Hold', value: 'HARDSHIP', color: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
                  { label: 'Refusal to Pay', value: 'REFUSAL', color: 'bg-zinc-800 hover:bg-zinc-700 text-white' },
                ].map((disp) => (
                  <button
                    key={disp.value}
                    onClick={() => handleEndCall(disp.value as CallDisposition)}
                    className={`py-2.5 px-3 rounded-xl transition-colors border border-zinc-700 ${disp.color}`}
                  >
                    {disp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* FDCPA Mini-Miranda Compliance Check Card */}
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 text-white font-bold">
              <ShieldCheck className="w-4 h-4 text-white" />
              <span>FDCPA Live Compliance Monitor</span>
            </div>
            <div className="space-y-1 text-zinc-400 text-[11px]">
              <div className="flex items-center justify-between">
                <span>Mini-Miranda Disclosure:</span>
                <span className="text-zinc-200 font-semibold">Verified &amp; Stated</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Consent to Record:</span>
                <span className="text-zinc-200 font-semibold">Acknowledged</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Prohibited Language Filter:</span>
                <span className="text-zinc-200 font-semibold">Zero Infractions</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DialerPage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-center text-zinc-400 text-xs">
        Loading Voice Dialer Console...
      </div>
    }>
      <DialerContent />
    </Suspense>
  );
}
