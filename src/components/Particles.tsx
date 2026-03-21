'use client';

import { useEffect, useRef, useCallback } from 'react';

interface ParticlesProps {
  orbState: 'idle' | 'listening' | 'speaking';
}

interface Particle {
  x: number;
  y: number;
  size: number;
  speed: number;
  opacity: number;
  maxOpacity: number;
}

export default function Particles({ orbState }: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animRef = useRef<number>(0);

  const createParticle = useCallback((w: number, h: number): Particle => {
    return {
      x: Math.random() * w,
      y: h + Math.random() * 50,
      size: 1 + Math.random() * 2,
      speed: 0.2 + Math.random() * 0.5,
      opacity: 0,
      maxOpacity: 0.05 + Math.random() * 0.1,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Initial particles
    const baseCount = 40;
    particlesRef.current = Array.from({ length: baseCount }, () =>
      createParticle(canvas.width, canvas.height)
    );
    // Randomize initial Y so they don't all start at bottom
    particlesRef.current.forEach(p => {
      p.y = Math.random() * canvas.height;
      p.opacity = p.maxOpacity * Math.random();
    });

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const isActive = orbState !== 'idle';
      const targetCount = isActive ? 70 : baseCount;

      // Add/remove particles dynamically
      while (particlesRef.current.length < targetCount) {
        particlesRef.current.push(createParticle(canvas.width, canvas.height));
      }

      particlesRef.current = particlesRef.current.filter(p => {
        // Move upward
        p.y -= p.speed * (isActive ? 1.5 : 1);

        // Fade in
        if (p.opacity < p.maxOpacity) {
          p.opacity += 0.002;
        }

        // Remove when off-screen
        if (p.y < -10) return false;

        // Draw
        const glow = isActive
          ? (orbState === 'speaking'
            ? `rgba(255, 62, 108, ${p.opacity})`
            : `rgba(0, 255, 224, ${p.opacity})`)
          : `rgba(0, 255, 224, ${p.opacity})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        return true;
      });

      // Replenish particles
      while (particlesRef.current.length < targetCount) {
        particlesRef.current.push(createParticle(canvas.width, canvas.height));
      }

      animRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animRef.current);
    };
  }, [orbState, createParticle]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none entrance-grid"
    />
  );
}
