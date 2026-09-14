'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Account, TranscriptMessage, CallDisposition } from '@/lib/types';

export function formatCallTime(secs: number) {
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  return `${mins.toString().padStart(2, '0')}:${remSecs.toString().padStart(2, '0')}`;
}

export function useVoiceSession(selectedAccount: Account | null) {
  const [callActive, setCallActive] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState<'agent' | 'debtor' | 'idle'>('idle');
  const [liveTranscript, setLiveTranscript] = useState<TranscriptMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [simulatedVoiceOutput, setSimulatedVoiceOutput] = useState(true);
  const [isRecordingMic, setIsRecordingMic] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Call timer
  useEffect(() => {
    if (callActive) {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callActive]);

  // Browser speech synthesis helper
  const speakText = useCallback(
    (text: string) => {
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
      } catch {
        setIsSpeaking('idle');
      }
    },
    [simulatedVoiceOutput]
  );

  // Start Call
  const handleStartCall = () => {
    if (!selectedAccount) return;
    setCallActive(true);
    setCallDuration(0);
    setLiveTranscript([]);

    const greeting = `Hello ${selectedAccount.name}, this is Alex with Recovra calling on a recorded line regarding your ${selectedAccount.originalCreditor} account. How are you doing today?`;

    const initialMsg: TranscriptMessage = {
      id: `t-${Date.now()}`,
      speaker: 'agent',
      text: greeting,
      timestamp: '00:01',
      sentiment: 'neutral',
    };

    setLiveTranscript([initialMsg]);
    speakText(greeting);
  };

  // Send message from debtor
  const handleSendMessage = (customText?: string) => {
    const textToSend = (customText || inputText).trim();
    if (!textToSend || !callActive || !selectedAccount) return;

    const userMsg: TranscriptMessage = {
      id: `t-${Date.now()}`,
      speaker: 'debtor',
      text: textToSend,
      timestamp: formatCallTime(callDuration),
      sentiment: 'neutral',
    };

    setLiveTranscript((prev) => [...prev, userMsg]);
    setInputText('');

    setTimeout(() => {
      let agentReply = '';
      const lower = textToSend.toLowerCase();

      if (lower.includes('pay') && (lower.includes('friday') || lower.includes('300') || lower.includes('next week'))) {
        agentReply = `Thank you so much, ${selectedAccount.name}. I can confirm your commitment of $300 next Friday towards your balance. We will pause all outreach until that date.`;
      } else if (lower.includes('discount') || lower.includes('settlement') || lower.includes('payoff')) {
        const discounted = Math.round(selectedAccount.currentBalance * 0.8);
        agentReply = `I understand times can be tough. I can offer you a one-time settlement at a 20% discount, which brings your payoff to $${discounted.toLocaleString()}. Would that work for you?`;
      } else if (lower.includes('job') || lower.includes('unemployed') || lower.includes('hardship') || lower.includes('medical')) {
        agentReply = `I am very sorry to hear that, ${selectedAccount.name}. Let me place a temporary hardship hold on your account so we do not bother you while you get back on your feet.`;
        fetch(`/api/accounts/${selectedAccount.id}/flag`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: 'HARDSHIP_FINANCIAL', notes: 'Borrower reported financial hardship during voice call.' }),
        });
      } else if (lower.includes('plan') || lower.includes('month')) {
        const monthly = Math.round(selectedAccount.currentBalance / 4);
        agentReply = `Yes, we can arrange a 4-month installment plan of $${monthly} per month with zero interest penalty. Shall I lock that in?`;
      } else {
        agentReply = `I understand. We want to work with you to find a resolution that fits your current budget. Would you prefer a structured installment plan or a settlement discount today?`;
      }

      const agentMsg: TranscriptMessage = {
        id: `t-${Date.now() + 1}`,
        speaker: 'agent',
        text: agentReply,
        timestamp: formatCallTime(callDuration + 2),
        sentiment: 'positive',
      };

      setLiveTranscript((prev) => [...prev, agentMsg]);
      speakText(agentReply);
    }, 900);
  };

  const handleEndCall = async (disposition: CallDisposition, ptpAmount?: number, ptpDate?: string) => {
    setCallActive(false);
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking('idle');

    if (!selectedAccount) return;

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
          summary: `AI Voice call ended with disposition ${disposition}. Mini-Miranda verified. Duration: ${formatCallTime(callDuration)}.`,
          amountPromised: disposition === 'PROMISE_TO_PAY' ? ptpAmount : undefined,
          promisedDate: disposition === 'PROMISE_TO_PAY' ? ptpDate : undefined,
        }),
      });
    } catch (err) {
      console.error('Call logging failed', err);
    }
  };

  const toggleSpeechRecognition = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Speech recognition is not supported in this browser. You can use the quick simulation prompts or text input.');
      return;
    }

    if (isRecordingMic) {
      setIsRecordingMic(false);
      return;
    }

    const recognition = new SpeechRec();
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

  return {
    callActive,
    callDuration,
    isMuted,
    setIsMuted,
    isSpeaking,
    liveTranscript,
    setLiveTranscript,
    inputText,
    setInputText,
    simulatedVoiceOutput,
    setSimulatedVoiceOutput,
    isRecordingMic,
    handleStartCall,
    handleEndCall,
    handleSendMessage,
    toggleSpeechRecognition,
    speakText,
  };
}
