'use client';

import { useRef, useCallback, useState, useEffect } from 'react';
// @ts-ignore
import ReactBitsOrb from './ReactBitsOrb';

export type OrbState = 'idle' | 'listening' | 'speaking';

interface OrbProps {
  state: OrbState;
  onClick: () => void;
}

export default function Orb({ state, onClick }: OrbProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Determine properties based on state
  // Cyan: Hue ~175, Pink: Hue ~340
  // React Bits Orb might use specific Hue calculations, base color in Shader is purple/blue
  // Adjust hue:
  // idle -> cyan-ish offset (-60)
  // listening -> cyan bright (0)
  // speaking -> pink/red (offset +150)
  
  let hue = 0;
  let hoverIntensity = 0.5;
  let rotateOnHover = true;

  if (state === 'idle') {
    hue = -30; // Closer to cyan from base blue/purple
    hoverIntensity = 0.2;
  } else if (state === 'listening') {
    hue = -30; // Pulse cyan
    hoverIntensity = 1.0;
  } else if (state === 'speaking') {
    hue = 200; // Shift entirely to pink/red
    hoverIntensity = 1.5;
  }

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center cursor-pointer transition-transform duration-300 entrance-orb"
      onClick={onClick}
      style={{
        width: 'min(800px, 90vw)',
        height: 'min(800px, 90vh)',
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
      <div className="absolute inset-0" style={{ pointerEvents: 'none' }}>
        <ReactBitsOrb
          hue={hue}
          hoverIntensity={hoverIntensity}
          rotateOnHover={rotateOnHover}
          forceHoverState={state !== 'idle'}
          backgroundColor="transparent"
        />
      </div>
    </div>
  );
}
