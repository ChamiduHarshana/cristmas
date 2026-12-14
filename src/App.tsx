import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ParkErrorBoundary } from './components/ParkErrorBoundary';
import { ParkHUD } from './components/ParkHUD';
import { ParkLandingPage } from './components/ParkLandingPage';
import { ParkLoadingScreen } from './components/ParkLoadingScreen';
import { ParkVRCanvas } from './park/ParkVRCanvas';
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
} from './park/types';
import { useLocalSong } from './park/useLocalSong';

type ViewStage = 'landing' | 'loading' | 'park';

const TOTAL_GIFTS = 5;
const WISHES_STORAGE_KEY = 'rainyfocus_park_wishes_v1';

function parseGreetingFromUrl(): ParkGreeting | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    let to = (params.get('to') || '').trim().slice(0, 28);
    let from = (params.get('from') || '').trim().slice(0, 28);
    let note = (params.get('note') || '').trim().slice(0, 140);
    if (!to && !from && !note && window.location.hash.includes('?')) {
      const hashQuery = window.location.hash.split('?')[1];
      const hParams = new URLSearchParams(hashQuery);
      to = (hParams.get('to') || '').trim().slice(0, 28);
      from = (hParams.get('from') || '').trim().slice(0, 28);
      note = (hParams.get('note') || '').trim().slice(0, 140);
    }
    if (!to && !from && !note) return null;
    return { recipient: to, sender: from, note: note || undefined };
  } catch {
    return null;
  }
}

function loadStoredWishes(): ParkWish[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(WISHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ParkWish =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.text === 'string' &&
          typeof item.createdAt === 'number',
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

function saveStoredWishes(wishes: ParkWish[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(wishes.slice(0, 6)));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export default function App() {
  const [viewStage, setViewStage] = useState<ViewStage>('landing');
  const [parkMounted, setParkMounted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [hasVisitedPark, setHasVisitedPark] = useState(false);

  const [persona, setPersona] = useState<CharacterPersona>(CHARACTER_PRESETS[0]);
  const [isCharacterModalOpen, setIsCharacterModalOpen] = useState(false);
  const [isExploring, setIsExploring] = useState(false);

  const [skyAmbience, setSkyAmbience] = useState<SkyAmbience>('starry');
  const [ambiencePreset, setAmbiencePreset] = useState<ParkAmbiencePreset>('cozy');
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [collectedGiftIds, setCollectedGiftIds] = useState<string[]>([]);

  const [greeting, setGreeting] = useState<ParkGreeting | null>(() => parseGreetingFromUrl());
  const [wishes, setWishes] = useState<ParkWish[]>(() => loadStoredWishes());
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isWishModalOpen, setIsWishModalOpen] = useState(false);
  const [isGreetingCardOpen, setIsGreetingCardOpen] = useState(false);

  const [spotSantaTrigger, setSpotSantaTrigger] = useState(0);
  const [watchSantaArrivalTrigger, setWatchSantaArrivalTrigger] = useState(0);
  const [resetViewTrigger, setResetViewTrigger] = useState(0);
  const [pointerLockTrigger, setPointerLockTrigger] = useState(0);
  const [fireworksTrigger, setFireworksTrigger] = useState(0);
  const [resetHuntTrigger, setResetHuntTrigger] = useState(0);
  const [captureRequestCounter, setCaptureRequestCounter] = useState(0);
  const [santaDropTrigger, setSantaDropTrigger] = useState(0);
  const [wishReleaseRequest, setWishReleaseRequest] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [teleportRequest, setTeleportRequest] = useState<{
    id: number;
    spot: TeleportSpot;
  } | null>(null);

  const [isCapturing, setIsCapturing] = useState(false);
  const [postcardUrl, setPostcardUrl] = useState<string | null>(null);

  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [gyroNotice, setGyroNotice] = useState<string | null>(null);
  const [activityToast, setActivityToast] = useState<ActivityToast | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const recoveryTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);
  const wishCounterRef = useRef(0);
  const teleportCounterRef = useRef(0);
  const hasShownInviteWelcomeRef = useRef(false);

  const [telemetry, setTelemetry] = useState<ParkTelemetry>({
    headingDeg: 0,
    distanceFromTree: 14.5,
    santaVisibleOverhead: false,
    santaPhase: 'circling',
  });

  const [radarData, setRadarData] = useState<ParkRadarSnapshot>({
    playerX: 0,
    playerZ: 14.5,
    headingDeg: 0,
    gifts: [],
    santaDrop: { active: false, x: 0, z: 0 },
    santa: { x: 21.5, z: -13.5, phase: 'circling' },
  });

  const walkInputRef = useRef<WalkInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
  });

  const song = useLocalSong();

  const showActivityToast = useCallback((message: string, durationMs = 3600) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    toastIdRef.current += 1;
    setActivityToast({ id: toastIdRef.current, message });
    toastTimerRef.current = window.setTimeout(() => {
      setActivityToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const showRecoveryNotice = useCallback((message: string, durationMs = 5200) => {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    setRecoveryNotice(message);
    recoveryTimerRef.current = window.setTimeout(() => {
      setRecoveryNotice(null);
      recoveryTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    const onWindowError = (event: ErrorEvent) => {
      if (event.message && /ResizeObserver|Script error/i.test(event.message)) return;
      showRecoveryNotice('Recovered from a minor browser hiccup — park controls ready.');
    };
    const onUnhandledRejection = () => {
      showRecoveryNotice('Background action recovered smoothly.');
    };
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
    };
  }, [showRecoveryNotice]);

  const handleBeginEnterPark = useCallback(() => {
    song.unlockPlay();
    setParkMounted(true);
    setIsCharacterModalOpen(false);
    setIsExploring(false);
    setViewStage('loading');
  }, [song]);

  const handleLoadingFinished = useCallback(() => {
    setViewStage('park');
    setHasVisitedPark(true);
    setIsExploring(true);
    if (greeting && !hasShownInviteWelcomeRef.current) {
      hasShownInviteWelcomeRef.current = true;
      showActivityToast(
        greeting.sender
          ? `Special park greeting from ${greeting.sender} — banner glowing ahead!`
          : 'Welcome to your personalized Christmas Park!',
        4600,
      );
    } else {
      showActivityToast(
        'Find 5 Golden Gifts, tap the sky for sparkles, or send a wish lantern!',
        4200,
      );
    }
  }, [greeting, showActivityToast]);

  const handleQuickStart = useCallback(() => {
    song.unlockPlay();
    setParkMounted(true);
    setIsCharacterModalOpen(false);
    handleLoadingFinished();
  }, [song, handleLoadingFinished]);

  const handleEnterParkFromModal = useCallback(() => {
    setIsCharacterModalOpen(false);
    setIsExploring(true);
    song.unlockPlay();
  }, [song]);

  const handleReturnHome = useCallback(() => {
    setIsExploring(false);
    setIsCharacterModalOpen(false);
    setIsInviteModalOpen(false);
    setIsWishModalOpen(false);
    setIsGreetingCardOpen(false);
    setPostcardUrl(null);
    setViewStage('landing');
  }, []);

  const handleGiftCollected = useCallback(
    (giftId: string, giftLabel: string) => {
      setCollectedGiftIds((prev) => {
        if (prev.includes(giftId)) return prev;
        const next = [...prev, giftId];
        if (next.length >= TOTAL_GIFTS) {
          showActivityToast(
            `All ${TOTAL_GIFTS} Golden Gifts Found! Tree Celebration Active`,
            5600,
          );
        } else {
          showActivityToast(
            `Found ${giftLabel} (${next.length} / ${TOTAL_GIFTS})`,
            3400,
          );
        }
        return next;
      });
    },
    [showActivityToast],
  );

  const handleBellChimed = useCallback(
    (_bellIndex: number, label?: string) => {
      showActivityToast(label || 'Tree ornament chimed!', 2100);
    },
    [showActivityToast],
  );

  const handleApplyGreeting = useCallback(
    (nextGreeting: ParkGreeting | null) => {
      setGreeting(nextGreeting);
      if (nextGreeting) {
        showActivityToast(
          nextGreeting.recipient
            ? `3D Holiday Card updated for ${nextGreeting.recipient}!`
            : '3D Holiday Card updated on the South Promenade!',
          3400,
        );
      } else {
        showActivityToast('3D Greeting Banner cleared.', 2200);
      }
    },
    [showActivityToast],
  );

  const handleReleaseWish = useCallback(
    (rawText: string) => {
      const text = rawText.trim().slice(0, 60);
      if (!text) return;
      wishCounterRef.current += 1;
      setWishReleaseRequest({ id: wishCounterRef.current, text });

      setWishes((prev) => {
        const filtered = prev.filter((w) => w.text !== text);
        const next: ParkWish[] = [
          { id: `${Date.now()}-${wishCounterRef.current}`, text, createdAt: Date.now() },
          ...filtered,
        ].slice(0, 6);
        saveStoredWishes(next);
        return next;
      });

      showActivityToast(`Wish sky lantern released: "${text}"`, 4000);
    },
    [showActivityToast],
  );

  const handleClearWishes = useCallback(() => {
    setWishes([]);
    saveStoredWishes([]);
    showActivityToast('Cleared saved wish history.', 2200);
  }, [showActivityToast]);

  const handleSantaDropLaunched = useCallback(
    (message: string) => {
      showActivityToast(message, 4200);
    },
    [showActivityToast],
  );

  const handleSantaDropOpened = useCallback(
    (message: string) => {
      showActivityToast(message, 4800);
    },
    [showActivityToast],
  );

  const handleSantaPhaseNotice = useCallback(
    (message: string) => {
      showActivityToast(message, 4500);
    },
    [showActivityToast],
  );

  const handleResetHunt = useCallback(() => {
    setCollectedGiftIds([]);
    setResetHuntTrigger((c) => c + 1);
    showActivityToast('Golden Gift Hunt reset — 5 gifts hidden in the park!', 3200);
  }, [showActivityToast]);

  const handleToggleSkyAmbience = useCallback(() => {
    setSkyAmbience((prev) => {
      const next = prev === 'starry' ? 'aurora' : 'starry';
      showActivityToast(
        next === 'aurora' ? 'Aurora Sky activated' : 'Starry Night sky restored',
        2400,
      );
      return next;
    });
  }, [showActivityToast]);

  const handleSelectAmbiencePreset = useCallback(
    (preset: ParkAmbiencePreset) => {
      setAmbiencePreset(preset);
      const label =
        preset === 'cozy'
          ? 'Cozy Ambience: warm fireside & gentle snowfall'
          : preset === 'festive'
            ? 'Festive Ambience: bright lights & brisk snowfall'
            : 'Quiet Ambience: calm moonlight & soft snow';
      showActivityToast(label, 2500);
    },
    [showActivityToast],
  );

  const handleTeleport = useCallback(
    (spot: TeleportSpot) => {
      teleportCounterRef.current += 1;
      setTeleportRequest({ id: teleportCounterRef.current, spot });
      showActivityToast(`Arrived at ${spot.label}`, 2400);
    },
    [showActivityToast],
  );

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      showActivityToast(next ? 'Park sound effects on' : 'Park sound effects muted', 2000);
      return next;
    });
  }, [showActivityToast]);

  const handleCapturePostcard = useCallback(() => {
    setIsCapturing(true);
    // Allow two animation frames so HUD unmounts completely before WebGL capture
    globalThis.requestAnimationFrame(() => {
      globalThis.requestAnimationFrame(() => {
        setCaptureRequestCounter((c) => c + 1);
      });
    });
  }, []);

  const handlePostcardCaptured = useCallback(
    (dataUrl: string) => {
      setIsCapturing(false);
      if (dataUrl) {
        setPostcardUrl(dataUrl);
      } else {
        showActivityToast('Could not capture snapshot in this browser.', 3000);
      }
    },
    [showActivityToast],
  );

  const handleToggleGyro = useCallback(async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      setGyroNotice(null);
      return;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in globalThis)) {
      setGyroNotice('Gyro VR unavailable on this device — drag or use FPS Look instead.');
      globalThis.setTimeout(() => setGyroNotice(null), 3500);
      return;
    }

    const DOE = (
      globalThis as unknown as {
        DeviceOrientationEvent?: {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        };
      }
    ).DeviceOrientationEvent;

    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setGyroEnabled(true);
          setGyroNotice(null);
        } else {
          setGyroNotice('Motion permission declined — drag to look around.');
          globalThis.setTimeout(() => setGyroNotice(null), 3500);
        }
      } catch {
        setGyroNotice('Gyro VR requires HTTPS/mobile sensors — drag to look around.');
        globalThis.setTimeout(() => setGyroNotice(null), 3500);
      }
      return;
    }

    setGyroEnabled(true);
    setGyroNotice(null);
  }, [gyroEnabled]);

  const handleGyroFallback = useCallback((msg: string) => {
    setGyroEnabled(false);
    setGyroNotice(msg);
    globalThis.setTimeout(() => setGyroNotice(null), 3500);
  }, []);

  return (
    <ParkErrorBoundary onRecover={handleReturnHome}>
      <main
        className={`relative h-[100dvh] w-screen overflow-hidden bg-[#060b16] text-[#f8fafc] ${
          viewStage === 'park' ? 'touch-none overscroll-none' : ''
        }`}
      >
        {parkMounted && (
          <ParkErrorBoundary
            fallbackTitle="3D View Needed a Quick Refresh"
            onRecover={() => {
              setParkMounted(false);
              window.setTimeout(() => setParkMounted(true), 50);
            }}
          >
            <ParkVRCanvas
              persona={persona}
              isExploring={isExploring}
              isPaused={viewStage === 'landing'}
              skyAmbience={skyAmbience}
              ambiencePreset={ambiencePreset}
              sfxEnabled={sfxEnabled}
              greeting={greeting}
              walkInputRef={walkInputRef}
              spotSantaTrigger={spotSantaTrigger}
              watchSantaArrivalTrigger={watchSantaArrivalTrigger}
              resetViewTrigger={resetViewTrigger}
              pointerLockTrigger={pointerLockTrigger}
              fireworksTrigger={fireworksTrigger}
              resetHuntTrigger={resetHuntTrigger}
              captureRequestCounter={captureRequestCounter}
              wishReleaseRequest={wishReleaseRequest}
              santaDropTrigger={santaDropTrigger}
              teleportRequest={teleportRequest}
              collectedGiftIds={collectedGiftIds}
              gyroEnabled={gyroEnabled}
              onSceneReady={() => setSceneReady(true)}
              onSceneError={(msg) => showRecoveryNotice(msg, 6000)}
              onGyroFallback={handleGyroFallback}
              onPointerLockChange={setPointerLocked}
              onTelemetry={setTelemetry}
              onRadarUpdate={setRadarData}
              onGiftCollected={handleGiftCollected}
              onBellChimed={handleBellChimed}
              onPostcardCaptured={handlePostcardCaptured}
              onSantaDropOpened={handleSantaDropOpened}
              onSantaDropLaunched={handleSantaDropLaunched}
              onSantaPhaseNotice={handleSantaPhaseNotice}
            />
          </ParkErrorBoundary>
        )}

        {viewStage === 'park' && (
          <ParkHUD
            persona={persona}
            isCharacterModalOpen={isCharacterModalOpen}
            isExploring={isExploring}
            isCapturing={isCapturing}
            telemetry={telemetry}
            radarData={radarData}
            skyAmbience={skyAmbience}
            ambiencePreset={ambiencePreset}
            sfxEnabled={sfxEnabled}
            collectedCount={collectedGiftIds.length}
            totalGifts={TOTAL_GIFTS}
            activityToast={activityToast}
            recoveryNotice={recoveryNotice}
            postcardUrl={postcardUrl}
            greeting={greeting}
            wishes={wishes}
            isInviteModalOpen={isInviteModalOpen}
            isWishModalOpen={isWishModalOpen}
            isGreetingCardOpen={isGreetingCardOpen}
            gyroEnabled={gyroEnabled}
            pointerLocked={pointerLocked}
            gyroNotice={gyroNotice}
            song={song}
            walkInputRef={walkInputRef}
            onSelectPersona={setPersona}
            onEnterPark={handleEnterParkFromModal}
            onOpenCharacterModal={() => setIsCharacterModalOpen(true)}
            onSpotSanta={() => setSpotSantaTrigger((c) => c + 1)}
            onWatchSantaArrival={() => setWatchSantaArrivalTrigger((c) => c + 1)}
            onLaunchFireworks={() => setFireworksTrigger((c) => c + 1)}
            onTriggerSantaDrop={() => setSantaDropTrigger((c) => c + 1)}
            onToggleSkyAmbience={handleToggleSkyAmbience}
            onSelectAmbiencePreset={handleSelectAmbiencePreset}
            onTeleport={handleTeleport}
            onDismissRecovery={() => setRecoveryNotice(null)}
            onToggleSfx={handleToggleSfx}
            onCapturePostcard={handleCapturePostcard}
            onClosePostcard={() => setPostcardUrl(null)}
            onResetHunt={handleResetHunt}
            onResetView={() => setResetViewTrigger((c) => c + 1)}
            onToggleGyro={handleToggleGyro}
            onTogglePointerLock={() => setPointerLockTrigger((c) => c + 1)}
            onOpenInviteModal={() => setIsInviteModalOpen(true)}
            onCloseInviteModal={() => setIsInviteModalOpen(false)}
            onApplyGreeting={handleApplyGreeting}
            onOpenWishModal={() => setIsWishModalOpen(true)}
            onCloseWishModal={() => setIsWishModalOpen(false)}
            onReleaseWish={handleReleaseWish}
            onClearWishes={handleClearWishes}
            onOpenGreetingCard={() => setIsGreetingCardOpen(true)}
            onCloseGreetingCard={() => setIsGreetingCardOpen(false)}
            onReturnHome={handleReturnHome}
          />
        )}

        {viewStage === 'loading' && (
          <ParkLoadingScreen
            sceneReady={sceneReady}
            personaName={persona.displayName}
            greeting={greeting}
            isReturnVisit={hasVisitedPark}
            onFinished={handleLoadingFinished}
          />
        )}

        {viewStage === 'landing' && (
          <ParkLandingPage
            persona={persona}
            greeting={greeting}
            hasVisitedPark={hasVisitedPark}
            song={song}
            onSelectPersona={setPersona}
            onEnterPark={handleBeginEnterPark}
            onQuickStart={handleQuickStart}
          />
        )}
      </main>
    </ParkErrorBoundary>
  );
}
