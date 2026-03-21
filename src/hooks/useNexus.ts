'use client';

import { useState, useCallback, useRef } from 'react';
import { useVoice } from './useVoice';
import type { OrbState } from '../components/Orb';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface TranscriptLine {
  speaker: 'user' | 'ai';
  text: string;
}

const MAX_HISTORY = 10;

export function useNexus() {
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [transcriptLines, setTranscriptLines] = useState<TranscriptLine[]>([]);
  const [statusText, setStatusText] = useState('SISTEMA PRONTO');
  const isProcessing = useRef(false);

  const addTranscriptLine = useCallback((speaker: 'user' | 'ai', text: string) => {
    setTranscriptLines((prev) => [...prev, { speaker, text }]);
  }, []);

  const sendToAPI = useCallback(
    async (message: string, currentHistory: ChatMessage[]) => {
      try {
        setStatusText('PROCESSANDO...');
        setOrbState('idle');
        isProcessing.current = true;

        const trimmedHistory = currentHistory.slice(-MAX_HISTORY);

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, history: trimmedHistory }),
        });

        if (!res.ok) {
          throw new Error(`API error: ${res.status}`);
        }

        const data = await res.json();
        const reply: string = data.reply;
        const updatedHistory: ChatMessage[] = data.updatedHistory;

        setHistory(updatedHistory);
        addTranscriptLine('ai', reply);
        setStatusText('NEXUS RESPONDENDO');

        // Speak the response
        voice.speak(reply);

        return reply;
      } catch {
        setStatusText('ERRO DE CONEXÃO');
        setOrbState('idle');
        isProcessing.current = false;
        voice.speak('Sistema temporariamente offline.');
        return null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const voice = useVoice({
    onTranscript: (text: string) => {
      addTranscriptLine('user', text);
      setStatusText('ANALISANDO ENTRADA');
      sendToAPI(text, history);
    },
    onSpeakStart: () => {
      setOrbState('speaking');
      setStatusText('NEXUS RESPONDENDO');
    },
    onSpeakEnd: () => {
      setOrbState('idle');
      setStatusText('SISTEMA PRONTO');
      isProcessing.current = false;
    },
    onListenStart: () => {
      setOrbState('listening');
      setStatusText('OUVINDO...');
    },
    onListenEnd: () => {
      if (!isProcessing.current) {
        setOrbState('idle');
        setStatusText('SISTEMA PRONTO');
      }
    },
  });

  const handleOrbClick = useCallback(() => {
    if (orbState === 'speaking') return; // Don't interrupt while speaking

    if (orbState === 'listening') {
      voice.stopListening();
    } else {
      voice.startListening();
    }
  }, [orbState, voice]);

  const resetHistory = useCallback(() => {
    setHistory([]);
    setTranscriptLines([]);
    setStatusText('HISTÓRICO LIMPO');
    setOrbState('idle');
    // Cancel any ongoing speech
    if (typeof window !== 'undefined') {
      window.speechSynthesis.cancel();
    }
    setTimeout(() => setStatusText('SISTEMA PRONTO'), 2000);
  }, []);

  // External API for back-end integration
  const triggerAIResponse = useCallback(
    (text: string) => {
      addTranscriptLine('ai', text);
      voice.speak(text);
    },
    [addTranscriptLine, voice]
  );

  const onUserSpeech = useCallback(
    (transcript: string) => {
      addTranscriptLine('user', transcript);
      sendToAPI(transcript, history);
    },
    [addTranscriptLine, sendToAPI, history]
  );

  return {
    orbState,
    setOrbState,
    statusText,
    transcriptLines,
    handleOrbClick,
    resetHistory,
    isSupported: voice.isSupported,
    // External hooks
    triggerAIResponse,
    onUserSpeech,
  };
}
