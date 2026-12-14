import React, { useState } from 'react';
import { AlertCircle, Eye, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isFirebaseConfigured } from '../firebase';
import { FestiveThreeCanvas } from './FestiveThreeCanvas';

interface LoginViewProps {
  replyToName?: string | null;
  onPreviewDemo: (demoId: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  replyToName,
  onPreviewDemo,
}) => {
  const {
    signingIn,
    authError,
    clearAuthError,
    signInWithGoogle,
    enterDemoMode,
  } = useAuth();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 pt-24 pb-12">
      {/* Living 3D festive ambient backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <FestiveThreeCanvas sceneType="tree" isRevealed={false} ambientOnly />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(7,11,10,0.38) 0%, rgba(7,11,10,0.82) 78%)',
          }}
        />
      </div>

      <main className="relative z-10 w-full max-w-xl space-y-4">
        {/* Subtle dismissible Firebase setup banner when env keys are missing */}
        {!isFirebaseConfigured && !bannerDismissed && (
          <div className="rounded-2xl glass-panel px-4 py-3 text-xs text-[#9FB0A9] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-semibold text-[#D4AF37]">
                Demo Mode Active · Firebase Keys Not Configured
              </p>
              <p>
                Add <code className="font-mono-code text-[#F4F1EA]">VITE_FIREBASE_API_KEY</code> and project variables in <code className="font-mono-code text-[#F4F1EA]">.env</code> for live Google Login &amp; cloud links.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="p-1 rounded-lg text-[#9FB0A9] hover:text-white cursor-pointer shrink-0"
              aria-label="Dismiss setup notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Centered Frosted Glassmorphism Hero & Sign-In Card */}
        <section className="rounded-3xl glass-panel p-7 sm:p-10 text-center">
          <p className="text-xs font-medium tracking-wide text-[#D4AF37]">
            100% Free · Instant Camera AR · No PINs or Timers
          </p>

          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA] leading-[1.08] [text-wrap:balance]">
            {replyToName
              ? `Send a 3D Surprise Back to ${replyToName}`
              : 'Instant 3D Christmas AR Surprise'}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#9FB0A9] leading-relaxed max-w-md mx-auto">
            Craft a glowing 3D Christmas tree, velvet gift parcel, or snow globe with your wish, voice note, and photo. Recipients open it right away in 3D or live Camera AR.
          </p>

          {authError && (
            <div className="mt-5 rounded-2xl bg-[#8F1626]/25 border border-[#8F1626]/70 px-4 py-3 text-xs text-left text-[#F4F1EA] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#E5C453] shrink-0 mt-0.5" />
              <span className="flex-1">{authError}</span>
              <button
                type="button"
                onClick={clearAuthError}
                className="text-[#9FB0A9] hover:text-white cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-full bg-[#D4AF37] text-[#070b0a] font-semibold text-sm hover:bg-[#E5C453] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{signingIn ? 'Connecting...' : 'Continue with Google'}</span>
            </button>

            <button
              type="button"
              onClick={() => onPreviewDemo('demo-gift')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white/10 border border-white/10 text-sm font-medium text-[#F4F1EA] hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-[#D4AF37]" />
              <span>Try Live 3D Demo</span>
            </button>
          </div>

          {!isFirebaseConfigured && (
            <div className="mt-4">
              <button
                type="button"
                onClick={enterDemoMode}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4AF37] hover:text-[#E5C453] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Or open Creator Studio in Local Demo Mode</span>
              </button>
            </div>
          )}

          {/* Subtle unboxed scene preview links */}
          <div className="mt-7 pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#9FB0A9]">
            <span>Preview scenes:</span>
            <button
              type="button"
              onClick={() => onPreviewDemo('demo-tree')}
              className="text-[#F4F1EA] hover:text-[#D4AF37] underline underline-offset-4 cursor-pointer"
            >
              3D Tree
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onPreviewDemo('demo-gift')}
              className="text-[#F4F1EA] hover:text-[#D4AF37] underline underline-offset-4 cursor-pointer"
            >
              Floating Gift
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onPreviewDemo('demo-snowglobe')}
              className="text-[#F4F1EA] hover:text-[#D4AF37] underline underline-offset-4 cursor-pointer"
            >
              Snow Globe
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
