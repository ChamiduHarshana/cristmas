import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Gift,
  Heart,
  Pause,
  Play,
  Send,
  Volume2,
  X,
} from 'lucide-react';
import { SCENE_META, type SurpriseRecord } from '../types/surprise';

interface SurpriseRevealCardProps {
  surprise: SurpriseRecord;
  onClose: () => void;
  onSendOneBack: (replyToSenderName: string, replyFromRecipientName: string) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const SurpriseRevealCard: React.FC<SurpriseRevealCardProps> = ({
  surprise,
  onClose,
  onSendOneBack,
}) => {
  const [copiedSecret, setCopiedSecret] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [surprise.id]);

  const toggleAudio = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const handleCopySecret = async () => {
    if (!surprise.secretNote) return;
    try {
      await navigator.clipboard.writeText(surprise.secretNote);
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-black/65 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Christmas Surprise for ${surprise.recipientName}`}
    >
      <div className="relative w-full max-w-lg my-auto rounded-3xl glass-panel overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#D4AF37]">
              {SCENE_META[surprise.sceneType].title} · Christmas Surprise
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#F4F1EA] truncate">
              For {surprise.recipientName}
            </h2>
            <p className="mt-0.5 text-xs text-[#9FB0A9] flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-[#B92638] fill-current shrink-0" />
              <span>From {surprise.senderName}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-[#9FB0A9] hover:text-[#F4F1EA] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Return to 3D Scene"
            title="View 3D Scene"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[68vh] overflow-y-auto">
          {surprise.photoUrl && (
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-black/40">
              <img
                src={surprise.photoUrl}
                alt={`Festive photo from ${surprise.senderName}`}
                referrerPolicy="no-referrer"
                className="w-full max-h-68 object-cover"
              />
            </div>
          )}

          <p className="text-sm sm:text-base text-[#F4F1EA] leading-relaxed whitespace-pre-wrap">
            {surprise.wishMessage}
          </p>

          {surprise.audioUrl && (
            <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#D4AF37] font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4" />
                  <span>Voice Note from {surprise.senderName}</span>
                </span>
                <span className="tabular-nums text-[#9FB0A9]">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleAudio}
                  className="w-9 h-9 rounded-full bg-[#D4AF37] text-[#070b0a] flex items-center justify-center hover:bg-[#E5C453] transition-colors cursor-pointer shrink-0"
                  aria-label={playing ? 'Pause voice note' : 'Play voice note'}
                >
                  {playing ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>

                <div
                  className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden cursor-pointer"
                  onClick={(e) => {
                    const el = audioRef.current;
                    if (!el || !duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    el.currentTime = pct * duration;
                    setCurrentTime(el.currentTime);
                  }}
                >
                  <div
                    className="h-full bg-[#D4AF37] transition-[width] duration-100"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <audio
                ref={audioRef}
                src={surprise.audioUrl}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setPlaying(false)}
                className="hidden"
              />
            </div>
          )}

          {surprise.secretNote && (
            <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37]">
                  <Gift className="w-4 h-4" />
                  <span>Secret Gift Note</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySecret()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-medium text-[#F4F1EA] hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {copiedSecret ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="font-mono-code text-sm text-[#F4F1EA] bg-black/40 rounded-xl px-3.5 py-2.5 border border-white/10 break-words">
                {surprise.secretNote}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-black/25 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-[#9FB0A9] hover:text-[#F4F1EA] hover:bg-white/10 transition-colors cursor-pointer"
          >
            Explore 3D / AR Scene
          </button>

          <button
            type="button"
            onClick={() => onSendOneBack(surprise.senderName, surprise.recipientName)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#D4AF37] text-[#070b0a] text-xs sm:text-sm font-semibold hover:bg-[#E5C453] transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send One Back</span>
          </button>
        </div>
      </div>
    </div>
  );
};
