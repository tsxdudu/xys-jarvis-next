'use client';

import React, { useState, useRef } from 'react';
import { Mic, MicOff, Send, Link, Image as ImageIcon, MessageSquare, X, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

interface ToolbarProps {
  className?: string;
  onMuteToggle?: (isMuted: boolean) => void;
  onSendText?: (text: string) => void;
  onSendLink?: (link: string) => void;
  onSendImage?: (file: File) => void;
  voiceId?: string;
  onVoiceChange?: (voiceId: string) => void;
}

export default function Toolbar({ 
  className,
  onMuteToggle,
  onSendText,
  onSendLink,
  onSendImage,
  voiceId,
  onVoiceChange
}: ToolbarProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [activeInput, setActiveInput] = useState<'text' | 'link' | 'voice' | null>(null);
  const [inputValue, setInputValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleMuteToggle = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    onMuteToggle?.(newMuted);
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onSendImage?.(e.target.files[0]);
      e.target.value = ''; // Reset input
    }
  };

  const handleSubmit = () => {
    if (!inputValue.trim()) return;
    
    if (activeInput === 'text') {
      onSendText?.(inputValue);
    } else if (activeInput === 'link') {
      onSendLink?.(inputValue);
    }
    
    setInputValue('');
    setActiveInput(null);
  };

  return (
    <div className={cn(
      "fixed bottom-8 left-1/2 -translate-x-1/2 z-50",
      "flex items-center gap-2 p-2 rounded-2xl",
      "bg-black/20 backdrop-blur-xl border border-white/10",
      "shadow-[0_8px_32px_0_rgba(0,0,0,0.8)]",
      "transition-all duration-500 animate-in fade-in slide-in-from-bottom-10",
      className
    )}>
      {/* Mute Mic Button */}
      <ToolbarButton
        onClick={handleMuteToggle}
        icon={isMuted ? MicOff : Mic}
        label={isMuted ? "Desmutar Mic" : "Mutar Mic"}
        active={isMuted}
        variant="danger"
      />

      <div className="w-[1px] h-6 bg-white/10 mx-1" />

      {activeInput === 'text' || activeInput === 'link' ? (
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
          className="flex items-center gap-2 animate-in fade-in zoom-in-95 duration-300 origin-left"
        >
          <div className="flex items-center h-12 w-80 bg-transparent rounded-xl focus-within:bg-white/5 transition-all">
            <input
              type={activeInput === 'link' ? 'url' : 'text'}
              autoFocus
              style={{ paddingLeft: '20px', paddingRight: '20px' }}
              placeholder={activeInput === 'link' ? 'Cole a URL aqui...' : 'Digite sua mensagem...'}
              className="w-full h-full bg-transparent text-white placeholder:text-white/40 outline-none border-none focus:outline-none focus:ring-0"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setActiveInput(null);
                  setInputValue('');
                }
              }}
            />
          </div>
          <ToolbarButton
            onClick={handleSubmit}
            icon={Send}
            label="Enviar"
            variant="default"
          />
          <ToolbarButton
            onClick={() => {
              setActiveInput(null);
              setInputValue('');
            }}
            icon={X}
            label="Cancelar"
            variant="danger"
          />
        </form>
      ) : activeInput === 'voice' ? (
        <div className="flex items-center gap-2 animate-in fade-in zoom-in-95 duration-300 origin-left">
          <ToolbarButton
            onClick={() => onVoiceChange?.('ErXwobaYiN019PkySvjV')}
            icon={User}
            label="Homem 1"
            active={voiceId === 'ErXwobaYiN019PkySvjV'}
            variant="default"
          />
          <ToolbarButton
            onClick={() => onVoiceChange?.('VR6AewLTigWG4xSOukaG')}
            icon={User}
            label="Homem 2"
            active={voiceId === 'VR6AewLTigWG4xSOukaG'}
            variant="default"
          />
          <ToolbarButton
            onClick={() => onVoiceChange?.('21m00Tcm4TlvDq8ikWAM')}
            icon={User}
            label="Mulher 1"
            active={voiceId === '21m00Tcm4TlvDq8ikWAM'}
            variant="default"
          />
          <ToolbarButton
            onClick={() => onVoiceChange?.('AZnzlk1XvdvUeBnXmlld')}
            icon={User}
            label="Mulher 2"
            active={voiceId === 'AZnzlk1XvdvUeBnXmlld'}
            variant="default"
          />
          <div className="w-[1px] h-6 bg-white/10 mx-1" />
          <ToolbarButton
            onClick={() => setActiveInput(null)}
            icon={X}
            label="Fechar"
            variant="danger"
          />
        </div>
      ) : (
        <>
          {/* Send Text Button */}
          <ToolbarButton
            onClick={() => setActiveInput('text')}
            icon={MessageSquare}
            label="Enviar Texto"
          />

          {/* Send Link Button */}
          <ToolbarButton
            onClick={() => setActiveInput('link')}
            icon={Link}
            label="Enviar Link"
          />

          {/* Send Image Button */}
          <ToolbarButton
            onClick={handleImageClick}
            icon={ImageIcon}
            label="Enviar Imagem"
          />
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />

          <div className="w-[1px] h-6 bg-white/10 mx-1" />

          {/* Voice Select Button */}
          <ToolbarButton
            onClick={() => setActiveInput('voice')}
            icon={User}
            label="Alterar Voz"
          />
        </>
      )}
    </div>
  );
}

interface ToolbarButtonProps {
  onClick?: () => void;
  icon: React.ElementType;
  label: string;
  active?: boolean;
  variant?: 'default' | 'danger';
}

function ToolbarButton({ onClick, icon: Icon, label, active, variant = 'default' }: ToolbarButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative flex items-center justify-center w-12 h-12 rounded-xl transition-all duration-300",
        "bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/20",
        active && variant === 'danger' && "bg-red-500/20 border-red-500/50 text-red-500",
        active && variant === 'default' && "bg-white/20 border-white/40 text-white",
        !active && "text-white/70 hover:text-white"
      )}
      title={label}
    >
      <Icon size={20} className="transition-transform duration-300 group-hover:scale-110" />
      
      {/* Tooltip */}
      <span className={cn(
        "absolute -top-12 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none transition-all duration-300",
        "bg-black/80 backdrop-blur-md border border-white/10 text-white",
        "group-hover:opacity-100 group-hover:-top-14"
      )}>
        {label}
      </span>
    </button>
  );
}
