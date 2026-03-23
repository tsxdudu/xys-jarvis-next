"use client";

import { useEffect, useState } from "react";

export default function TitleBar() {
  const [isElectron, setIsElectron] = useState(false);

  useEffect(() => {
    // Check if we are running in electron environment by looking for window.require
    if (typeof window !== "undefined" && 'require' in window) {
      setIsElectron(true);
    }
  }, []);

  const handleAction = (action: string) => {
    if (typeof window !== "undefined" && 'require' in window) {
      const { ipcRenderer } = (window as any).require("electron");
      ipcRenderer.send(action);
    }
  };

  if (!isElectron) return null; // Don't show in regular browser

  return (
    <div 
      className="flex justify-between items-center w-full min-h-8 max-h-8 bg-black/40 backdrop-blur-md text-gray-400 text-xs select-none z-[100] border-b border-white/5" 
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      <div className="flex items-center pl-4 gap-2">
        <svg fill="currentColor" viewBox="0 0 24 24" className="w-3 h-3 text-[#00f0ff]/70">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        </svg>
      </div>
      <div className="flex h-full items-center gap-2 pr-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
        <button onClick={() => handleAction("minimize")} className="w-8 h-5 rounded hover:bg-white/10 transition-colors flex items-center justify-center group">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="group-hover:text-white"><path d="M5 12h14"/></svg>
        </button>
        <button onClick={() => handleAction("maximize")} className="w-8 h-5 rounded hover:bg-white/10 transition-colors flex items-center justify-center group">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="group-hover:text-white"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/></svg>
        </button>
        <button onClick={() => handleAction("close")} className="w-8 h-5 rounded hover:bg-red-500/80 text-gray-400 hover:text-white transition-colors flex items-center justify-center">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>
  );
}
