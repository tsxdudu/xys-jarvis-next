'use client';

import { useEffect, useRef, useCallback, useState } from 'react';

export type OrbState = 'idle' | 'listening' | 'speaking';

interface OrbProps {
  state: OrbState;
  onClick: () => void;
}

export default function Orb({ state, onClick }: OrbProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [magnetOffset, setMagnetOffset] = useState({ x: 0, y: 0 });
  const barHeights = useRef<number[]>([8, 8, 8, 8, 8, 8, 8]);
  const [bars, setBars] = useState<number[]>([8, 8, 8, 8, 8, 8, 8]);
  const animRef = useRef<number>(0);

  // Magnetic cursor effect
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxDistance = 200;

    if (distance < maxDistance) {
      const strength = (1 - distance / maxDistance) * 8;
      setMagnetOffset({
        x: (dx / distance) * strength,
        y: (dy / distance) * strength,
      });
    } else {
      setMagnetOffset({ x: 0, y: 0 });
    }
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [handleMouseMove]);

  // Waveform animation
  useEffect(() => {
    const animateBars = () => {
      const newHeights = barHeights.current.map((_, i) => {
        if (state === 'idle') {
          // Gentle breathing — slight variation
          return 6 + Math.sin(Date.now() / 800 + i * 0.5) * 3;
        } else if (state === 'listening') {
          // Lively audio-like dancing
          return 8 + Math.random() * 35;
        } else {
          // Speaking — fast rhythmic
          return 10 + Math.random() * 40;
        }
      });
      barHeights.current = newHeights;
      setBars([...newHeights]);
      animRef.current = requestAnimationFrame(animateBars);
    };

    animateBars();
    return () => cancelAnimationFrame(animRef.current);
  }, [state]);

  const stateClass =
    state === 'listening'
      ? 'is-listening'
      : state === 'speaking'
        ? 'is-speaking'
        : '';

  return (
    <div
      ref={containerRef}
      className={`orb-container entrance-orb ${stateClass}`}
      onClick={onClick}
      style={{
        transform: `translate(${magnetOffset.x}px, ${magnetOffset.y}px)`,
      }}
      role="button"
      aria-label={
        state === 'idle'
          ? 'Ativar NEXUS'
          : state === 'listening'
            ? 'NEXUS ouvindo'
            : 'NEXUS falando'
      }
      tabIndex={0}
    >
      {/* Ring 1 — outermost */}
      <div className="orb-ring orb-ring--1" />

      {/* Ring 2 — middle */}
      <div className="orb-ring orb-ring--2" />

      {/* Ring 3 — innermost */}
      <div className="orb-ring orb-ring--3" />

      {/* Core */}
      <div className="orb-core">
        {/* Waveform bars */}
        {bars.map((h, i) => (
          <div
            key={i}
            className="wave-bar"
            style={{ height: `${h}px` }}
          />
        ))}

        {/* Scan line */}
        <div className="scan-line" />
      </div>
    </div>
  );
}
