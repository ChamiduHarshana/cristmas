import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Compass,
  Footprints,
  Gift,
  HeartHandshake,
  Keyboard,
  MousePointerClick,
  Smartphone,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CHARACTER_PRESETS,
  type CharacterPersona,
  type ParkGreeting,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { LandingSnowCanvas, ParkPreviewArtwork } from './ParkPreviewArtwork';

interface ParkLandingPageProps {
  persona: CharacterPersona;
  greeting: ParkGreeting | null;
  hasVisitedPark: boolean;
  song: LocalSongState;
  onSelectPersona: (persona: CharacterPersona) => void;
  onEnterPark: () => void;
  onQuickStart: () => void;
}

const LANTERN_SWATCHES = [
  { label: 'Holly Red', color: '#ff5a5f', hex: 0xff5a5f },
  { label: 'Ice Blue', color: '#7dd3fc', hex: 0x7dd3fc },
  { label: 'Golden Lights', color: '#fbbf24', hex: 0xfbbf24 },
  { label: 'Snow White', color: '#e0f2fe', hex: 0xe0f2fe },
  { label: 'Pine Evergreen', color: '#34d399', hex: 0x34d399 },
];

export const ParkLandingPage: React.FC<ParkLandingPageProps> = ({
  persona,
  greeting,
  hasVisitedPark,
  song,
  onSelectPersona,
  onEnterPark,
  onQuickStart,
}) => {
  const [draftName, setDraftName] = useState(persona.displayName);
  const [selectedPresetId, setSelectedPresetId] = useState(persona.id);
  const [draftSwatch, setDraftSwatch] = useState({
    color: persona.lanternColor,
    hex: persona.accentHex,
  });

  useEffect(() => {
    setDraftName(persona.displayName);
    setSelectedPresetId(persona.id);
    setDraftSwatch({ color: persona.lanternColor, hex: persona.accentHex });
  }, [persona]);

  const applyPreset = (preset: CharacterPersona) => {
    setSelectedPresetId(preset.id);
    setDraftName(preset.displayName);
    setDraftSwatch({ color: preset.lanternColor, hex: preset.accentHex });
    onSelectPersona(preset);
  };

  const commitCharacterAndAction = (action: () => void, e?: React.FormEvent) => {
    e?.preventDefault();
    const basePreset =
      CHARACTER_PRESETS.find((p) => p.id === selectedPresetId) || CHARACTER_PRESETS[0];
    const trimmed = draftName.trim();
    const isCustomName = trimmed.length > 0 && trimmed !== basePreset.displayName;
    onSelectPersona({
      ...basePreset,
      id: isCustomName ? 'custom' : basePreset.id,
      displayName: trimmed.length > 0 ? trimmed : basePreset.displayName,
      lanternColor: draftSwatch.color,
      accentHex: draftSwatch.hex,
    });
    action();
  };

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden touch-pan-y bg-[#050814] text-[#f8fafc] select-text">
      {/* 1. Full-Bleed Animated Nocturnal Winter Park Backdrop */}
      <LandingSnowCanvas />

      {/* Clean 3-Zone Floating Spatial Top Header */}
      <header
        className="sticky top-0 z-20 px-3 sm:px-6"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="rf-glass-pill rf-fairy-strand mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 sm:gap-8 rounded-full px-4 sm:px-6">
          <a
            href="#preview"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f8fafc] whitespace-nowrap shrink-0"
          >
            RainyFocus
          </a>

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#cbd5e1]"
          >
            <a
              href="#preview"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Park Preview
            </a>
            <a
              href="#inside-park"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Inside the Park
            </a>
            <a
              href="#how-to-move"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Controls
            </a>
            <a
              href="#prepare-pov"
              className="transition-colors hover:text-[#f8fafc] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Character
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => commitCharacterAndAction(onEnterPark)}
              className="rf-cta-luminous inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#050814] shadow-[0_6px_22px_rgba(251,191,36,0.28)] whitespace-nowrap"
            >
              <span>{hasVisitedPark ? 'Resume Park' : 'Enter Park'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main
        className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6"
        style={{
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* 2. Personalized Welcome Banner (?to=...&from=...&note=...) */}
        {greeting && (greeting.recipient || greeting.sender || greeting.note) && (
          <section aria-label="Personal park greeting" className="pt-7 sm:pt-9">
            <div className="rf-glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[24px] border-[#fbbf24]/35 px-5 sm:px-7 py-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#fbbf24]/35 bg-[#fbbf24]/15 shadow-inner">
                  <HeartHandshake className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#fbbf24]">
                    Personal Holiday Invitation
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-bold text-[#f8fafc]">
                    {greeting.recipient
                      ? `Merry Christmas, ${greeting.recipient}!`
                      : 'Merry Christmas!'}
                    {greeting.sender && (
                      <span className="font-sans text-xs sm:text-sm font-normal text-[#fde68a]">
                        {' '}
                        · With warm wishes from {greeting.sender}
                      </span>
                    )}
                  </p>
                  {greeting.note && (
                    <p className="mt-1 text-xs sm:text-sm italic text-[#e0f2fe]">
                      &ldquo;{greeting.note}&rdquo;
                    </p>
                  )}
                </div>
              </div>
              <span className="font-mono-num text-xs text-[#cbd5e1] whitespace-nowrap">
                3D Greeting Banner Active Inside
              </span>
            </div>
          </section>
        )}

        {/* 3 & 4. Hero Headline + Festive Glass Badge + Visual Park Showcase Card */}
        <section
          id="preview"
          className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-12 pt-8 sm:pt-12 pb-10 sm:pb-14"
        >
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-xs font-medium text-[#fde68a] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
              <Sparkles className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
              <span>First-Person Winter Park · Interactive 3D</span>
            </div>

            <h1
              className="font-display mt-4 font-bold tracking-tight text-[#f8fafc] text-balance leading-[1.04]"
              style={{ fontSize: 'clamp(2.35rem, 4.5vw, 3.9rem)' }}
            >
              Step Inside a Quiet Midnight Christmas Park
            </h1>

            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#cbd5e1]">
              Walk a snow-dusted winter plaza from your character&apos;s eye level—stroll up the scenic promenade to the Fairy-Tale Winter Castle, ring bells on towering Christmas trees, watch Santa circle overhead and land in the courtyard, and release glowing sky lanterns.
            </p>

            {/* Unboxed Metadata Highlights */}
            <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-[#e0f2fe]">
              <span>5 Golden Secrets</span>
              <span aria-hidden="true" className="text-[#94a3b8]">·</span>
              <span className="text-[#fde68a]">Sky Lantern Wishes</span>
              <span aria-hidden="true" className="text-[#94a3b8]">·</span>
              <span className="text-[#7dd3fc]">Spatial 3D POV &amp; VR</span>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => commitCharacterAndAction(onEnterPark)}
                className="rf-cta-luminous inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#f59e0b] to-[#fbbf24] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-bold text-[#050814] shadow-[0_12px_36px_rgba(251,191,36,0.3),0_0_24px_rgba(52,211,153,0.16)] whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {hasVisitedPark
                    ? 'Resume Park Exploration'
                    : 'Enter the Park & Find the Secret'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => commitCharacterAndAction(onQuickStart)}
                className="rf-control-btn inline-flex min-h-[48px] items-center gap-1.5 rounded-full border-[#fbbf24]/40 bg-[#fbbf24]/12 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#fde68a] whitespace-nowrap"
              >
                <Zap className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                <span>Quick Start</span>
              </button>

              <a
                href="#inside-park"
                className="rf-control-btn inline-flex min-h-[48px] items-center gap-1.5 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium text-[#e0f2fe] whitespace-nowrap"
              >
                <span>What&apos;s Inside</span>
                <ArrowDown className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ParkPreviewArtwork />
          </div>
        </section>

        {/* 5. "What's Inside" Compact Feature Cards (4 Cards) */}
        <section id="inside-park" className="py-8 sm:py-12">
          <div className="mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="font-mono-num text-xs text-[#7dd3fc]">
                Inside the Winter World
              </p>
              <h2 className="font-display mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-[#f8fafc]">
                Crafted for Calm Holiday Discovery
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#94a3b8] max-w-md">
              Edge-docked crystal controls keep the snowy park open and immersive on every screen.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <article className="rf-glass-panel rounded-[24px] p-5 sm:p-6 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#fbbf24]/30 bg-[#fbbf24]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                <Trees className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                Giant Christmas Tree &amp; Toy Train
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Ring hanging golden bells and ornaments around the giant tree while the miniature festive train, illuminated Ferris wheel, and cozy campfire bring the plaza to life.
              </p>
            </article>

            <article className="rf-glass-panel rounded-[24px] p-5 sm:p-6 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#ff5a5f]/30 bg-[#ff5a5f]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                <Sparkles className="h-5 w-5 text-[#ff5a5f]" aria-hidden="true" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                Winter Castle &amp; Landing Santa
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Follow the lantern-lit castle path to the biggest centerpiece tree in the Winter Castle courtyard, where Santa circles overhead before touching down on the glowing star pad.
              </p>
            </article>

            <article className="rf-glass-panel rounded-[24px] p-5 sm:p-6 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#fbbf24]/30 bg-[#fbbf24]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                <Gift className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                5 Golden Secrets &amp; Sky Lanterns
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Uncover all 5 hidden golden gifts to ignite celebratory fireworks, release glowing wish lanterns aloft, or tap anywhere for winter sparkles.
              </p>
            </article>

            <article className="rf-glass-panel rounded-[24px] p-5 sm:p-6 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#7dd3fc]/30 bg-[#7dd3fc]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                <Footprints className="h-5 w-5 text-[#7dd3fc]" aria-hidden="true" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">
                First-Person POV Walk &amp; Cocoa Hangouts
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
                Carry a warm handheld lantern across the arched pond bridge, visit Carol Corner and the cocoa stall, or fast-travel from the mini-radar.
              </p>
            </article>
          </div>
        </section>

        {/* 8. "How to Move" Mini Cheat-Sheet */}
        <section id="how-to-move" className="py-4 sm:py-6">
          <div className="rf-glass-panel rounded-[24px] p-5 sm:p-6">
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono-num text-xs text-[#34d399]">
                  How to Move
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-bold tracking-tight text-[#f8fafc]">
                  Desktop &amp; Mobile Controls at a Glance
                </h2>
              </div>
              <span className="text-xs text-[#94a3b8]">
                Zero scroll bounce inside the 3D park
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-4">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#e0f2fe]">
                  <Keyboard className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  <span>Desktop Mouse &amp; Keyboard</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#cbd5e1]">
                  <li className="flex items-center justify-between gap-3">
                    <span>Walk / Strafe / Sprint</span>
                    <span className="font-mono-num text-xs text-[#fde68a]">WASD · Arrows · Shift</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Look Around</span>
                    <span className="font-mono-num text-xs text-[#7dd3fc]">Drag or FPS Lock</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Ring Bells, Gifts &amp; Pure View</span>
                    <span className="font-mono-num text-xs text-[#34d399]">Click · Press H</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-4">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#e0f2fe]">
                  <Smartphone className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                  <span>Mobile Touch &amp; Gyro VR</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#cbd5e1]">
                  <li className="flex items-center justify-between gap-3">
                    <span>Walk Around the Plaza</span>
                    <span className="font-mono-num text-xs text-[#fde68a]">Bottom-Left Thumb Pad</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Look &amp; Tilt View</span>
                    <span className="font-mono-num text-xs text-[#7dd3fc]">Touch Drag or Gyro VR</span>
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>Sparkles &amp; Fast Travel</span>
                    <span className="font-mono-num text-xs text-[#34d399]">Tap Scene · Map Pill</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 6, 7 & 9. Persona Selector Pills + Sound Readiness Note + Primary Bottom CTA */}
        <section id="prepare-pov" className="pt-4 pb-12 sm:pb-16">
          <form
            onSubmit={(e) => commitCharacterAndAction(onEnterPark, e)}
            className="rf-glass-panel rounded-[28px] p-5 sm:p-8"
          >
            <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  Character &amp; Sound Readiness
                </p>
                <h2 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
                  Choose Your Character &amp; Lantern Glow
                </h2>
              </div>
              <span className="text-xs text-[#94a3b8]">
                Switch anytime inside the park HUD
              </span>
            </div>

            {/* 6. Persona Selector Pills / Cards */}
            <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {CHARACTER_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 ${
                      active
                        ? 'border-[#7dd3fc]/70 bg-[#7dd3fc]/14 shadow-[inset_0_1px_1px_rgba(255,255,255,0.24),0_10px_28px_rgba(125,211,252,0.14)]'
                        : 'border-white/14 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#f8fafc]">
                        {preset.roleTitle}
                      </span>
                      <span
                        className="h-3 w-3 rounded-full shrink-0 shadow-[0_0_10px_currentColor]"
                        style={{ backgroundColor: preset.lanternColor, color: preset.lanternColor }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="mt-1 font-mono-num text-[11px] text-[#94a3b8]">
                      {preset.eyeHeight.toFixed(2)}m · {preset.walkSpeed.toFixed(1)} m/s
                    </span>
                    <span className="mt-2 text-xs leading-snug text-[#cbd5e1]">
                      {preset.description}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="landing-character-name"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Display Name (Optional)
                </label>
                <input
                  id="landing-character-name"
                  type="text"
                  maxLength={24}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Enter character name"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-4 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                  Handheld Lantern Glow
                </span>
                <div className="flex items-center gap-2.5 pt-1.5">
                  {LANTERN_SWATCHES.map((sw) => {
                    const chosen = draftSwatch.hex === sw.hex;
                    return (
                      <button
                        key={sw.label}
                        type="button"
                        onClick={() => setDraftSwatch({ color: sw.color, hex: sw.hex })}
                        aria-label={sw.label}
                        title={sw.label}
                        className={`h-8 w-8 rounded-full border-2 transition-transform ${
                          chosen
                            ? 'scale-110 border-white shadow-[0_0_14px_rgba(255,255,255,0.4)]'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 7. Quick Sound / Music Readiness Note */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#7dd3fc]/30 bg-[#7dd3fc]/12">
                  {song.isPlaying ? (
                    <Volume2 className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#cbd5e1]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-medium text-[#f8fafc]">
                    {song.isPlaying
                      ? 'Holiday Soundtrack Playing (./song.mp3)'
                      : 'Sound & Local Holiday Music Ready'}
                  </p>
                  <p className="text-xs text-[#94a3b8]">
                    Your local <span className="font-mono-num text-[#cbd5e1]">./song.mp3</span> and soft snow, bell, and sleigh sound effects unlock smoothly when you enter.
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-audio-toggle="true"
                onClick={song.togglePlay}
                aria-pressed={song.isPlaying}
                className="rf-control-btn inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
              >
                {song.isPlaying ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Mute Preview</span>
                  </>
                ) : (
                  <>
                    <MousePointerClick className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                    <span>Preview Music</span>
                  </>
                )}
              </button>
            </div>

            {/* 9. Prominent Luminous Bottom Pill CTA */}
            <div className="flex flex-col items-center gap-4 border-t border-white/12 pt-6 text-center">
              <div className="flex flex-wrap items-center justify-center gap-3 w-full sm:w-auto">
                <button
                  type="submit"
                  className="rf-cta-luminous inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#ff5a5f] via-[#fbbf24] to-[#34d399] px-6 sm:px-9 py-3.5 text-[13px] sm:text-base font-bold text-[#050814] shadow-[0_14px_42px_rgba(251,191,36,0.34),0_0_28px_rgba(52,211,153,0.2)] whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                  <span>Enter the Park &amp; Find the Secret</span>
                  <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => commitCharacterAndAction(onQuickStart)}
                  className="rf-control-btn inline-flex min-h-[54px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border-[#fbbf24]/40 bg-[#fbbf24]/12 px-6 py-3.5 text-xs sm:text-sm font-semibold text-[#fde68a] whitespace-nowrap"
                >
                  <Compass className="h-4 w-4 text-[#fbbf24]" aria-hidden="true" />
                  <span>Quick Start</span>
                </button>
              </div>

              <p className="text-xs text-[#94a3b8]">
                Snowfall, tree bells, Santa sleigh &amp; sky lanterns await inside
              </p>
            </div>
          </form>
        </section>

        {/* Quiet Safe-Area Footer */}
        <footer
          className="border-t border-white/10 py-6 text-center text-xs text-[#94a3b8]"
          style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
        >
          RainyFocus Christmas Park VR · Local holiday audio &amp; spatial WebGL exploration
        </footer>
      </main>
    </div>
  );
};
