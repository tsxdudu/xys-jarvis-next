'use client';

import { useEffect, useState, useRef, useCallback } from 'react';

interface TranscriptionProps {
  lines: { speaker: 'user' | 'ai'; text: string }[];
}

export default function Transcription({ lines }: TranscriptionProps) {
  const [displayedLines, setDisplayedLines] = useState<
    { speaker: 'user' | 'ai'; text: string; typed: string; fading: boolean }[]
  >([]);
  const fadeTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const lineCounter = useRef(0);

  const startFadeTimer = useCallback((key: number) => {
    // Clear existing timer for this key
    if (fadeTimers.current.has(key)) {
      clearTimeout(fadeTimers.current.get(key)!);
    }
    const timer = setTimeout(() => {
      setDisplayedLines(prev =>
        prev.map(l =>
          (l as unknown as { _key: number })._key === key ? { ...l, fading: true } : l
        )
      );
      // Remove after fade animation
      setTimeout(() => {
        setDisplayedLines(prev =>
          prev.filter(l => (l as unknown as { _key: number })._key !== key)
        );
      }, 1000);
    }, 6000);
    fadeTimers.current.set(key, timer);
  }, []);

  useEffect(() => {
    if (lines.length === 0) return;

    const latestLine = lines[lines.length - 1];
    const key = ++lineCounter.current;

    // Add new line with empty typed text
    const newLine = {
      speaker: latestLine.speaker,
      text: latestLine.text,
      typed: '',
      fading: false,
      _key: key,
    };

    setDisplayedLines(prev => [...prev, newLine as unknown as typeof prev[0]]);

    // Typewriter effect
    let charIndex = 0;
    const typeInterval = setInterval(() => {
      charIndex++;
      if (charIndex <= latestLine.text.length) {
        setDisplayedLines(prev =>
          prev.map(l =>
            (l as unknown as { _key: number })._key === key
              ? { ...l, typed: latestLine.text.slice(0, charIndex) }
              : l
          )
        );
      } else {
        clearInterval(typeInterval);
        startFadeTimer(key);
      }
    }, 30);

    return () => {
      clearInterval(typeInterval);
    };
  }, [lines.length, lines, startFadeTimer]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      fadeTimers.current.forEach(timer => clearTimeout(timer));
    };
  }, []);

  if (displayedLines.length === 0) return null;

  return (
    <div className="absolute left-1/2 -translate-x-1/2 top-[calc(50%+160px)] w-[600px] max-w-[90vw] z-20 flex flex-col gap-2">
      {displayedLines.map((line, i) => (
        <div
          key={i}
          className={`transcript-line font-[var(--font-share-tech)] text-[13px] tracking-wider ${
            line.fading ? 'transcript-fade-out' : ''
          }`}
          style={{ fontFamily: "'Share Tech Mono', monospace" }}
        >
          <span
            className={
              line.speaker === 'user'
                ? 'text-white/30'
                : 'text-[var(--nexus-cyan)]'
            }
          >
            {line.speaker === 'user' ? 'YOU › ' : 'NX › '}
          </span>
          <span
            className={
              line.speaker === 'user'
                ? 'text-white/50'
                : 'text-[var(--nexus-cyan)]/80'
            }
          >
            {line.typed}
          </span>
          {line.typed.length < line.text.length && (
            <span
              className="inline-block w-[2px] h-[14px] ml-[2px] align-middle"
              style={{
                backgroundColor:
                  line.speaker === 'user'
                    ? 'rgba(255,255,255,0.3)'
                    : 'var(--nexus-cyan)',
                animation: 'typewriter-blink 0.6s infinite',
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
