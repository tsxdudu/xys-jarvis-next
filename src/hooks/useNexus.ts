'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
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
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [voiceId, setVoiceId] = useState('ErXwobaYiN019PkySvjV'); // Default Antoni (Homem 1)
  const isMutedRef = useRef(false);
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
        const action = data.action;

        setHistory(updatedHistory);
        // addTranscriptLine('ai', reply);
        setStatusText('NEXUS RESPONDENDO');

        if (action) {
          if (action.name === 'openWebsite') {
            let url = action.args.url;
            if (!url.startsWith('http')) url = 'https://' + url;
            window.open(url, '_blank');
          } else if (action.name === 'playMusic') {
            const query = action.args.query;
            fetch('/api/youtube?q=' + encodeURIComponent(query))
              .then(res => res.json())
              .then(apiData => {
                 if (apiData.videoId) setYoutubeVideoId(apiData.videoId);
              })
              .catch(err => console.error('Failed to fetch video:', err));
          }
        }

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

  const startListeningRef = useRef<() => void>(() => {});

  const historyRef = useRef(history);
  useEffect(() => { historyRef.current = history; }, [history]);

  const voice = useVoice({
    isMuted,
    voiceId,
    onTranscript: useCallback((text: string) => {
      if (isMutedRef.current) return;
      const cleaned = text.trim();
      if (!cleaned) return;
      setStatusText('ANALISANDO ENTRADA');
      sendToAPI(cleaned, historyRef.current);
    }, [sendToAPI]),

    onSpeakStart: useCallback(() => {
      setOrbState('speaking');
      setStatusText('NEXUS RESPONDENDO');
    }, []),

    onSpeakEnd: useCallback(() => {
      setOrbState('idle');
      setStatusText('SISTEMA PRONTO');
      isProcessing.current = false;
      if (!isMutedRef.current) {
        setTimeout(() => startListeningRef.current(), 100);
      }
    }, []),

    onListenStart: useCallback(() => {
      if (isMutedRef.current) return;
      setOrbState('listening');
      setStatusText('OUVINDO...');
    }, []),

    onListenEnd: useCallback((error?: string) => {
      if (!isProcessing.current) {
        setOrbState('idle');
        setStatusText('SISTEMA PRONTO');
      }
    }, []),
  });
  startListeningRef.current = voice.startListening;

  const handleOrbClick = useCallback(() => {
    if (orbState === 'speaking') {
      if (typeof window !== 'undefined') window.speechSynthesis.cancel();
      isProcessing.current = false;
      voice.startListening();
      return;
    }

    if (orbState === 'listening') {
      voice.stopListening();
    } else if (!isMutedRef.current) {
      voice.startListening();
    }
  }, [orbState, voice]);

  const resetHistory = useCallback(() => {
    setHistory([]);
    setTranscriptLines([]);
    setStatusText('HISTÓRICO LIMPO');
    setOrbState('idle');
    if (typeof window !== 'undefined') {
      window.speechSynthesis.cancel();
    }
    setTimeout(() => {
      setStatusText('SISTEMA PRONTO');
      if (!isMutedRef.current) {
        voice.startListening();
      }
    }, 2000);
  }, [voice, isMuted]);

  const triggerAIResponse = useCallback(
    (text: string) => {
      // addTranscriptLine('ai', text);
      voice.speak(text);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voice]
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
    isMuted,
    setIsMuted: (muted: boolean) => {
      setIsMuted(muted);
      isMutedRef.current = muted;
      if (muted) {
        voice.stopListening();
        setOrbState('idle');
      } else if (!isProcessing.current) {
        setOrbState('idle');
        voice.startListening();
      }
    },
    triggerAIResponse,
    onUserSpeech,
    startListening: voice.startListening,
    youtubeVideoId,
    setYoutubeVideoId,
    voiceId,
    setVoiceId,
  };
}
