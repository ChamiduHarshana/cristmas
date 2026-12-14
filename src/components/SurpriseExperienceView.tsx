import React, { useEffect, useState } from 'react';
import { ArrowLeft, Send, Sparkles } from 'lucide-react';
import { getSurpriseById } from '../services/surpriseService';
import type { SurpriseRecord } from '../types/surprise';
import { FestiveThreeCanvas } from './FestiveThreeCanvas';
import { SurpriseRevealCard } from './SurpriseRevealCard';

interface SurpriseExperienceViewProps {
  surpriseId: string;
  onBackHome: () => void;
  onSendOneBack: (replyToSenderName: string, replyFromRecipientName: string) => void;
}

export const SurpriseExperienceView: React.FC<SurpriseExperienceViewProps> = ({
  surpriseId,
  onBackHome,
  onSendOneBack,
}) => {
  const [surprise, setSurprise] = useState<SurpriseRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasTriggeredReveal, setHasTriggeredReveal] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setHasTriggeredReveal(false);
    setCardOpen(false);

    getSurpriseById(surpriseId)
      .then((record) => {
        if (cancelled) return;
        if (!record) {
          setError('We could not find a Christmas surprise with that link.');
        } else {
          setSurprise(record);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to load this Christmas surprise.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [surpriseId]);

  const handleTriggerReveal = () => {
    setHasTriggeredReveal(true);
    window.setTimeout(() => {
      setCardOpen(true);
    }, 500);
  };

  if (loading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center p-6 bg-[#070b0a] text-center">
        <Sparkles className="w-8 h-8 text-[#D4AF37] mb-3" />
        <p className="font-display text-2xl font-semibold text-[#F4F1EA]">
          Preparing Your 3D Christmas Surprise...
        </p>
        <p className="mt-1 text-sm text-[#9FB0A9]">
          Loading 3D scene and festive snow
        </p>
      </div>
    );
  }

  if (error || !surprise) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6 ambient-blooms">
        <div className="max-w-md w-full rounded-3xl glass-panel p-8 text-center space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">
            Surprise Not Found
          </h1>
          <p className="text-sm text-[#9FB0A9]">
            {error || 'This surprise link may have been removed by its sender.'}
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D4AF37] text-[#070b0a] text-sm font-semibold hover:bg-[#E5C453] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Create Your Own Surprise</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#070b0a]">
      {/* Top-Right Quick Viral Loop Pill */}
      <div className="absolute top-20 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSendOneBack(surprise.senderName, surprise.recipientName)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0c1412]/85 border border-white/10 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#070b0a] transition-colors cursor-pointer whitespace-nowrap shadow-lg"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send One Back</span>
        </button>
      </div>

      {/* Full-Screen 3D / Camera AR Canvas */}
      <div className="w-full h-full">
        <FestiveThreeCanvas
          sceneType={surprise.sceneType}
          isRevealed={hasTriggeredReveal}
          onTriggerReveal={handleTriggerReveal}
          recipientName={surprise.recipientName}
          senderName={surprise.senderName}
        />
      </div>

      {/* Frosted-Glass Memory Reveal Card */}
      {cardOpen && (
        <SurpriseRevealCard
          surprise={surprise}
          onClose={() => setCardOpen(false)}
          onSendOneBack={onSendOneBack}
        />
      )}
    </div>
  );
};
