'use client';

import { useEffect } from 'react';
import Background from '../components/Background';
import Particles from '../components/Particles';
import Orb from '../components/Orb';
import Toolbar from '../components/Toolbar';
import { useNexus } from '../hooks/useNexus';
import { useState } from 'react';


export default function Home() {
  const {
    orbState,
    handleOrbClick,
    resetHistory,
    isSupported,
    onUserSpeech,
    triggerAIResponse,
    startListening,
    isMuted,
    setIsMuted,
    youtubeVideoId,
    setYoutubeVideoId,
    voiceId,
    setVoiceId,
  } = useNexus();

  const handleSendLink = (link: string) => {
    try {
      const url = new URL(link);
      let isYoutube = false;
      let videoId = null;

      if (url.hostname.includes('youtube.com')) {
        isYoutube = true;
        videoId = url.searchParams.get('v');
        if (!videoId && url.pathname.startsWith('/shorts/')) {
          videoId = url.pathname.split('/shorts/')[1].split('?')[0];
        }
      } else if (url.hostname.includes('youtu.be')) {
        isYoutube = true;
        videoId = url.pathname.slice(1).split('?')[0];
      }
      
      if (isYoutube && videoId) {
        setYoutubeVideoId(videoId);
        triggerAIResponse('Reproduzindo vídeo.');
      } else {
        window.open(url.href, '_blank', 'noopener,noreferrer');
        const domainName = url.hostname.replace('www.', '').split('.')[0];
        const capitalizedDomain = domainName.charAt(0).toUpperCase() + domainName.slice(1);
        triggerAIResponse(`Abrindo link do ${capitalizedDomain}.`);
      }
    } catch {
      // Se não for uma URL válida, trata como texto normal
      onUserSpeech(link);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      startListening();
    }, 1000);
    return () => clearTimeout(timer);
  }, [startListening]);


  // ESC to reset history
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetHistory();
        setYoutubeVideoId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resetHistory, setYoutubeVideoId]);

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
    <main className="relative w-screen h-screen flex items-center justify-center overflow-hidden bg-black text-white">
      {/* Decorative background */}
      <Background />


      {/* Floating particles */}
      <Particles orbState={orbState} />

      {/* Central content */}
      <div className="relative z-10 flex items-center justify-center w-full h-full pb-24">
        {/* The Orb */}
        <Orb state={orbState} onClick={handleOrbClick} />
      </div>

      {/* Action Toolbar */}
      <Toolbar 
        onMuteToggle={setIsMuted}
        onSendText={(text) => onUserSpeech(text)}
        onSendLink={handleSendLink}
        onSendImage={(file) => console.log('Send Image clicked:', file)}
        voiceId={voiceId}
        onVoiceChange={setVoiceId}
      />

      {/* Embedded YouTube Player */}
      {youtubeVideoId && (
        <div className="fixed bottom-8 right-8 z-50 w-80 h-48 bg-black/80 rounded-xl overflow-hidden border border-white/10 shadow-2xl transition-all animate-in fade-in slide-in-from-bottom-5">
          <div className="absolute top-2 right-2 z-[60]">
            <button
              onClick={() => setYoutubeVideoId(null)}
              className="p-1 rounded-full bg-black/50 hover:bg-black/80 text-white/50 hover:text-white transition-colors"
              title="Fechar Player"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
            </button>
          </div>
          <iframe
            width="100%"
            height="100%"
            src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=0`}
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          ></iframe>
        </div>
      )}
    </main>
  );
}
