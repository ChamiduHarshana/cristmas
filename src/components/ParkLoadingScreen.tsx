import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Snowflake, Sparkles, Star } from 'lucide-react';
import type { ParkGreeting } from '../park/types';

interface ParkLoadingScreenProps {
  sceneReady: boolean;
  personaName: string;
  greeting: ParkGreeting | null;
  isReturnVisit?: boolean;
  onFinished: () => void;
}

const LOADING_MESSAGES = [
  'Awakening the midnight snowfall...',
  'Lighting the giant centerpiece tree...',
  "Guiding Santa's sleigh across the stars...",
  'Hiding the five golden secrets in the pines...',
];

export const ParkLoadingScreen: React.FC<ParkLoadingScreenProps> = ({
  sceneReady,
  personaName,
  greeting,
  isReturnVisit = false,
  onFinished,
}) => {
  const [progress, setProgress] = useState(14);
  const [messageIdx, setMessageIdx] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [showInstantSkip, setShowInstantSkip] = useState(false);

  const sceneReadyRef = useRef(sceneReady);
  sceneReadyRef.current = sceneReady;
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    const msgInterval = window.setInterval(() => {
      setMessageIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 520);

    const startedAt = performance.now();
    const minDurationMs = isReturnVisit ? 550 : 1550;
    const maxSafetyMs = isReturnVisit ? 1050 : 3400;
    let doneTriggered = false;
    let finishTimer: number | null = null;

    const completeTransition = () => {
      if (doneTriggered) return;
      doneTriggered = true;
      setProgress(100);
      setFadingOut(true);
      finishTimer = window.setTimeout(() => {
        onFinishedRef.current();
      }, 360);
    };

    const skipRevealTimer = window.setTimeout(() => {
      setShowInstantSkip(true);
    }, 1250);

    const safetyTimeout = window.setTimeout(() => {
      completeTransition();
    }, maxSafetyMs);

    const tickInterval = window.setInterval(() => {
      const elapsed = performance.now() - startedAt;
      const ratio = Math.min(1, elapsed / minDurationMs);
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const ready = sceneReadyRef.current;

      if (ratio < 1 || !ready) {
        const cap = ready ? 97 : 92;
        setProgress(Math.round(14 + eased * (cap - 14)));
      } else {
        completeTransition();
      }
    }, 45);

    return () => {
      window.clearInterval(msgInterval);
      window.clearInterval(tickInterval);
      window.clearTimeout(skipRevealTimer);
      window.clearTimeout(safetyTimeout);
      if (finishTimer !== null) {
        window.clearTimeout(finishTimer);
      }
    };
  }, [isReturnVisit]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/96 px-4 backdrop-blur-xl transition-opacity duration-350 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Spatial Aurora & Golden Ambient Blooms */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_36%,rgba(251,191,36,0.18),transparent_48%),radial-gradient(circle_at_24%_70%,rgba(125,211,252,0.14),transparent_44%),radial-gradient(circle_at_78%_76%,rgba(52,211,153,0.11),transparent_44%)]"
      />

      {/* Frosted-Glass Progress Capsule + Safe Skeleton */}
      <div className="rf-glass-panel rf-modal-enter relative w-full max-w-md rounded-[32px] p-6 sm:p-8 text-center text-[#f8fafc]">
        {/* Animated Snowflake / Star Orbital Emblem */}
        <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-dashed border-[#7dd3fc]/55 animate-[spin_11s_linear_infinite]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full border border-white/18 bg-white/[0.04] shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full bg-[#fbbf24]/12 animate-pulse"
          />
          <Star
            className="relative h-8 w-8 text-[#fbbf24] fill-[#fbbf24]/80 drop-shadow-[0_0_16px_rgba(251,191,36,0.55)]"
            aria-hidden="true"
          />
          <Snowflake
            className="absolute -top-1 right-2 h-4 w-4 text-[#7dd3fc] animate-pulse"
            aria-hidden="true"
          />
        </div>

        <p className="font-mono-num text-xs text-[#fbbf24]">
          {greeting?.recipient
            ? `Invitation for ${greeting.recipient}`
            : `Entering as ${personaName}`}
        </p>

        <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
          Preparing Christmas Park VR
        </h2>

        <p className="mt-2.5 min-h-[22px] text-xs sm:text-sm text-[#cbd5e1] flex items-center justify-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#7dd3fc] shrink-0" aria-hidden="true" />
          <span>{LOADING_MESSAGES[messageIdx]}</span>
        </p>

        {/* Smooth Frosted Progress Capsule Bar */}
        <div className="mt-6 rounded-2xl border border-white/14 bg-white/[0.04] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#fbbf24] to-[#34d399] transition-[width] duration-150 ease-out shadow-[0_0_14px_rgba(251,191,36,0.5)]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono-num text-xs text-[#94a3b8]">
            <span>Spatial 3D Scene</span>
            <span className="text-[#f8fafc]">{progress}%</span>
          </div>
        </div>

        {/* Instant Skeleton Preview Chips + Manual Fallback Skip */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {showInstantSkip ? (
            <button
              type="button"
              onClick={() => onFinishedRef.current()}
              className="rf-control-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 py-1 text-xs font-medium text-[#e0f2fe]"
            >
              <span>Enter Park Now</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
            </button>
          ) : (
            <div aria-hidden="true" className="flex items-center gap-2 opacity-60">
              <span className="h-2 w-12 rounded-full bg-white/12 animate-pulse" />
              <span className="h-2 w-16 rounded-full bg-white/10 animate-pulse" />
              <span className="h-2 w-10 rounded-full bg-white/12 animate-pulse" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
