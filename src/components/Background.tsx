'use client';

export default function Background() {
  return (
    <>
      {/* Grid lines fading at edges */}
      <div className="grid-bg entrance-grid" />

      {/* Noise grain texture */}
      <div className="noise-overlay" />

      {/* L-bracket corners */}
      <div className="l-bracket l-bracket--tl" />
      <div className="l-bracket l-bracket--tr" />
      <div className="l-bracket l-bracket--bl" />
      <div className="l-bracket l-bracket--br" />
    </>
  );
}
