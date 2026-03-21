'use client';

import { useCallback, useRef, useState, useEffect } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SpeechRecognitionType = any;

interface UseVoiceOptions {
  onTranscript: (text: string) => void;
  onSpeakStart: () => void;
  onSpeakEnd: () => void;
  onListenStart: () => void;
  onListenEnd: () => void;
}

export function useVoice({
  onTranscript,
  onSpeakStart,
  onSpeakEnd,
  onListenStart,
  onListenEnd,
}: UseVoiceOptions) {
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionType | null>(null);
  const [isListening, setIsListening] = useState(false);

  // Check speech API support
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    const SpeechRecognitionAPI = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      onListenStart();
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onTranscript(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      onListenEnd();
    };

    recognition.onend = () => {
      setIsListening(false);
      onListenEnd();
    };

    recognitionRef.current = recognition;
  }, [onTranscript, onListenStart, onListenEnd]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.start();
    } catch {
      // Already started
    }
  }, []);

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch {
      // Not started
    }
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (typeof window === 'undefined') return;

      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 0.92;
      utterance.pitch = 0.8;

      // Try to find a pt-BR voice, preferring male
      const voices = window.speechSynthesis.getVoices();
      const maleVoice = voices.find(
        (v) => v.lang.startsWith('pt') && /male/i.test(v.name)
      );
      const anyPtVoice = voices.find((v) => v.lang.startsWith('pt'));
      if (maleVoice) utterance.voice = maleVoice;
      else if (anyPtVoice) utterance.voice = anyPtVoice;

      utterance.onstart = () => onSpeakStart();
      utterance.onend = () => onSpeakEnd();
      utterance.onerror = () => onSpeakEnd();

      window.speechSynthesis.speak(utterance);
    },
    [onSpeakStart, onSpeakEnd]
  );

  return {
    isSupported,
    isListening,
    startListening,
    stopListening,
    speak,
  };
}
