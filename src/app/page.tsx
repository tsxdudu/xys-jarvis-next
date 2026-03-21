'use client';

import { useEffect } from 'react';
import Background from '../components/Background';
import Particles from '../components/Particles';
import Orb from '../components/Orb';
import Transcription from '../components/Transcription';
import { useNexus } from '../hooks/useNexus';

export default function Home() {
  const {
    orbState,
    statusText,
    transcriptLines,
    handleOrbClick,
    resetHistory,
    isSupported,
  } = useNexus();

  // ESC to reset history
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetHistory();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resetHistory]);

  // Preload voices for speech synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        window.speechSynthesis.getVoices();
      });
    }
  }, []);

  return (
    <main className="relative w-screen h-screen flex items-center justify-center overflow-hidden">
      {/* Decorative background */}
      <Background />

      {/* Floating particles */}
      <Particles orbState={orbState} />

      {/* Central content */}
      <div className="relative z-10 flex flex-col items-center gap-4">
        {/* The Orb */}
        <Orb state={orbState} onClick={handleOrbClick} />

        {/* NEXUS name */}
        <h1
          className="entrance-name text-[28px] tracking-[0.4em] font-light opacity-40"
          style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 300 }}
        >
          NEXUS
        </h1>

        {/* Status line */}
        <p
          className="entrance-status text-[11px] tracking-[0.25em] opacity-25 uppercase"
          style={{ fontFamily: "'Share Tech Mono', monospace" }}
        >
          {statusText}
        </p>

        {/* Speech API unsupported warning */}
        {!isSupported && (
          <p
            className="text-[10px] tracking-[0.2em] opacity-20 uppercase mt-2"
            style={{
              fontFamily: "'Share Tech Mono', monospace",
              color: 'var(--nexus-pink)',
            }}
          >
            SPEECH API INDISPONÍVEL — USE CHROME
          </p>
        )}
      </div>

      {/* Transcription overlay */}
      <Transcription lines={transcriptLines} />
    </main>
  );
}
