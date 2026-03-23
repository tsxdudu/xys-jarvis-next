'use client';

import { useCallback, useRef, useState, useEffect } from 'react';

interface UseVoiceOptions {
  isMuted?: boolean;
  voiceId?: string;
  onTranscript: (text: string) => void;
  onSpeakStart: () => void;
  onSpeakEnd: () => void;
  onListenStart: () => void;
  onListenEnd: (error?: string) => void;
}

export function useVoice({
  isMuted = false,
  voiceId,
  onTranscript,
  onSpeakStart,
  onSpeakEnd,
  onListenStart,
  onListenEnd,
}: UseVoiceOptions) {
  const [isSupported, setIsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const isMutedRef = useRef(isMuted);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let ws: WebSocket;
    
    const connectWS = () => {
      ws = new WebSocket('ws://localhost:8000/ws');
      wsRef.current = ws;

      ws.onopen = () => {
        setIsListening(true);
        if(!isMutedRef.current) onListenStart();
      };

      ws.onmessage = (event) => {
        if (isMutedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'listen_start') {
            setIsListening(true);
            onListenStart();
          } else if (data.type === 'listen_end') {
            setIsListening(false);
            onListenEnd();
          } else if (data.type === 'transcript') {
            onTranscript(data.text);
          }
        } catch (e) {
          console.error("Erro parsing WS", e);
        }
      };

      ws.onerror = (e) => {
        console.error('WebSocket do Jarvis Error:', e);
        setIsListening(false);
        onListenEnd('Erro conexao Python');
      };

      ws.onclose = () => {
        setIsListening(false);
        onListenEnd('Desconectado');
        // Tentativa de reconectar a cada 3 segundos se o backend cair
        setTimeout(connectWS, 3000);
      };
    };

    connectWS();

    return () => {
      if (ws) {
        ws.onclose = null; // evita loop
        ws.close();
      }
    };
  }, [onTranscript, onListenStart, onListenEnd]);

  const startListening = useCallback(() => {
    // Como o Python ouve de forma global via WS, "startListening" no frontend 
    // agora age mais como um estado local, mas a conexão se mantem.
    if(wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      if(!isMutedRef.current) onListenStart();
    }
  }, [onListenStart]);

  const stopListening = useCallback(() => {
    if(wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      onListenEnd();
    }
  }, [onListenEnd]);

  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const speak = useCallback(
    async (text: string) => {
      if (typeof window === 'undefined') return;

      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current.currentTime = 0;
      }
      window.speechSynthesis.cancel();

      onSpeakStart();

      try {
        const res = await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voiceId })
        });

        if (!res.ok) throw new Error('ElevenLabs TTS failed');

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        currentAudioRef.current = audio;

        audio.onended = () => {
          onSpeakEnd();
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          onSpeakEnd();
          URL.revokeObjectURL(url);
        };

        await audio.play();
      } catch (err) {
        console.error('NEXUS TTS Error (Fallback to Web Speech):', err);
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.05;
        utterance.pitch = 1.15;

        const isFemale = voiceId === '21m00Tcm4TlvDq8ikWAM' || voiceId === 'AZnzlk1XvdvUeBnXmlld';
        const voices = window.speechSynthesis.getVoices();
        
        let bestVoice;
        
        // Try to respect the gender selection using Web Speech API name heuristic
        if (isFemale) {
           bestVoice = voices.find((v) => v.lang.startsWith('pt') && /maria|luciana|vitoria|female|woman|mulher/i.test(v.name));
        } else {
           bestVoice = voices.find((v) => v.lang.startsWith('pt') && /daniel|thiago|ricardo|male|man|homem/i.test(v.name));
        }

        // Fallbacks
        if (!bestVoice) bestVoice = voices.find((v) => v.lang.startsWith('pt') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Online')));
        if (!bestVoice) bestVoice = voices.find((v) => v.lang.startsWith('pt'));
        
        if (bestVoice) utterance.voice = bestVoice;

        utterance.onend = () => onSpeakEnd();
        utterance.onerror = () => onSpeakEnd();

        window.speechSynthesis.speak(utterance);
      }
    },
    [onSpeakStart, onSpeakEnd, voiceId]
  );

  return {
    isSupported,
    isListening,
    startListening,
    stopListening,
    speak,
  };
}
