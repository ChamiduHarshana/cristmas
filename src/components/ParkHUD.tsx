import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  Compass,
  Copy,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Flame,
  Gift,
  HeartHandshake,
  Home,
  Mail,
  Map,
  MessageCircle,
  MoonStar,
  Package,
  PlaneLanding,
  RotateCcw,
  Send,
  Share2,
  ShieldAlert,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHARACTER_PRESETS,
  type ActivityToast,
  type CharacterPersona,
  type ParkAmbiencePreset,
  type ParkGreeting,
  type ParkRadarSnapshot,
  type ParkTelemetry,
  type ParkWish,
  type SkyAmbience,
  type TeleportSpot,
  type WalkInputState,
} from '../park/types';
import type { LocalSongState } from '../park/useLocalSong';
import { ParkRadarWidget } from './ParkRadarWidget';

interface ParkHUDProps {
  persona: CharacterPersona;
  isCharacterModalOpen: boolean;
  isExploring: boolean;
  isCapturing: boolean;
  telemetry: ParkTelemetry;
  radarData: ParkRadarSnapshot;
  skyAmbience: SkyAmbience;
  ambiencePreset: ParkAmbiencePreset;
  sfxEnabled: boolean;
  collectedCount: number;
  totalGifts: number;
  activityToast: ActivityToast | null;
  recoveryNotice: string | null;
  postcardUrl: string | null;
  greeting: ParkGreeting | null;
  wishes: ParkWish[];
  isInviteModalOpen: boolean;
  isWishModalOpen: boolean;
  isGreetingCardOpen: boolean;
  gyroEnabled: boolean;
  pointerLocked: boolean;
  gyroNotice: string | null;
  song: LocalSongState;
  walkInputRef: React.MutableRefObject<WalkInputState>;
  onSelectPersona: (persona: CharacterPersona) => void;
  onEnterPark: () => void;
  onOpenCharacterModal: () => void;
  onSpotSanta: () => void;
  onWatchSantaArrival: () => void;
  onLaunchFireworks: () => void;
  onTriggerSantaDrop: () => void;
  onToggleSkyAmbience: () => void;
  onSelectAmbiencePreset: (preset: ParkAmbiencePreset) => void;
  onTeleport: (spot: TeleportSpot) => void;
  onDismissRecovery: () => void;
  onToggleSfx: () => void;
  onCapturePostcard: () => void;
  onClosePostcard: () => void;
  onResetHunt: () => void;
  onResetView: () => void;
  onToggleGyro: () => void;
  onTogglePointerLock: () => void;
  onOpenInviteModal: () => void;
  onCloseInviteModal: () => void;
  onApplyGreeting: (greeting: ParkGreeting | null) => void;
  onOpenWishModal: () => void;
  onCloseWishModal: () => void;
  onReleaseWish: (text: string) => void;
  onClearWishes: () => void;
  onOpenGreetingCard: () => void;
  onCloseGreetingCard: () => void;
  onReturnHome: () => void;
}

const LANTERN_SWATCHES = [
  { label: 'Holly Red', color: '#ff5a5f', hex: 0xff5a5f },
  { label: 'Ice Blue', color: '#7dd3fc', hex: 0x7dd3fc },
  { label: 'Golden Lights', color: '#fbbf24', hex: 0xfbbf24 },
  { label: 'Snow White', color: '#e0f2fe', hex: 0xe0f2fe },
  { label: 'Pine Evergreen', color: '#34d399', hex: 0x34d399 },
];

export const ParkHUD: React.FC<ParkHUDProps> = ({
  persona,
  isCharacterModalOpen,
  isExploring,
  isCapturing,
  telemetry,
  radarData,
  skyAmbience,
  ambiencePreset,
  sfxEnabled,
  collectedCount,
  totalGifts,
  activityToast,
  recoveryNotice,
  postcardUrl,
  greeting,
  wishes,
  isInviteModalOpen,
  isWishModalOpen,
  isGreetingCardOpen,
  gyroEnabled,
  pointerLocked,
  gyroNotice,
  song,
  walkInputRef,
  onSelectPersona,
  onEnterPark,
  onOpenCharacterModal,
  onSpotSanta,
  onWatchSantaArrival,
  onLaunchFireworks,
  onTriggerSantaDrop,
  onToggleSkyAmbience,
  onSelectAmbiencePreset,
  onTeleport,
  onDismissRecovery,
  onToggleSfx,
  onCapturePostcard,
  onClosePostcard,
  onResetHunt,
  onResetView,
  onToggleGyro,
  onTogglePointerLock,
  onOpenInviteModal,
  onCloseInviteModal,
  onApplyGreeting,
  onOpenWishModal,
  onCloseWishModal,
  onReleaseWish,
  onClearWishes,
  onOpenGreetingCard,
  onCloseGreetingCard,
  onReturnHome,
}) => {
  const [pureView, setPureView] = useState(false);
  const [radarOpen, setRadarOpen] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 900,
  );
  const [draftName, setDraftName] = useState(persona.displayName);
  const [selectedPresetId, setSelectedPresetId] = useState(persona.id);
  const [draftSwatch, setDraftSwatch] = useState({
    color: persona.lanternColor,
    hex: persona.accentHex,
  });

  // Invite / Greeting Card modal state
  const [inviteRecipient, setInviteRecipient] = useState(greeting?.recipient ?? '');
  const [inviteSender, setInviteSender] = useState(greeting?.sender ?? '');
  const [inviteNote, setInviteNote] = useState(greeting?.note ?? '');
  const [copiedLink, setCopiedLink] = useState(false);

  // Send a Wish Sky Lantern modal state
  const [wishDraft, setWishDraft] = useState('');

  useEffect(() => {
    setDraftName(persona.displayName);
    setSelectedPresetId(persona.id);
    setDraftSwatch({ color: persona.lanternColor, hex: persona.accentHex });
  }, [persona]);

  useEffect(() => {
    if (isInviteModalOpen) {
      setInviteRecipient(greeting?.recipient ?? '');
      setInviteSender(greeting?.sender ?? '');
      setInviteNote(greeting?.note ?? '');
      setCopiedLink(false);
    }
  }, [isInviteModalOpen, greeting]);

  // Keyboard shortcut 'H' to toggle Pure View, 'Escape' to close active modals
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isInviteModalOpen) {
          onCloseInviteModal();
          return;
        }
        if (isWishModalOpen) {
          onCloseWishModal();
          return;
        }
        if (isGreetingCardOpen) {
          onCloseGreetingCard();
          return;
        }
        if (postcardUrl) {
          onClosePostcard();
          return;
        }
        if (isCharacterModalOpen) {
          onEnterPark();
          return;
        }
      }
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setPureView((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isInviteModalOpen,
    isWishModalOpen,
    isGreetingCardOpen,
    postcardUrl,
    isCharacterModalOpen,
    onCloseInviteModal,
    onCloseWishModal,
    onCloseGreetingCard,
    onClosePostcard,
    onEnterPark,
  ]);

  if (isCapturing) {
    return null;
  }

  const anyModalOpen =
    isCharacterModalOpen ||
    Boolean(postcardUrl) ||
    isInviteModalOpen ||
    isWishModalOpen ||
    isGreetingCardOpen;

  const buildShareUrl = (rec: string, snd: string, note: string) => {
    if (typeof window === 'undefined') return '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('to');
      url.searchParams.delete('from');
      url.searchParams.delete('note');
      const cleanRec = rec.trim();
      const cleanSnd = snd.trim();
      const cleanNote = note.trim();
      if (cleanRec) url.searchParams.set('to', cleanRec);
      if (cleanSnd) url.searchParams.set('from', cleanSnd);
      if (cleanNote) url.searchParams.set('note', cleanNote);
      return url.toString();
    } catch {
      return '';
    }
  };

  const shareUrl = buildShareUrl(inviteRecipient, inviteSender, inviteNote);
  const whatsappText = [
    inviteRecipient.trim()
      ? `Merry Christmas, ${inviteRecipient.trim()}!`
      : 'Merry Christmas!',
    inviteSender.trim() ? `From ${inviteSender.trim()}` : '',
    inviteNote.trim() ? `"${inviteNote.trim()}"` : '',
    shareUrl ? `Open your 3D Christmas Park card: ${shareUrl}` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  const handleCopyInviteLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleApplyBanner = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRec = inviteRecipient.trim();
    const cleanSnd = inviteSender.trim();
    const cleanNote = inviteNote.trim();
    if (!cleanRec && !cleanSnd && !cleanNote) {
      onApplyGreeting(null);
    } else {
      onApplyGreeting({
        recipient: cleanRec,
        sender: cleanSnd,
        note: cleanNote || undefined,
      });
    }
    onCloseInviteModal();
  };

  const handleWishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = wishDraft.trim();
    if (!clean) return;
    onReleaseWish(clean);
    setWishDraft('');
    onCloseWishModal();
  };

  const applyPreset = (preset: CharacterPersona) => {
    setSelectedPresetId(preset.id);
    setDraftName(preset.displayName);
    setDraftSwatch({ color: preset.lanternColor, hex: preset.accentHex });
    onSelectPersona(preset);
  };

  const handleConfirmEnter = (e: React.FormEvent) => {
    e.preventDefault();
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
    onEnterPark();
  };

  const bindWalkHold = (dir: keyof Omit<WalkInputState, 'sprint'>) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      walkInputRef.current[dir] = true;
    },
    onPointerUp: () => {
      walkInputRef.current[dir] = false;
    },
    onPointerLeave: () => {
      walkInputRef.current[dir] = false;
    },
    onPointerCancel: () => {
      walkInputRef.current[dir] = false;
    },
  });

  const handleSharePostcard = async () => {
    if (!postcardUrl || typeof navigator === 'undefined' || !navigator.share) return;
    try {
      const res = await fetch(postcardUrl);
      const blob = await res.blob();
      const file = new File([blob], 'christmas-park-postcard.png', { type: 'image/png' });
      await navigator.share({
        title: 'RainyFocus · Christmas Park VR Postcard',
        text: `Exploring Christmas Park VR as ${persona.displayName}!`,
        files: [file],
      });
    } catch {
      // User dismissed share sheet or file share unsupported; download button remains available
    }
  };

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const huntComplete = collectedCount >= totalGifts;

  return (
    <div className="rf-hud-safe pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* 1. Edge-Docked Top Spatial Glass Pills (Leaving center >=85% unobstructed) */}
      {!pureView && !anyModalOpen ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Top-Left Spatial Pill: Home/Info, Character Badge, Gift Counter */}
            <div className="pointer-events-auto rf-glass-pill flex items-center gap-1 sm:gap-1.5 rounded-full p-1.5">
              <button
                type="button"
                onClick={onReturnHome}
                aria-label="Park Info / Home"
                title="Return to Welcome & Park Info"
                className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full text-[#cbd5e1] hover:text-[#f8fafc] shrink-0"
              >
                <Home className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenCharacterModal}
                title="Switch Character & Lantern Color"
                className="rf-control-btn inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[#f8fafc] shrink-0"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 shadow-[0_0_8px_currentColor]"
                  style={{ backgroundColor: persona.lanternColor, color: persona.lanternColor }}
                  aria-hidden="true"
                />
                <span className="max-w-[82px] sm:max-w-[126px] truncate">
                  {persona.displayName}
                </span>
              </button>

              <div
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 font-mono-num text-xs whitespace-nowrap shrink-0 ${
                  huntComplete
                    ? 'border-[#fbbf24]/55 bg-[#fbbf24]/16 text-[#fde68a]'
                    : 'border-white/12 bg-white/[0.04] text-[#e0f2fe]'
                }`}
                aria-label={`Gifts Found ${collectedCount} of ${totalGifts}`}
              >
                <Gift className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                <span>
                  {collectedCount}/{totalGifts}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setRadarOpen((prev) => !prev)}
                aria-pressed={radarOpen}
                aria-label="Toggle Park Map & Fast Travel"
                title="Toggle Mini-Radar & Fast Travel"
                className={`rf-control-btn inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  radarOpen
                    ? 'border-[#7dd3fc]/60 bg-[#7dd3fc]/16 text-[#e0f2fe]'
                    : 'text-[#cbd5e1]'
                }`}
              >
                <Map className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span className="hidden sm:inline">Map</span>
              </button>

              <span className="hidden xl:inline-flex items-center gap-1.5 px-2 font-mono-num text-[11px] text-[#94a3b8] whitespace-nowrap">
                <span>{telemetry.headingDeg}°</span>
                <span aria-hidden="true">·</span>
                <span>{telemetry.distanceFromTree.toFixed(1)}m</span>
                {(telemetry.santaPhase === 'descending' ||
                  telemetry.santaPhase === 'landed' ||
                  telemetry.santaVisibleOverhead) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans font-medium text-[#fbbf24]">
                      {telemetry.santaPhase === 'landed'
                        ? 'Santa at Castle'
                        : telemetry.santaPhase === 'descending'
                          ? 'Santa landing'
                          : 'Santa overhead'}
                    </span>
                  </>
                )}
              </span>
            </div>

            {/* Top-Right Spatial Pill: ./song.mp3 Audio + SFX, Sky Mode, Postcard */}
            <div className="pointer-events-auto rf-glass-pill flex items-center gap-1 sm:gap-1.5 rounded-full p-1.5">
              {/* Local ./song.mp3 Audio Control */}
              <div
                className={`flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] p-0.5 pr-1 md:pr-2 ${
                  song.isPlaying ? 'rf-is-playing' : ''
                }`}
                role="region"
                aria-label="Audio controls for local song"
              >
                <button
                  type="button"
                  id="audio-mute-btn"
                  onClick={song.togglePlay}
                  aria-pressed={song.isPlaying}
                  aria-label={song.isPlaying ? 'Stop background song' : 'Play background song'}
                  title="Play / Pause ./song.mp3"
                  className="rf-control-btn flex h-7 w-7 items-center justify-center rounded-full"
                >
                  {song.isPlaying ? (
                    <span className="inline-flex h-3 items-end gap-0.5" aria-hidden="true">
                      <span className="rf-eq-bar rf-eq-1" />
                      <span className="rf-eq-bar rf-eq-2" />
                      <span className="rf-eq-bar rf-eq-3" />
                      <span className="rf-eq-bar rf-eq-4" />
                    </span>
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#cbd5e1]" aria-hidden="true" />
                  )}
                </button>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={song.volumePct}
                  onChange={(e) => song.setVolumePct(Number(e.target.value))}
                  aria-label="Sound volume"
                  className="rf-slider hidden md:block w-14 lg:w-16"
                  style={{ '--vol-fill': `${song.volumePct}%` } as React.CSSProperties}
                />

                <span className="hidden lg:inline font-mono-num min-w-[30px] text-right text-[11px] text-[#cbd5e1]">
                  {song.isPlaying ? `${song.volumePct}%` : '0%'}
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleSfx}
                aria-pressed={sfxEnabled}
                aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                title={sfxEnabled ? 'SFX On (snow, bells, fireworks)' : 'SFX Muted'}
                className={`rf-control-btn inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                  sfxEnabled ? 'text-[#e0f2fe]' : 'text-[#94a3b8]'
                }`}
              >
                {sfxEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#94a3b8]" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">SFX</span>
              </button>

              <button
                type="button"
                onClick={onToggleSkyAmbience}
                aria-pressed={skyAmbience === 'aurora'}
                title="Toggle Starry Night / Aurora Sky"
                className={`rf-control-btn inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                  skyAmbience === 'aurora'
                    ? 'border-[#34d399]/60 bg-[#34d399]/18 text-[#a7f3d0]'
                    : 'text-[#e0f2fe]'
                }`}
              >
                <MoonStar className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {skyAmbience === 'aurora' ? 'Aurora' : 'Starry'}
                </span>
              </button>

              {greeting && (greeting.recipient || greeting.sender || greeting.note) && (
                <button
                  type="button"
                  onClick={onOpenGreetingCard}
                  aria-label="Open greeting card"
                  title="View holiday greeting card"
                  className="rf-control-btn flex h-8 w-8 items-center justify-center rounded-full border-[#fbbf24]/45 bg-[#fbbf24]/15 text-[#fde68a]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={onCapturePostcard}
                aria-label="Capture Postcard"
                title="Capture clean park postcard PNG"
                className="rf-control-btn inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span className="hidden md:inline">Postcard</span>
              </button>
            </div>
          </div>

          {/* Secondary Edge Row: Mini-Radar Drawer (Left) + Live Ambience Presets (Right) */}
          <div className="flex items-start justify-between gap-2">
            <div>
              {radarOpen && (
                <ParkRadarWidget
                  radar={radarData}
                  lanternColor={persona.lanternColor}
                  onTeleport={onTeleport}
                  onClose={() => setRadarOpen(false)}
                />
              )}
            </div>

            {/* Live Ambience Presets: Cozy / Festive / Quiet */}
            <div
              className="pointer-events-auto rf-glass-pill inline-flex items-center gap-1 rounded-full p-1 ml-auto"
              role="group"
              aria-label="Park ambience mood preset"
            >
              {(
                [
                  { id: 'cozy', label: 'Cozy' },
                  { id: 'festive', label: 'Festive' },
                  { id: 'quiet', label: 'Quiet' },
                ] as const
              ).map((preset) => {
                const active = ambiencePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectAmbiencePreset(preset.id)}
                    aria-pressed={active}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#fbbf24]/22 text-[#fde68a] border border-[#fbbf24]/45'
                        : 'text-[#cbd5e1] hover:text-[#f8fafc] border border-transparent'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quiet Spatial Toast Notification / Auto-Recovery Notice */}
          {(recoveryNotice || activityToast || gyroNotice || pointerLocked) && (
            <div className="pointer-events-none flex justify-center px-2 pt-0.5">
              <div className="pointer-events-auto rf-glass-pill rf-modal-enter flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs text-[#e0f2fe]">
                {recoveryNotice && (
                  <ShieldAlert className="h-3.5 w-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {recoveryNotice ||
                    activityToast?.message ||
                    gyroNotice ||
                    'FPS mouse look active — press Esc to release cursor'}
                </span>
                {recoveryNotice ? (
                  <button
                    type="button"
                    onClick={onDismissRecovery}
                    aria-label="Dismiss notice"
                    className="rounded-full p-0.5 text-[#94a3b8] hover:text-[#f8fafc]"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ) : (
                  huntComplete && (
                    <button
                      type="button"
                      onClick={onResetHunt}
                      className="rounded-full border border-[#fbbf24]/50 bg-[#fbbf24]/18 px-2.5 py-0.5 text-[11px] font-medium text-[#fde68a] hover:bg-[#fbbf24]/28 whitespace-nowrap"
                    >
                      Replay Hunt
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div />
      )}

      {/* 2A. Character Selection / Assignment Modal */}
      {isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onEnterPark();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/68 backdrop-blur-md p-3 sm:p-4 overflow-y-auto touch-pan-y"
        >
          <form
            onSubmit={handleConfirmEnter}
            className="rf-glass-panel rf-modal-enter my-auto w-full max-w-xl rounded-[26px] p-5 sm:p-7 text-[#f8fafc]"
          >
            <div className="mb-3.5 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  First-Person Christmas Park VR
                </p>
                <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
                  Choose Your Park Character
                </h1>
              </div>
              <button
                type="button"
                onClick={onEnterPark}
                aria-label="Close character modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Explore the snowy park through your character&apos;s eyes—cross the pond bridge by the campfire, ring bells on the centerpiece tree, collect 5 hidden golden gifts, and watch Santa fly overhead.
            </p>

            {/* Persona Preset Cards */}
            <div className="mb-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CHARACTER_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                      active
                        ? 'border-[#7dd3fc]/65 bg-[#7dd3fc]/14 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                        : 'border-white/14 bg-white/[0.04] hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#f8fafc]">
                        {preset.roleTitle}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.lanternColor }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="mt-1 font-mono-num text-[11px] text-[#94a3b8]">
                      {preset.eyeHeight.toFixed(2)}m · {preset.walkSpeed.toFixed(1)} m/s
                    </span>
                    <span className="mt-1.5 text-xs leading-snug text-[#cbd5e1]">
                      {preset.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Character Name & Lantern Accent */}
            <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="character-name-input"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Character Name
                </label>
                <input
                  id="character-name-input"
                  type="text"
                  maxLength={24}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Enter character name"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                  Handheld Lantern Glow
                </span>
                <div className="flex items-center gap-2 pt-1">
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
                          chosen ? 'scale-110 border-white' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
              <p className="text-xs text-[#94a3b8]">
                Drag to look · Tap scene for sparkles · WASD or pad to walk
              </p>
              <button
                type="submit"
                className="rf-cta-luminous inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#ff5a5f] to-[#fbbf24] px-5 py-2 text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{isExploring ? 'Apply & Resume POV' : 'Enter Park POV'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2B. Postcard Snapshot Preview & Download Modal */}
      {postcardUrl && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onClosePostcard();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/72 backdrop-blur-md p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Captured Park Postcard"
        >
          <div className="rf-glass-panel rf-modal-enter w-full max-w-2xl rounded-[26px] p-4 sm:p-6 text-[#f8fafc]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  RainyFocus Snapshot
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight">
                  Christmas Park Postcard
                </h2>
              </div>
              <button
                type="button"
                onClick={onClosePostcard}
                aria-label="Close postcard preview"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/16 bg-[#050814]">
              <img
                src={postcardUrl}
                alt="Captured 3D snapshot of Christmas Park VR"
                className="block max-h-[58vh] w-full object-contain"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <span className="font-mono-num text-xs text-[#94a3b8]">
                {persona.displayName} · Gifts {collectedCount}/{totalGifts}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {canShareFiles && (
                  <button
                    type="button"
                    onClick={handleSharePostcard}
                    className="rf-control-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap"
                  >
                    <Share2 className="h-4 w-4 text-[#7dd3fc]" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                )}

                <a
                  href={postcardUrl}
                  download="christmas-park-postcard.png"
                  className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download PNG</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2C. Custom Christmas Card / Secret Message & Shareable Invite Link Modal */}
      {isInviteModalOpen && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseInviteModal();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/72 backdrop-blur-md p-3 sm:p-5 overflow-y-auto touch-pan-y"
          role="dialog"
          aria-modal="true"
          aria-label="Share Christmas Park Greeting"
        >
          <form
            onSubmit={handleApplyBanner}
            className="rf-glass-panel rf-modal-enter my-auto w-full max-w-lg rounded-[26px] p-5 sm:p-6 text-[#f8fafc]"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  3D Holiday Card &amp; Banner
                </p>
                <h2 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-tight">
                  Create a Secret Holiday Card
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseInviteModal}
                aria-label="Close invite modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Personalize the glowing South Promenade 3D banner with a recipient, your signature, and a secret holiday note—then copy or share on WhatsApp.
            </p>

            <div className="mb-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="invite-recipient-input"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Friend / Recipient Name
                </label>
                <input
                  id="invite-recipient-input"
                  type="text"
                  maxLength={28}
                  value={inviteRecipient}
                  onChange={(e) => setInviteRecipient(e.target.value)}
                  placeholder="e.g. Maya"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>

              <div>
                <label
                  htmlFor="invite-sender-input"
                  className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
                >
                  Your Name (Sender)
                </label>
                <input
                  id="invite-sender-input"
                  type="text"
                  maxLength={28}
                  value={inviteSender}
                  onChange={(e) => setInviteSender(e.target.value)}
                  placeholder="e.g. Alex"
                  className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
                />
              </div>
            </div>

            <div className="mb-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="invite-note-input" className="font-medium text-[#cbd5e1]">
                  Secret Holiday Wish / Note (Optional)
                </label>
                <span className="font-mono-num text-[#94a3b8]">
                  {inviteNote.length}/140
                </span>
              </div>
              <textarea
                id="invite-note-input"
                rows={2}
                maxLength={140}
                value={inviteNote}
                onChange={(e) => setInviteNote(e.target.value)}
                placeholder="May your winter nights sparkle with peace and warm cocoa..."
                className="rf-input w-full resize-none rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            {/* Live Banner Preview Strip */}
            <div className="mb-4 rounded-2xl border border-[#fbbf24]/30 bg-[#09142c]/80 px-4 py-3 text-center">
              <p className="font-display text-base sm:text-lg font-bold text-[#f8fafc]">
                {inviteRecipient.trim()
                  ? `Merry Christmas, ${inviteRecipient.trim()}!`
                  : 'Merry Christmas!'}
              </p>
              {inviteNote.trim() && (
                <p className="mt-1 text-xs italic text-[#e0f2fe]">
                  &ldquo;{inviteNote.trim()}&rdquo;
                </p>
              )}
              <p className="mt-1 text-xs text-[#fde68a]">
                {inviteSender.trim()
                  ? `With warm wishes from ${inviteSender.trim()}`
                  : 'Add your name to sign the card'}
              </p>
            </div>

            {/* Shareable Invite Link & WhatsApp Share */}
            <div className="mb-5">
              <label
                htmlFor="invite-share-url"
                className="mb-1.5 block text-xs font-medium text-[#cbd5e1]"
              >
                Shareable Card Link
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="invite-share-url"
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="rf-input min-w-[160px] flex-1 rounded-2xl border border-white/16 bg-[#050814]/75 px-3.5 py-2 font-mono-num text-xs text-[#7dd3fc]"
                />
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#e0f2fe] whitespace-nowrap shrink-0"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                      <span className="text-[#a7f3d0]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-[#34d399]/45 bg-[#34d399]/16 px-3.5 py-1.5 text-xs font-medium text-[#a7f3d0] whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/12 pt-4">
              {greeting ? (
                <button
                  type="button"
                  onClick={() => {
                    onApplyGreeting(null);
                    onCloseInviteModal();
                  }}
                  className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#cbd5e1] whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#ff5a5f]" aria-hidden="true" />
                  <span>Clear Banner</span>
                </button>
              ) : (
                <span className="text-xs text-[#94a3b8]">Visible on South Promenade</span>
              )}

              <button
                type="submit"
                className="rf-cta-luminous inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Apply 3D Card</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2D. Send a Wish — Sky Lantern Modal */}
      {isWishModalOpen && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseWishModal();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/72 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Send a Holiday Wish Sky Lantern"
        >
          <form
            onSubmit={handleWishSubmit}
            className="rf-glass-panel rf-modal-enter my-auto w-full max-w-md rounded-[26px] p-5 sm:p-6 text-[#f8fafc]"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="font-mono-num text-xs text-[#fbbf24]">
                  Sky Lantern Wish
                </p>
                <h2 className="font-display mt-0.5 text-xl sm:text-2xl font-bold tracking-tight">
                  Send a Wish to the Sky
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseWishModal}
                aria-label="Close wish modal"
                className="rf-control-btn flex h-9 w-9 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mb-4 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Write a short holiday wish and release a warm glowing paper lantern above the Christmas park.
            </p>

            <div className="mb-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="wish-text-input" className="font-medium text-[#cbd5e1]">
                  Your Holiday Wish
                </label>
                <span className="font-mono-num text-[#94a3b8]">
                  {wishDraft.length}/60
                </span>
              </div>
              <input
                id="wish-text-input"
                type="text"
                maxLength={60}
                value={wishDraft}
                onChange={(e) => setWishDraft(e.target.value)}
                placeholder="Peace, joy & cozy winter nights..."
                autoFocus
                className="rf-input w-full rounded-2xl border border-white/18 bg-[#050814]/75 px-3.5 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a3b8]"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={!wishDraft.trim()}
                className="rf-cta-luminous inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f97316] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Release Sky Lantern</span>
              </button>
            </div>

            {wishes.length > 0 && (
              <div className="mt-5 border-t border-white/12 pt-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#cbd5e1]">
                    Recent Park Wishes
                  </span>
                  <button
                    type="button"
                    onClick={onClearWishes}
                    className="text-[11px] text-[#94a3b8] hover:text-[#ff5a5f]"
                  >
                    Clear
                  </button>
                </div>
                <ul className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {wishes.map((w) => (
                    <li
                      key={w.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-1.5 text-xs text-[#e0f2fe]"
                    >
                      <span className="truncate">{w.text}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onReleaseWish(w.text);
                          onCloseWishModal();
                        }}
                        className="shrink-0 text-[11px] font-medium text-[#fbbf24] hover:underline whitespace-nowrap"
                      >
                        Re-release
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>
        </div>
      )}

      {/* 2E. Optional Glass Greeting Card View */}
      {isGreetingCardOpen && greeting && !isCharacterModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseGreetingCard();
          }}
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#040711]/72 backdrop-blur-md p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Christmas Greeting Card"
        >
          <div className="rf-glass-panel rf-modal-enter w-full max-w-md rounded-[26px] p-6 sm:p-7 text-center text-[#f8fafc]">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#fbbf24]/35 bg-[#fbbf24]/15">
              <HeartHandshake className="h-5 w-5 text-[#fbbf24]" aria-hidden="true" />
            </div>
            <p className="font-mono-num text-xs text-[#fbbf24]">
              Christmas Park Invitation
            </p>
            <h2 className="font-display mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#f8fafc]">
              {greeting.recipient
                ? `Merry Christmas, ${greeting.recipient}!`
                : 'Merry Christmas!'}
            </h2>
            {greeting.note && (
              <blockquote className="mt-3 rounded-2xl border border-white/14 bg-white/[0.04] px-4 py-3 text-sm italic leading-relaxed text-[#e0f2fe]">
                &ldquo;{greeting.note}&rdquo;
              </blockquote>
            )}
            {greeting.sender && (
              <p className="mt-2.5 text-sm text-[#fde68a]">
                With warm wishes from {greeting.sender}
              </p>
            )}
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#cbd5e1]">
              Look toward the South Promenade to see your custom 3D greeting banner glowing beside the giant Christmas tree.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onCloseGreetingCard();
                  onOpenInviteModal();
                }}
                className="rf-control-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Edit / Share</span>
              </button>
              <button
                type="button"
                onClick={onCloseGreetingCard}
                className="rf-cta-luminous inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-1.5 text-xs sm:text-sm font-semibold text-[#050814] shadow-lg whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Explore Park</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Bottom Spatial Controls — Pure View Toggle or Edge-Docked Walk Pad + Floating Action Pill */}
      {!anyModalOpen && (
        <div className="pointer-events-none flex flex-col items-center">
          {pureView ? (
            <button
              type="button"
              onClick={() => setPureView(false)}
              className="pointer-events-auto rf-glass-pill rf-modal-enter inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-[#e0f2fe] hover:border-white/30"
              aria-label="Show HUD controls"
            >
              <Eye className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
              <span>Show HUD (H)</span>
            </button>
          ) : (
            <div className="flex w-full max-w-6xl items-end justify-between gap-2">
              {/* Ergonomic Thumb-Friendly Walk D-Pad (Bottom-Left) */}
              <div
                className="pointer-events-auto rf-glass-pill grid grid-cols-3 gap-1 rounded-[18px] sm:rounded-[20px] p-1 sm:p-1.5 shrink-0"
                role="group"
                aria-label="Walk controls"
              >
                <div />
                <button
                  type="button"
                  {...bindWalkHold('forward')}
                  aria-label="Walk forward"
                  title="Walk Forward (W)"
                  className="rf-control-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl"
                >
                  <ArrowUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </button>
                <div />
                <button
                  type="button"
                  {...bindWalkHold('left')}
                  aria-label="Walk left"
                  title="Walk Left (A)"
                  className="rf-control-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl"
                >
                  <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  {...bindWalkHold('backward')}
                  aria-label="Walk backward"
                  title="Walk Backward (S)"
                  className="rf-control-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl"
                >
                  <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  {...bindWalkHold('right')}
                  aria-label="Walk right"
                  title="Walk Right (D)"
                  className="rf-control-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl"
                >
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Floating Spatial Action Dock (Bottom-Center / Right) */}
              <div className="pointer-events-auto rf-glass-pill flex min-w-0 flex-wrap items-center justify-end sm:justify-center gap-1 sm:gap-1.5 rounded-[22px] sm:rounded-full px-1.5 sm:px-2 py-1 sm:py-1.5">
                <button
                  type="button"
                  onClick={onOpenWishModal}
                  aria-label="Send a Wish Sky Lantern"
                  title="Send a glowing wish sky lantern"
                  className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium text-[#fde68a] whitespace-nowrap"
                >
                  <Send className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span className="hidden sm:inline">Wish</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenInviteModal}
                  aria-label="Invite Friend and Customize 3D Banner"
                  title="Create 3D greeting banner & shareable invite link"
                  className={`rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap ${
                    greeting ? 'border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fde68a]' : 'text-[#e0f2fe]'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5 text-[#fbbf24]" aria-hidden="true" />
                  <span className="hidden sm:inline">Invite</span>
                </button>

                <button
                  type="button"
                  onClick={onTriggerSantaDrop}
                  aria-label="Summon Santa parachute gift drop"
                  title="Summon a parachute gift drop from Santa's sleigh"
                  className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium text-[#ff5a5f] whitespace-nowrap"
                >
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Gift Drop</span>
                </button>

                <button
                  type="button"
                  onClick={onLaunchFireworks}
                  aria-label="Launch festive fireworks"
                  title="Launch festive fireworks over the park"
                  className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium text-[#ff5a5f] whitespace-nowrap"
                >
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Fireworks</span>
                </button>

                <button
                  type="button"
                  onClick={onSpotSanta}
                  aria-label="Spot Santa in the sky"
                  title="Look toward Santa's flying sleigh"
                  className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium text-[#fbbf24] whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Spot Santa</span>
                </button>

                <button
                  type="button"
                  onClick={onWatchSantaArrival}
                  aria-label="Watch Santa land at the Winter Castle"
                  title="Guide Santa's sleigh to land in the Castle Courtyard"
                  className={`rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium whitespace-nowrap ${
                    telemetry.santaPhase === 'descending' || telemetry.santaPhase === 'landed'
                      ? 'border-[#34d399]/55 bg-[#34d399]/16 text-[#a7f3d0]'
                      : 'text-[#e0f2fe]'
                  }`}
                >
                  <PlaneLanding className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span className="hidden md:inline">
                    {telemetry.santaPhase === 'landed' ? 'At Castle' : 'Santa Land'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleGyro}
                  aria-pressed={gyroEnabled}
                  aria-label="Toggle Gyro VR Look"
                  title="Toggle Gyro VR Look"
                  className={`rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                    gyroEnabled ? 'border-[#7dd3fc] bg-[#7dd3fc]/20 text-[#e0f2fe]' : 'text-[#cbd5e1]'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span className="hidden xl:inline">Gyro</span>
                </button>

                <button
                  type="button"
                  onClick={onTogglePointerLock}
                  aria-pressed={pointerLocked}
                  title="Toggle FPS mouse look"
                  className={`rf-control-btn hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium whitespace-nowrap ${
                    pointerLocked ? 'border-[#34d399] bg-[#34d399]/20 text-[#e0f2fe]' : 'text-[#cbd5e1]'
                  }`}
                >
                  <Crosshair className="h-3.5 w-3.5 text-[#34d399]" aria-hidden="true" />
                  <span>FPS</span>
                </button>

                <button
                  type="button"
                  onClick={onResetView}
                  aria-label="Reset camera position"
                  title="Reset POV to South Promenade"
                  className="rf-control-btn flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-[#cbd5e1]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setPureView(true)}
                  aria-label="Hide HUD for Pure View"
                  title="Hide HUD / Pure View (H)"
                  className="rf-control-btn inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 text-xs font-medium text-[#cbd5e1] whitespace-nowrap"
                >
                  <EyeOff className="h-3.5 w-3.5 text-[#7dd3fc]" aria-hidden="true" />
                  <span className="hidden md:inline">Pure View</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
