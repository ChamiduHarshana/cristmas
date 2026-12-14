import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCcw, Sparkles } from 'lucide-react';
import { createProceduralTextures } from './materials';
import { buildChristmasParkWorld } from './buildParkWorld';
import { buildSantaSleigh } from './buildSantaSleigh';
import { buildFireworksSystem } from './buildFireworks';
import { SoundEffectsEngine } from './soundEffects';
import type {
  CharacterPersona,
  ParkAmbiencePreset,
  ParkGreeting,
  ParkRadarSnapshot,
  ParkTelemetry,
  RadarGiftMarker,
  RadarLetterMarker,
  SkyAmbience,
  TeleportSpot,
  WalkInputState,
} from './types';

interface ParkVRCanvasProps {
  persona: CharacterPersona;
  isExploring: boolean;
  isPaused?: boolean;
  skyAmbience: SkyAmbience;
  ambiencePreset: ParkAmbiencePreset;
  sfxEnabled: boolean;
  greeting: ParkGreeting | null;
  walkInputRef: React.MutableRefObject<WalkInputState>;
  spotSantaTrigger: number;
  watchSantaArrivalTrigger: number;
  resetViewTrigger: number;
  pointerLockTrigger: number;
  fireworksTrigger: number;
  resetHuntTrigger: number;
  captureRequestCounter: number;
  wishReleaseRequest: { id: number; text: string } | null;
  santaDropTrigger: number;
  teleportRequest: { id: number; spot: TeleportSpot } | null;
  collectedGiftIds: string[];
  santaLetterSlots: boolean[];
  openDoorTrigger: number;
  enterRoomTrigger: number;
  exitRoomTrigger: number;
  openGiantGiftTrigger: number;
  letterHintTrigger: number;
  resetCastlePuzzleTrigger: number;
  gyroEnabled: boolean;
  onSceneReady?: () => void;
  onSceneError?: (msg: string) => void;
  onGyroFallback: (msg: string) => void;
  onPointerLockChange: (locked: boolean) => void;
  onTelemetry: (telemetry: ParkTelemetry) => void;
  onRadarUpdate?: (radar: ParkRadarSnapshot) => void;
  onGiftCollected: (giftId: string, giftLabel: string) => void;
  onLetterCollected: (letter: string, letterId: string) => void;
  onSecretDoorOpened: () => void;
  onSecretDoorLockedNotice: () => void;
  onGiantGiftOpened: () => void;
  onLetterHint: (message: string) => void;
  onBellChimed: (bellIndex: number, label?: string) => void;
  onPostcardCaptured: (dataUrl: string) => void;
  onSantaDropOpened: (message: string) => void;
  onSantaDropLaunched?: (message: string) => void;
  onSantaPhaseNotice?: (message: string) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = obj;
  while (current) {
    if (!current.visible) return false;
    current = current.parent;
  }
  return true;
}

export const ParkVRCanvas: React.FC<ParkVRCanvasProps> = ({
  persona,
  isExploring,
  isPaused = false,
  skyAmbience,
  ambiencePreset,
  sfxEnabled,
  greeting,
  walkInputRef,
  spotSantaTrigger,
  watchSantaArrivalTrigger,
  resetViewTrigger,
  pointerLockTrigger,
  fireworksTrigger,
  resetHuntTrigger,
  captureRequestCounter,
  wishReleaseRequest,
  santaDropTrigger,
  teleportRequest,
  collectedGiftIds,
  santaLetterSlots,
  openDoorTrigger,
  enterRoomTrigger,
  exitRoomTrigger,
  openGiantGiftTrigger,
  letterHintTrigger,
  resetCastlePuzzleTrigger,
  gyroEnabled,
  onSceneReady,
  onSceneError,
  onGyroFallback,
  onPointerLockChange,
  onTelemetry,
  onRadarUpdate,
  onGiftCollected,
  onLetterCollected,
  onSecretDoorOpened,
  onSecretDoorLockedNotice,
  onGiantGiftOpened,
  onLetterHint,
  onBellChimed,
  onPostcardCaptured,
  onSantaDropOpened,
  onSantaDropLaunched,
  onSantaPhaseNotice,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Reactive refs so WebGL scene stays mounted smoothly across UI updates
  const personaRef = useRef(persona);
  personaRef.current = persona;
  const exploringRef = useRef(isExploring);
  exploringRef.current = isExploring;
  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;
  const gyroEnabledRef = useRef(gyroEnabled);
  gyroEnabledRef.current = gyroEnabled;
  const skyAmbienceRef = useRef(skyAmbience);
  skyAmbienceRef.current = skyAmbience;
  const ambiencePresetRef = useRef(ambiencePreset);
  ambiencePresetRef.current = ambiencePreset;
  const sfxEnabledRef = useRef(sfxEnabled);
  sfxEnabledRef.current = sfxEnabled;
  const greetingRef = useRef(greeting);
  greetingRef.current = greeting;
  const collectedGiftIdsRef = useRef(collectedGiftIds);
  collectedGiftIdsRef.current = collectedGiftIds;
  const santaLetterSlotsRef = useRef(santaLetterSlots);
  santaLetterSlotsRef.current = santaLetterSlots;

  const spotTriggerRef = useRef(spotSantaTrigger);
  const arrivalTriggerRef = useRef(watchSantaArrivalTrigger);
  const resetTriggerRef = useRef(resetViewTrigger);
  const pointerLockTriggerRef = useRef(pointerLockTrigger);
  const fireworksTriggerRef = useRef(fireworksTrigger);
  const resetHuntTriggerRef = useRef(resetHuntTrigger);
  const captureTriggerRef = useRef(captureRequestCounter);
  const wishReleaseRef = useRef<number | null>(null);
  const santaDropTriggerRef = useRef(santaDropTrigger);
  const teleportTriggerRef = useRef<number | null>(null);
  const openDoorTriggerRef = useRef(openDoorTrigger);
  const enterRoomTriggerRef = useRef(enterRoomTrigger);
  const exitRoomTriggerRef = useRef(exitRoomTrigger);
  const openGiantGiftTriggerRef = useRef(openGiantGiftTrigger);
  const letterHintTriggerRef = useRef(letterHintTrigger);
  const resetCastlePuzzleTriggerRef = useRef(resetCastlePuzzleTrigger);

  const callbacksRef = useRef({
    onSceneReady,
    onSceneError,
    onGyroFallback,
    onPointerLockChange,
    onTelemetry,
    onRadarUpdate,
    onGiftCollected,
    onLetterCollected,
    onSecretDoorOpened,
    onSecretDoorLockedNotice,
    onGiantGiftOpened,
    onLetterHint,
    onBellChimed,
    onPostcardCaptured,
    onSantaDropOpened,
    onSantaDropLaunched,
    onSantaPhaseNotice,
  });
  callbacksRef.current = {
    onSceneReady,
    onSceneError,
    onGyroFallback,
    onPointerLockChange,
    onTelemetry,
    onRadarUpdate,
    onGiftCollected,
    onLetterCollected,
    onSecretDoorOpened,
    onSecretDoorLockedNotice,
    onGiantGiftOpened,
    onLetterHint,
    onBellChimed,
    onPostcardCaptured,
    onSantaDropOpened,
    onSantaDropLaunched,
    onSantaPhaseNotice,
  };

  const controlActionRef = useRef<{
    triggerSpotSanta: () => void;
    triggerWatchSantaArrival: () => void;
    triggerResetView: () => void;
    triggerPointerLock: () => void;
    triggerFireworks: () => void;
    triggerResetHunt: () => void;
    triggerCapturePostcard: () => void;
    triggerWishLantern: () => void;
    triggerSantaDrop: () => void;
    triggerOpenDoor: () => void;
    triggerEnterRoom: () => void;
    triggerExitRoom: () => void;
    triggerOpenGiantGift: () => void;
    triggerLetterHint: () => void;
    triggerResetCastlePuzzle: () => void;
    setLetterCollectedSlots: (slots: boolean[]) => void;
    teleportTo: (spot: TeleportSpot) => void;
    setGreeting: (g: ParkGreeting | null) => void;
    setSkyAmbience: (mode: SkyAmbience) => void;
    setAmbiencePreset: (preset: ParkAmbiencePreset) => void;
    setSfxEnabled: (enabled: boolean) => void;
    setPaused: (paused: boolean) => void;
    updateLanternColor: (hex: number) => void;
  } | null>(null);

  useEffect(() => {
    if (spotSantaTrigger !== spotTriggerRef.current) {
      spotTriggerRef.current = spotSantaTrigger;
      controlActionRef.current?.triggerSpotSanta();
    }
  }, [spotSantaTrigger]);

  useEffect(() => {
    if (watchSantaArrivalTrigger !== arrivalTriggerRef.current) {
      arrivalTriggerRef.current = watchSantaArrivalTrigger;
      controlActionRef.current?.triggerWatchSantaArrival();
    }
  }, [watchSantaArrivalTrigger]);

  useEffect(() => {
    if (resetViewTrigger !== resetTriggerRef.current) {
      resetTriggerRef.current = resetViewTrigger;
      controlActionRef.current?.triggerResetView();
    }
  }, [resetViewTrigger]);

  useEffect(() => {
    if (pointerLockTrigger !== pointerLockTriggerRef.current) {
      pointerLockTriggerRef.current = pointerLockTrigger;
      controlActionRef.current?.triggerPointerLock();
    }
  }, [pointerLockTrigger]);

  useEffect(() => {
    if (fireworksTrigger !== fireworksTriggerRef.current) {
      fireworksTriggerRef.current = fireworksTrigger;
      controlActionRef.current?.triggerFireworks();
    }
  }, [fireworksTrigger]);

  useEffect(() => {
    if (resetHuntTrigger !== resetHuntTriggerRef.current) {
      resetHuntTriggerRef.current = resetHuntTrigger;
      controlActionRef.current?.triggerResetHunt();
    }
  }, [resetHuntTrigger]);

  useEffect(() => {
    if (captureRequestCounter !== captureTriggerRef.current) {
      captureTriggerRef.current = captureRequestCounter;
      controlActionRef.current?.triggerCapturePostcard();
    }
  }, [captureRequestCounter]);

  useEffect(() => {
    if (wishReleaseRequest && wishReleaseRequest.id !== wishReleaseRef.current) {
      wishReleaseRef.current = wishReleaseRequest.id;
      controlActionRef.current?.triggerWishLantern();
    }
  }, [wishReleaseRequest]);

  useEffect(() => {
    if (santaDropTrigger !== santaDropTriggerRef.current) {
      santaDropTriggerRef.current = santaDropTrigger;
      controlActionRef.current?.triggerSantaDrop();
    }
  }, [santaDropTrigger]);

  useEffect(() => {
    if (teleportRequest && teleportRequest.id !== teleportTriggerRef.current) {
      teleportTriggerRef.current = teleportRequest.id;
      controlActionRef.current?.teleportTo(teleportRequest.spot);
    }
  }, [teleportRequest]);

  useEffect(() => {
    controlActionRef.current?.setLetterCollectedSlots(santaLetterSlots);
  }, [santaLetterSlots]);

  useEffect(() => {
    if (openDoorTrigger !== openDoorTriggerRef.current) {
      openDoorTriggerRef.current = openDoorTrigger;
      controlActionRef.current?.triggerOpenDoor();
    }
  }, [openDoorTrigger]);

  useEffect(() => {
    if (enterRoomTrigger !== enterRoomTriggerRef.current) {
      enterRoomTriggerRef.current = enterRoomTrigger;
      controlActionRef.current?.triggerEnterRoom();
    }
  }, [enterRoomTrigger]);

  useEffect(() => {
    if (exitRoomTrigger !== exitRoomTriggerRef.current) {
      exitRoomTriggerRef.current = exitRoomTrigger;
      controlActionRef.current?.triggerExitRoom();
    }
  }, [exitRoomTrigger]);

  useEffect(() => {
    if (openGiantGiftTrigger !== openGiantGiftTriggerRef.current) {
      openGiantGiftTriggerRef.current = openGiantGiftTrigger;
      controlActionRef.current?.triggerOpenGiantGift();
    }
  }, [openGiantGiftTrigger]);

  useEffect(() => {
    if (letterHintTrigger !== letterHintTriggerRef.current) {
      letterHintTriggerRef.current = letterHintTrigger;
      controlActionRef.current?.triggerLetterHint();
    }
  }, [letterHintTrigger]);

  useEffect(() => {
    if (resetCastlePuzzleTrigger !== resetCastlePuzzleTriggerRef.current) {
      resetCastlePuzzleTriggerRef.current = resetCastlePuzzleTrigger;
      controlActionRef.current?.triggerResetCastlePuzzle();
    }
  }, [resetCastlePuzzleTrigger]);

  useEffect(() => {
    controlActionRef.current?.setGreeting(greeting);
  }, [greeting]);

  useEffect(() => {
    controlActionRef.current?.setSkyAmbience(skyAmbience);
  }, [skyAmbience]);

  useEffect(() => {
    controlActionRef.current?.setAmbiencePreset(ambiencePreset);
  }, [ambiencePreset]);

  useEffect(() => {
    controlActionRef.current?.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    controlActionRef.current?.updateLanternColor(persona.accentHex);
  }, [persona.accentHex]);

  useEffect(() => {
    controlActionRef.current?.setPaused(isPaused);
  }, [isPaused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setWebglFailed(false);
    setContextLost(false);

    let disposed = false;
    let frameId = 0;

    let renderer: THREE.WebGLRenderer;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let textures: ReturnType<typeof createProceduralTextures> | null = null;
    let world: ReturnType<typeof buildChristmasParkWorld> | null = null;
    let santa: ReturnType<typeof buildSantaSleigh> | null = null;
    let fireworks: ReturnType<typeof buildFireworksSystem> | null = null;
    const sfx = new SoundEffectsEngine();

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;
    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery.addEventListener('change', onReducedChange);

    const isSoftwareGl = detectSoftwareGl();

    try {
      // 1. Renderer Setup
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(
        container.clientWidth || window.innerWidth,
        container.clientHeight || window.innerHeight,
      );
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      renderer.domElement.style.cursor = 'grab';
      container.appendChild(renderer.domElement);
    } catch {
      setWebglFailed(true);
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      callbacksRef.current.onSceneError?.(
        '3D WebGL context could not start here — using cozy fallback view.',
      );
      callbacksRef.current.onSceneReady?.();
      return;
    }

    const canvasEl = renderer.domElement;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    // Prevent pinch/multi-touch browser zoom inside 3D viewport
    const onCanvasTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const onCanvasTouchMove = (e: TouchEvent) => {
      if (exploringRef.current || e.touches.length > 1) {
        e.preventDefault();
      }
    };
    const onGestureStart = (e: Event) => {
      e.preventDefault();
    };
    canvasEl.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
    canvasEl.addEventListener('touchmove', onCanvasTouchMove, { passive: false });
    canvasEl.addEventListener('gesturestart', onGestureStart);

    // 2. Scene, Midnight Navy Fog & Studio Environment Reflections
    const scene = new THREE.Scene();
    const skyColor = 0x060b16;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(skyColor, 0.0132);

    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmremGenerator.dispose();
    } catch {
      // Proceed cleanly even if PMREM generation fails on low-capability GPUs
    }

    // 3. Camera & First-Person POV Lantern Rig
    const camera = new THREE.PerspectiveCamera(
      68,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      160,
    );
    camera.rotation.order = 'YXZ';

    const lanternGroup = new THREE.Group();
    const lanternFrameGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.14, 6);
    const lanternFrameMat = new THREE.MeshStandardMaterial({
      color: 0x162138,
      roughness: 0.35,
      metalness: 0.85,
    });
    const lanternCoreGeo = new THREE.SphereGeometry(0.038, 10, 10);
    const lanternCoreMat = new THREE.MeshBasicMaterial({ color: personaRef.current.accentHex });
    const lanternCapGeo = new THREE.ConeGeometry(0.075, 0.055, 6);

    const lFrame = new THREE.Mesh(lanternFrameGeo, lanternFrameMat);
    const lCore = new THREE.Mesh(lanternCoreGeo, lanternCoreMat);
    const lCap = new THREE.Mesh(lanternCapGeo, lanternFrameMat);
    lCap.position.y = 0.095;
    const povLight = new THREE.PointLight(personaRef.current.accentHex, 3.2, 7.5, 1.8);
    lanternGroup.add(lFrame, lCore, lCap, povLight);
    lanternGroup.position.set(0.36, -0.32, -0.52);
    camera.add(lanternGroup);
    scene.add(camera);

    // 4. Three-Point Winter Night Lighting
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0b162e, 0.85);
    scene.add(hemiLight);

    const moonKeyLight = new THREE.DirectionalLight(0xe0f2fe, 1.15);
    moonKeyLight.position.set(22, 34, -22);
    moonKeyLight.castShadow = !isSoftwareGl;
    moonKeyLight.shadow.mapSize.width = 1024;
    moonKeyLight.shadow.mapSize.height = 1024;
    moonKeyLight.shadow.camera.near = 2;
    moonKeyLight.shadow.camera.far = 115;
    moonKeyLight.shadow.camera.left = -36;
    moonKeyLight.shadow.camera.right = 36;
    moonKeyLight.shadow.camera.top = 52;
    moonKeyLight.shadow.camera.bottom = -32;
    moonKeyLight.shadow.bias = -0.0005;
    moonKeyLight.shadow.normalBias = 0.02;
    scene.add(moonKeyLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.35);
    rimLight.position.set(-18, 12, 18);
    scene.add(rimLight);

    // 5. World, Santa Sleigh, Fireworks & Sound Effects (guarded)
    try {
      textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
      world = buildChristmasParkWorld(scene, textures, isSoftwareGl);
      world.setSkyAmbience(skyAmbienceRef.current);
      world.setAmbiencePreset(ambiencePresetRef.current);
      world.setGreeting(greetingRef.current);
      world.setLetterCollectedSlots(santaLetterSlotsRef.current);
      santa = buildSantaSleigh(scene, textures, world.colliders);
      fireworks = buildFireworksSystem(scene, textures.snowflakeSprite);
      sfx.setEnabled(sfxEnabledRef.current);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    } catch {
      setWebglFailed(true);
      callbacksRef.current.onSceneError?.(
        '3D park scene hit a shader issue — switched to cozy fallback.',
      );
      callbacksRef.current.onSceneReady?.();
      try {
        world?.dispose();
        santa?.dispose();
        fireworks?.dispose();
        textures?.dispose();
        envTarget?.dispose();
        renderer.dispose();
        if (canvasEl.parentNode === container) {
          container.removeChild(canvasEl);
        }
      } catch {
        // Ignore teardown errors
      }
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      canvasEl.removeEventListener('touchstart', onCanvasTouchStart);
      canvasEl.removeEventListener('touchmove', onCanvasTouchMove);
      canvasEl.removeEventListener('gesturestart', onGestureStart);
      return;
    }

    const activeWorld = world;
    const activeSanta = santa;
    const activeFireworks = fireworks;

    // 6. First-Person POV State
    const playerPos = new THREE.Vector3(0, personaRef.current.eyeHeight, 14.5);
    let yaw = 0; // 0 = looking -Z toward the Giant Centerpiece Tree
    let pitch = 0.14;
    let targetYaw: number | null = null;
    let targetPitch: number | null = null;
    let walkBobPhase = 0;
    let currentEyeHeight = personaRef.current.eyeHeight;
    let stepSoundAccumulator = 0.25;

    let targetExposure =
      ambiencePresetRef.current === 'festive'
        ? 1.18
        : ambiencePresetRef.current === 'quiet'
          ? 1.02
          : 1.14;

    // Keyboard state (+ 'E' contextual interact for Secret Door / Giant Gift Box)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      keys[e.code] = true;
      sfx.unlock();
      if (e.code === 'KeyE' && exploringRef.current) {
        if (activeWorld.isPlayerNearGiantGift(playerPos) && !activeWorld.isGiantGiftOpened()) {
          controlActionRef.current?.triggerOpenGiantGift();
        } else if (activeWorld.isPlayerNearDoor(playerPos)) {
          if (activeWorld.isDoorOpen()) {
            controlActionRef.current?.triggerEnterRoom();
          } else {
            controlActionRef.current?.triggerOpenDoor();
          }
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Raycaster for Interactive Tree Bells, Golden Gifts, Santa Drops & Tap Sparkles
    const raycaster = new THREE.Raycaster();
    raycaster.far = 36;
    const pointerNdc = new THREE.Vector2();
    const _tapPoint = new THREE.Vector3();
    const _tapOffset = new THREE.Vector3();
    const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25);
    let lastEmptyTapTime = 0;

    const handleSceneTapAt = (ndcX: number, ndcY: number) => {
      if (!exploringRef.current) return;
      pointerNdc.set(ndcX, ndcY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(activeWorld.interactiveObjects, false);
      const validHit = hits.find((h) => isObjectVisibleInHierarchy(h.object));

      if (!validHit) {
        const now = performance.now();
        const isDoubleTap = now - lastEmptyTapTime < 340;
        lastEmptyTapTime = now;

        let hasPoint = false;
        if (raycaster.ray.direction.y < -0.05) {
          const hitGround = raycaster.ray.intersectPlane(_groundPlane, _tapPoint);
          if (hitGround && _tapPoint.distanceTo(camera.position) <= 24) {
            hasPoint = true;
          }
        }
        if (!hasPoint) {
          _tapPoint
            .copy(raycaster.ray.origin)
            .addScaledVector(raycaster.ray.direction, 13.5);
          if (_tapPoint.y < 0.45) _tapPoint.y = 0.45;
        }

        activeWorld.triggerSparkleAt(_tapPoint, isDoubleTap ? 0xfbbf24 : 0x7dd3fc);
        if (isDoubleTap) {
          _tapOffset.set(_tapPoint.x + 0.45, _tapPoint.y + 0.35, _tapPoint.z - 0.35);
          activeWorld.triggerSparkleAt(_tapOffset, 0xff5a5f);
        }
        sfx.playSparkleTap(isDoubleTap);
        return;
      }

      const meta = validHit.object.userData as {
        interactiveType?:
          | 'golden-gift'
          | 'tree-bell'
          | 'music-chime'
          | 'santa-drop'
          | 'letter-gift'
          | 'secret-door'
          | 'giant-castle-gift';
        giftId?: string;
        giftLabel?: string;
        letterDropId?: string;
        letter?: string;
        bellIndex?: number;
        chimeLabel?: string;
      };

      if (meta.interactiveType === 'letter-gift' && meta.letterDropId && meta.letter) {
        const picked = activeWorld.collectLetterDrop(meta.letterDropId);
        if (picked) {
          const prevFound = santaLetterSlotsRef.current.filter(Boolean).length;
          sfx.playGiftFound(prevFound + 1, prevFound + 1 >= 5);
          callbacksRef.current.onLetterCollected(picked.letter, picked.id);
          emitRadarNow();
        }
      } else if (meta.interactiveType === 'secret-door') {
        controlActionRef.current?.triggerOpenDoor();
      } else if (meta.interactiveType === 'giant-castle-gift') {
        controlActionRef.current?.triggerOpenGiantGift();
      } else if (meta.interactiveType === 'santa-drop') {
        const bonus = activeWorld.collectSantaDrop();
        if (bonus) {
          activeFireworks.launchSalvo(3);
          sfx.playGiftFound(5, false);
          sfx.playFireworkBurst();
          callbacksRef.current.onSantaDropOpened(bonus.message);
        }
      } else if (meta.interactiveType === 'golden-gift' && meta.giftId) {
        const collectedPos = activeWorld.collectGift(meta.giftId);
        if (collectedPos) {
          const nextCount = collectedGiftIdsRef.current.includes(meta.giftId)
            ? collectedGiftIdsRef.current.length
            : collectedGiftIdsRef.current.length + 1;
          const isComplete = nextCount >= 5;
          sfx.playGiftFound(nextCount, isComplete);
          if (isComplete) {
            activeWorld.startTreeCelebration();
            activeFireworks.launchSalvo(5);
            sfx.playFireworkBurst();
          }
          callbacksRef.current.onGiftCollected(meta.giftId, meta.giftLabel || 'Golden Gift');
        }
      } else if (meta.interactiveType === 'tree-bell' || meta.interactiveType === 'music-chime') {
        const idx = meta.bellIndex ?? 0;
        activeWorld.triggerBellSparkle(validHit.object, validHit.point);
        sfx.playBellChime(0.84 + (idx % 6) * 0.11);
        callbacksRef.current.onBellChimed(idx, meta.chimeLabel);
      }
    };

    // Pointer / Drag Look + Tap Raycast + PointerLock Look
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let lastHoverCheck = 0;

    const cancelAssist = () => {
      targetYaw = null;
      targetPitch = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      sfx.unlock();
      if (document.pointerLockElement === canvasEl) {
        if (e.button === 0) {
          handleSceneTapAt(0, 0);
        }
        return;
      }
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
      cancelAssist();
      canvasEl.style.cursor = 'grabbing';
      try {
        canvasEl.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic pointer events
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === canvasEl) {
        cancelAssist();
        yaw -= e.movementX * 0.0024;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0024, -1.32, 1.38);
        return;
      }

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        yaw += dx * 0.0042;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.0042, -1.32, 1.38);
        return;
      }

      // Subtle hover cursor cue when hovering interactive gifts or bells
      if (exploringRef.current && e.target === canvasEl) {
        const now = performance.now();
        if (now - lastHoverCheck > 70) {
          lastHoverCheck = now;
          const rect = canvasEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            pointerNdc.set(
              ((e.clientX - rect.left) / rect.width) * 2 - 1,
              -((e.clientY - rect.top) / rect.height) * 2 + 1,
            );
            raycaster.setFromCamera(pointerNdc, camera);
            const hits = raycaster.intersectObjects(activeWorld.interactiveObjects, false);
            const hasVisibleHit = hits.some((h) => isObjectVisibleInHierarchy(h.object));
            canvasEl.style.cursor = hasVisibleHit ? 'pointer' : 'grab';
          }
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = isDragging;
      isDragging = false;
      canvasEl.style.cursor = 'grab';
      try {
        if (canvasEl.hasPointerCapture?.(e.pointerId)) {
          canvasEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release error
      }

      if (wasDragging && document.pointerLockElement !== canvasEl) {
        const distMoved = Math.hypot(e.clientX - downX, e.clientY - downY);
        const elapsedMs = performance.now() - downTime;
        if (distMoved < 8 && elapsedMs < 450) {
          const rect = canvasEl.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            handleSceneTapAt(ndcX, ndcY);
          }
        }
      }
    };

    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const onLockChange = () => {
      callbacksRef.current.onPointerLockChange(document.pointerLockElement === canvasEl);
    };
    document.addEventListener('pointerlockchange', onLockChange);

    // Optional VR / DeviceOrientation Gyro Look
    let gyroBaseAlpha: number | null = null;
    let gyroYawOffset = yaw;
    const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
      try {
        if (!gyroEnabledRef.current || ev.alpha == null || ev.beta == null) return;
        if (gyroBaseAlpha === null) {
          gyroBaseAlpha = ev.alpha;
          gyroYawOffset = yaw;
        }
        const deltaAlpha = THREE.MathUtils.degToRad(ev.alpha - gyroBaseAlpha);
        yaw = gyroYawOffset + deltaAlpha;
        const tiltPitch = THREE.MathUtils.degToRad((ev.beta - 75) * 0.85);
        pitch = THREE.MathUtils.clamp(tiltPitch, -1.2, 1.32);
      } catch {
        // Guard against unusual sensor values
      }
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);

    // Pre-allocated math helpers for zero-GC animation loop
    const clock = new THREE.Clock();
    const _forward = new THREE.Vector3();
    const _right = new THREE.Vector3();
    const _moveVec = new THREE.Vector3();
    const _upAxis = new THREE.Vector3(0, 1, 0);
    const _camFwd = new THREE.Vector3();
    const _santaPos = new THREE.Vector3();
    const _toSanta = new THREE.Vector3();
    const _lanternFwd = new THREE.Vector3();
    const _teleportSparkPos = new THREE.Vector3();
    const radarGiftsBuf: RadarGiftMarker[] = [];
    const radarLettersBuf: RadarLetterMarker[] = [];
    const radarDropBuf = { active: false, x: 0, z: 0 };

    let telemetryAccumulator = 0;
    let autoDropTimer = 0;
    let nextAutoDropAt = 14;
    let renderFailureCount = 0;
    let prevSantaPhase = activeSanta.getPhase();

    const resolveCollisions = (pos: THREE.Vector3) => {
      const playerRadius = 0.45;
      for (const col of activeWorld.colliders) {
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        const minD = col.radius + playerRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          const dist = Math.max(0.001, Math.sqrt(distSq));
          const push = (minD - dist) / dist;
          pos.x += dx * push;
          pos.z += dz * push;
        }
      }
      activeWorld.clampPlayerPosition(pos);
    };

    const emitRadarNow = () => {
      if (!callbacksRef.current.onRadarUpdate) return;
      activeWorld.fillRadarData(radarGiftsBuf, radarLettersBuf, radarDropBuf);
      activeSanta.getWorldPosition(_santaPos);
      const deg = Math.round(((THREE.MathUtils.radToDeg(-yaw) % 360) + 360) % 360);
      callbacksRef.current.onRadarUpdate({
        playerX: playerPos.x,
        playerZ: playerPos.z,
        headingDeg: deg,
        gifts: radarGiftsBuf.map((g) => ({ ...g })),
        letterDrops: radarLettersBuf.map((l) => ({ ...l })),
        secretDoorUnlocked: activeWorld.isDoorUnlocked(),
        inGiftRoom: activeWorld.isPlayerInsideRoom(playerPos),
        santaDrop: { ...radarDropBuf },
        santa: {
          x: _santaPos.x,
          z: _santaPos.z,
          phase: activeSanta.getPhase(),
        },
      });
    };

    // Expose imperative triggers
    controlActionRef.current = {
      triggerSpotSanta: () => {
        sfx.unlock();
        sfx.playSleighBells();
        activeSanta.getWorldPosition(_santaPos);
        _toSanta.subVectors(_santaPos, playerPos);
        const horizDist = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
        targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
        targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horizDist), -1.32, 1.38);
      },
      triggerWatchSantaArrival: () => {
        sfx.unlock();
        sfx.playSleighBells();
        const started = activeSanta.triggerLandingSequence();
        activeSanta.getWorldPosition(_santaPos);
        _toSanta.subVectors(_santaPos, playerPos);
        const horizDist = Math.max(0.01, Math.hypot(_toSanta.x, _toSanta.z));
        targetYaw = Math.atan2(-_toSanta.x, -_toSanta.z);
        targetPitch = THREE.MathUtils.clamp(Math.atan2(_toSanta.y, horizDist), -1.32, 1.38);
        if (started) {
          callbacksRef.current.onSantaPhaseNotice?.(
            'Santa is descending toward the Castle Courtyard Landing Pad!',
          );
        } else {
          callbacksRef.current.onSantaPhaseNotice?.(
            'Santa is waiting on the Castle Courtyard Landing Pad right now!',
          );
        }
      },
      triggerResetView: () => {
        playerPos.set(0, personaRef.current.eyeHeight, 14.5);
        targetYaw = 0;
        targetPitch = 0.14;
        emitRadarNow();
      },
      teleportTo: (spot: TeleportSpot) => {
        sfx.unlock();
        const groundY = activeWorld.groundHeightAt(spot.x, spot.z);
        playerPos.set(spot.x, groundY + currentEyeHeight, spot.z);
        resolveCollisions(playerPos);
        const dx = spot.lookX - playerPos.x;
        const dz = spot.lookZ - playerPos.z;
        const lookYaw = Math.atan2(-dx, -dz);
        yaw = lookYaw;
        pitch = 0.08;
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        _teleportSparkPos.set(
          playerPos.x - Math.sin(lookYaw) * 2.2,
          groundY + 1.35,
          playerPos.z - Math.cos(lookYaw) * 2.2,
        );
        activeWorld.triggerSparkleAt(_teleportSparkPos, 0xfbbf24);
        sfx.playSparkleTap(false);
        emitRadarNow();
      },
      triggerPointerLock: () => {
        sfx.unlock();
        if (document.pointerLockElement === canvasEl) {
          document.exitPointerLock?.();
        } else if (canvasEl.requestPointerLock) {
          Promise.resolve(canvasEl.requestPointerLock()).catch(() => {});
        }
      },
      triggerFireworks: () => {
        sfx.unlock();
        activeFireworks.launchSalvo(3);
        sfx.playFireworkBurst();
      },
      triggerResetHunt: () => {
        activeWorld.resetGiftHunt();
        emitRadarNow();
      },
      triggerWishLantern: () => {
        sfx.unlock();
        _lanternFwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
        activeWorld.releaseWishLantern(playerPos, _lanternFwd);
        sfx.playSparkleTap(true);
      },
      triggerSantaDrop: () => {
        sfx.unlock();
        activeSanta.getWorldPosition(_santaPos);
        // Drop next shuffled SANTA letter gift if any remain in the queue; otherwise drop bonus cheer gift
        if (activeWorld.hasPendingLetterDrops()) {
          const letter = activeWorld.triggerNextLetterFromSanta(_santaPos);
          if (letter) {
            sfx.playSleighBells();
            emitRadarNow();
            callbacksRef.current.onSantaDropLaunched?.(
              `Santa dropped letter "${letter}" by parachute! Find all letters for S-A-N-T-A!`,
            );
            return;
          }
        }
        const started = activeWorld.triggerSantaDrop(_santaPos, playerPos);
        if (started) {
          sfx.playSleighBells();
          emitRadarNow();
          callbacksRef.current.onSantaDropLaunched?.(
            'Santa dropped a glowing parachute gift from the sky!',
          );
        } else {
          callbacksRef.current.onSantaDropLaunched?.(
            'A parachute gift from Santa is already waiting in the park!',
          );
        }
      },
      triggerOpenDoor: () => {
        sfx.unlock();
        if (activeWorld.isDoorOpen()) {
          controlActionRef.current?.triggerEnterRoom();
          return;
        }
        if (activeWorld.openSecretDoor()) {
          sfx.playSecretDoorOpen();
          callbacksRef.current.onSecretDoorOpened();
          emitRadarNow();
        } else {
          callbacksRef.current.onSecretDoorLockedNotice();
        }
      },
      triggerEnterRoom: () => {
        sfx.unlock();
        if (!activeWorld.isDoorUnlocked()) {
          callbacksRef.current.onSecretDoorLockedNotice();
          return;
        }
        if (!activeWorld.isDoorOpen()) {
          activeWorld.openSecretDoor();
          sfx.playSecretDoorOpen();
        }
        const entry = activeWorld.getRoomEntryTarget();
        playerPos.set(entry.x, currentEyeHeight, entry.z);
        yaw = Math.atan2(-(entry.lookX - entry.x), -(entry.lookZ - entry.z));
        pitch = 0.08;
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        emitRadarNow();
      },
      triggerExitRoom: () => {
        sfx.unlock();
        const exit = activeWorld.getCourtyardExitTarget();
        playerPos.set(exit.x, currentEyeHeight, exit.z);
        yaw = Math.atan2(-(exit.lookX - exit.x), -(exit.lookZ - exit.z));
        pitch = 0.06;
        targetYaw = null;
        targetPitch = null;
        gyroBaseAlpha = null;
        emitRadarNow();
      },
      triggerOpenGiantGift: () => {
        sfx.unlock();
        if (activeWorld.openGiantGift()) {
          sfx.playGrandRevealFanfare();
          activeFireworks.launchSalvo(6);
          sfx.playFireworkBurst();
          callbacksRef.current.onGiantGiftOpened();
        }
      },
      triggerLetterHint: () => {
        const hint = activeWorld.getNearestLetterHint(playerPos);
        if (hint) {
          const dx = hint.x - playerPos.x;
          const dz = hint.z - playerPos.z;
          const cardDir =
            Math.abs(dz) > Math.abs(dx) * 1.4
              ? dz < 0
                ? 'North toward the Castle'
                : 'South Plaza'
              : dx > 0
                ? 'East'
                : 'West';
          targetYaw = Math.atan2(-dx, -dz);
          targetPitch = 0.04;
          callbacksRef.current.onLetterHint(
            `Letter "${hint.letter}" gift is ${Math.round(hint.dist)}m ${cardDir}!`,
          );
          return;
        }
        if (!activeWorld.isDoorUnlocked()) {
          callbacksRef.current.onLetterHint(
            'Santa is parachuting the next letter gift now — watch the sky & Park Map!',
          );
          return;
        }
        const door = activeWorld.getDoorWorldPos();
        if (!activeWorld.isPlayerInsideRoom(playerPos)) {
          targetYaw = Math.atan2(-(door.x - playerPos.x), -(door.z - playerPos.z));
          targetPitch = 0.08;
          callbacksRef.current.onLetterHint(
            'SANTA spelled! Head to the Secret Castle Door at the back of the Castle Courtyard!',
          );
        } else if (!activeWorld.isGiantGiftOpened()) {
          callbacksRef.current.onLetterHint(
            'Walk up to the Giant Centerpiece Gift Box and tap it to open!',
          );
        }
      },
      triggerResetCastlePuzzle: () => {
        if (activeWorld.isPlayerInsideRoom(playerPos)) {
          const exit = activeWorld.getCourtyardExitTarget();
          playerPos.set(exit.x, currentEyeHeight, exit.z);
          yaw = Math.atan2(-(exit.lookX - exit.x), -(exit.lookZ - exit.z));
        }
        activeWorld.resetCastlePuzzle();
        emitRadarNow();
      },
      setLetterCollectedSlots: (slots: boolean[]) => {
        activeWorld.setLetterCollectedSlots(slots);
      },
      setGreeting: (g: ParkGreeting | null) => {
        activeWorld.setGreeting(g);
      },
      triggerCapturePostcard: () => {
        try {
          // Render synchronously right before reading canvas so the buffer is populated
          renderer.render(scene, camera);
          const srcW = renderer.domElement.width || 1280;
          const srcH = renderer.domElement.height || 720;
          const maxW = 1600;
          const scale = srcW > maxW ? maxW / srcW : 1;
          const outW = Math.round(srcW * scale);
          const outH = Math.round(srcH * scale);

          const offscreen = document.createElement('canvas');
          offscreen.width = outW;
          offscreen.height = outH;
          const ctx = offscreen.getContext('2d');
          if (ctx) {
            ctx.drawImage(renderer.domElement, 0, 0, outW, outH);

            // Subtle RainyFocus festive postcard signature ribbon at bottom edge
            const barH = Math.max(46, Math.round(outH * 0.068));
            const grad = ctx.createLinearGradient(0, outH - barH * 1.4, 0, outH);
            grad.addColorStop(0, 'rgba(6, 11, 22, 0)');
            grad.addColorStop(1, 'rgba(6, 11, 22, 0.82)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, outH - barH * 1.4, outW, barH * 1.4);

            const fontSize = Math.max(14, Math.round(outH * 0.022));
            ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
            ctx.fillStyle = '#f8fafc';
            ctx.textBaseline = 'middle';
            const padX = Math.max(18, Math.round(outW * 0.025));
            const centerY = outH - barH * 0.48;
            ctx.textAlign = 'left';
            ctx.fillText('RainyFocus · Christmas Park VR', padX, centerY);

            ctx.font = `500 ${Math.round(fontSize * 0.9)}px "JetBrains Mono", monospace`;
            ctx.fillStyle = '#fbbf24';
            ctx.textAlign = 'right';
            ctx.fillText(
              `${personaRef.current.displayName} · Gifts ${collectedGiftIdsRef.current.length}/5`,
              outW - padX,
              centerY,
            );

            callbacksRef.current.onPostcardCaptured(offscreen.toDataURL('image/png'));
            return;
          }
          callbacksRef.current.onPostcardCaptured(renderer.domElement.toDataURL('image/png'));
        } catch {
          callbacksRef.current.onPostcardCaptured('');
        }
      },
      setSkyAmbience: (mode: SkyAmbience) => {
        activeWorld.setSkyAmbience(mode);
      },
      setAmbiencePreset: (preset: ParkAmbiencePreset) => {
        activeWorld.setAmbiencePreset(preset);
        targetExposure = preset === 'festive' ? 1.18 : preset === 'quiet' ? 1.02 : 1.14;
      },
      setSfxEnabled: (enabled: boolean) => {
        sfx.setEnabled(enabled);
      },
      setPaused: (paused: boolean) => {
        if (paused) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          if (document.pointerLockElement === canvasEl) {
            document.exitPointerLock?.();
          }
          return;
        }
        clock.getDelta();
        if (!disposed) {
          if (isSoftwareGl) {
            try {
              renderer.render(scene, camera);
            } catch {
              // Ignore transient frame failure
            }
            afterDraw(tick);
          } else {
            cancelAnimationFrame(frameId);
            frameId = requestAnimationFrame(tick);
          }
        }
      },
      updateLanternColor: (hex: number) => {
        lanternCoreMat.color.setHex(hex);
        povLight.color.setHex(hex);
      },
    };

    // Resize handling
    const onResize = () => {
      try {
        const w = container.clientWidth || window.innerWidth;
        const h = Math.max(1, container.clientHeight || window.innerHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      } catch {
        // Ignore transient resize error
      }
    };
    window.addEventListener('resize', onResize);

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // Fallback to timer if fenceSync unavailable
      }
      frameId = window.setTimeout(cb, 80);
    };

    const tick = () => {
      if (disposed || pausedRef.current) return;
      try {
        const rawDelta = clock.getDelta();
        const delta = Math.min(rawDelta, 0.08);
        const elapsed = clock.elapsedTime;

        if (!gyroEnabledRef.current) {
          gyroBaseAlpha = null;
        }

        currentEyeHeight = THREE.MathUtils.damp(
          currentEyeHeight,
          personaRef.current.eyeHeight,
          6,
          delta,
        );
        renderer.toneMappingExposure = THREE.MathUtils.damp(
          renderer.toneMappingExposure,
          targetExposure,
          3.2,
          delta,
        );

        let isMoving = false;
        if (exploringRef.current) {
          const wi = walkInputRef.current;
          const fwdInput =
            (keys['KeyW'] || keys['ArrowUp'] || wi.forward ? 1 : 0) -
            (keys['KeyS'] || keys['ArrowDown'] || wi.backward ? 1 : 0);
          const strafeInput =
            (keys['KeyD'] || keys['ArrowRight'] || wi.right ? 1 : 0) -
            (keys['KeyA'] || keys['ArrowLeft'] || wi.left ? 1 : 0);

          if (fwdInput !== 0 || strafeInput !== 0) {
            cancelAssist();
            isMoving = true;
            _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
            _right.crossVectors(_forward, _upAxis).normalize();
            _moveVec
              .set(0, 0, 0)
              .addScaledVector(_forward, fwdInput)
              .addScaledVector(_right, strafeInput);
            if (_moveVec.lengthSq() > 0.001) {
              _moveVec.normalize();
              const sprint = keys['ShiftLeft'] || keys['ShiftRight'] || wi.sprint ? 1.45 : 1.0;
              playerPos.addScaledVector(_moveVec, personaRef.current.walkSpeed * sprint * delta);
              resolveCollisions(playerPos);
            }
          }
        }

        // Advance Santa & world (including moving train, castle pad, letter drops & secret room)
        activeSanta.update(elapsed, delta, reducedMotion);
        const santaPhase = activeSanta.getPhase();
        activeWorld.update(elapsed, delta, reducedMotion, santaPhase, exploringRef.current);
        activeFireworks.update(delta, reducedMotion);

        // Smoothly thin exponential fog indoors inside the Castle Gift Room
        const insideRoomNow = activeWorld.isPlayerInsideRoom(playerPos);
        const fogExp = scene.fog as THREE.FogExp2 | null;
        if (fogExp) {
          fogExp.density = THREE.MathUtils.damp(
            fogExp.density,
            insideRoomNow ? 0.0042 : 0.0132,
            4.5,
            delta,
          );
        }

        if (santaPhase === 'landed' && prevSantaPhase !== 'landed') {
          sfx.playSleighBells();
          if (exploringRef.current) {
            callbacksRef.current.onSantaPhaseNotice?.(
              'Santa landed in the Castle Courtyard! Walk up beside the Giant Tree to greet him!',
            );
          }
        }
        prevSantaPhase = santaPhase;

        if (exploringRef.current) {
          resolveCollisions(playerPos);

          // Proximity pickup for SANTA letter gift drops
          const letterPicked = activeWorld.checkLetterDropProximity(playerPos);
          if (letterPicked) {
            const prevFound = santaLetterSlotsRef.current.filter(Boolean).length;
            sfx.playGiftFound(prevFound + 1, prevFound + 1 >= 5);
            callbacksRef.current.onLetterCollected(letterPicked.letter, letterPicked.id);
            emitRadarNow();
          }

          // Occasional Santa parachute gift drop & proximity pickup
          autoDropTimer += delta;
          if (autoDropTimer >= nextAutoDropAt) {
            nextAutoDropAt = autoDropTimer + 36;
            if (!activeWorld.hasActiveSantaDrop()) {
              activeSanta.getWorldPosition(_santaPos);
              if (activeWorld.triggerSantaDrop(_santaPos, playerPos)) {
                sfx.playSleighBells();
                callbacksRef.current.onSantaDropLaunched?.(
                  'Santa dropped a glowing parachute gift from the sky!',
                );
              }
            }
          }

          const dropBonus = activeWorld.checkSantaDropProximity(playerPos);
          if (dropBonus) {
            activeFireworks.launchSalvo(3);
            sfx.playGiftFound(5, false);
            sfx.playFireworkBurst();
            callbacksRef.current.onSantaDropOpened(dropBonus.message);
          }
        }

        // Smooth ground elevation across arched wooden bridge + walking head-bob
        const baseGroundY = activeWorld.groundHeightAt(playerPos.x, playerPos.z);

        if (isMoving) {
          stepSoundAccumulator += delta;
          if (stepSoundAccumulator >= 0.44) {
            stepSoundAccumulator = 0;
            sfx.playSnowStep();
          }
        } else {
          stepSoundAccumulator = 0.25;
        }

        if (isMoving && !reducedMotion) {
          walkBobPhase += delta * 9.5;
          playerPos.y = baseGroundY + currentEyeHeight + Math.sin(walkBobPhase) * 0.032;
          lanternGroup.position.x = 0.36 + Math.cos(walkBobPhase * 0.5) * 0.015;
          lanternGroup.position.y = -0.32 + Math.abs(Math.sin(walkBobPhase * 0.5)) * 0.02;
        } else {
          playerPos.y = THREE.MathUtils.damp(playerPos.y, baseGroundY + currentEyeHeight, 8, delta);
          lanternGroup.position.x = THREE.MathUtils.damp(lanternGroup.position.x, 0.36, 8, delta);
          lanternGroup.position.y = THREE.MathUtils.damp(lanternGroup.position.y, -0.32, 8, delta);
        }

        if (targetYaw !== null && targetPitch !== null) {
          let diff = ((targetYaw - yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (diff < -Math.PI) diff += Math.PI * 2;
          const smoothYawTarget = yaw + diff;
          yaw = THREE.MathUtils.damp(yaw, smoothYawTarget, 5.2, delta);
          pitch = THREE.MathUtils.damp(pitch, targetPitch, 5.2, delta);

          if (Math.abs(diff) < 0.015 && Math.abs(targetPitch - pitch) < 0.015) {
            targetYaw = null;
            targetPitch = null;
          }
        }

        if (!exploringRef.current && !reducedMotion) {
          yaw = Math.sin(elapsed * 0.14) * 0.25;
        }

        camera.position.copy(playerPos);
        camera.rotation.set(pitch, yaw, 0, 'YXZ');

        telemetryAccumulator += delta;
        if (telemetryAccumulator >= 0.16) {
          telemetryAccumulator = 0;
          const deg = Math.round(((THREE.MathUtils.radToDeg(-yaw) % 360) + 360) % 360);
          const dist = Math.round(Math.hypot(playerPos.x, playerPos.z) * 10) / 10;
          activeSanta.getWorldPosition(_santaPos);
          _toSanta.subVectors(_santaPos, playerPos).normalize();
          camera.getWorldDirection(_camFwd);
          const santaVisibleOverhead = _camFwd.dot(_toSanta) > 0.72;
          const santaPhaseNow = activeSanta.getPhase();
          const nearDoorNow = activeWorld.isPlayerNearDoor(playerPos);
          const nearGiantNow = activeWorld.isPlayerNearGiantGift(playerPos);
          const doorOpenNow = activeWorld.isDoorOpen();
          const giantOpenedNow = activeWorld.isGiantGiftOpened();

          callbacksRef.current.onTelemetry({
            headingDeg: deg,
            distanceFromTree: dist,
            santaVisibleOverhead,
            santaPhase: santaPhaseNow,
            inGiftRoom: insideRoomNow,
            nearSecretDoor: nearDoorNow,
            secretDoorOpen: doorOpenNow,
            nearGiantGift: nearGiantNow,
            giantGiftOpened: giantOpenedNow,
          });
          if (exploringRef.current && callbacksRef.current.onRadarUpdate) {
            activeWorld.fillRadarData(radarGiftsBuf, radarLettersBuf, radarDropBuf);
            callbacksRef.current.onRadarUpdate({
              playerX: playerPos.x,
              playerZ: playerPos.z,
              headingDeg: deg,
              gifts: radarGiftsBuf.map((g) => ({ ...g })),
              letterDrops: radarLettersBuf.map((l) => ({ ...l })),
              secretDoorUnlocked: activeWorld.isDoorUnlocked(),
              inGiftRoom: insideRoomNow,
              santaDrop: { ...radarDropBuf },
              santa: {
                x: _santaPos.x,
                z: _santaPos.z,
                phase: santaPhaseNow,
              },
            });
          }
        }

        renderer.render(scene, camera);
        renderFailureCount = 0;
      } catch {
        renderFailureCount += 1;
        if (renderFailureCount >= 3) {
          setWebglFailed(true);
          callbacksRef.current.onSceneError?.(
            '3D renderer paused after a graphics error — tap Retry 3D.',
          );
          return;
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (gyroEnabled && typeof DeviceOrientationEvent === 'undefined') {
      callbacksRef.current.onGyroFallback('Device orientation sensor unavailable on this browser.');
    }

    try {
      renderer.render(scene, camera);
    } catch {
      // Allow loop or fallback handler to take over gracefully
    }
    emitRadarNow();
    callbacksRef.current.onSceneReady?.();

    if (!pausedRef.current) {
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('pointerlockchange', onLockChange);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      canvasEl.removeEventListener('touchstart', onCanvasTouchStart);
      canvasEl.removeEventListener('touchmove', onCanvasTouchMove);
      canvasEl.removeEventListener('gesturestart', onGestureStart);

      if (document.pointerLockElement === canvasEl) {
        try {
          document.exitPointerLock?.();
        } catch {
          // Ignore exitPointerLock error
        }
      }

      activeWorld.dispose();
      activeSanta.dispose();
      activeFireworks.dispose();
      sfx.dispose();
      textures?.dispose();
      lanternFrameGeo.dispose();
      lanternCoreGeo.dispose();
      lanternCapGeo.dispose();
      lanternFrameMat.dispose();
      lanternCoreMat.dispose();
      envTarget?.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [walkInputRef, retryCount]);

  return (
    <div className="relative w-full h-full bg-[#060b16] touch-none select-none overflow-hidden">
      <div ref={mountRef} className="w-full h-full touch-none" />

      {(contextLost || webglFailed) && (
        <div
          role="status"
          className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_50%_30%,rgba(251,191,36,0.16),transparent_45%),#060b16] text-[#f8fafc] z-10"
        >
          <div className="rf-glass-panel max-w-md rounded-[26px] p-6 sm:p-7">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#7dd3fc]/35 bg-[#7dd3fc]/14">
              <Sparkles className="h-5 w-5 text-[#7dd3fc]" aria-hidden="true" />
            </div>
            <p className="font-display text-2xl font-bold mb-2">
              {webglFailed ? 'Cozy Fallback Park View' : '3D Graphics Context Paused'}
            </p>
            <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
              {webglFailed
                ? 'Your browser restricted 3D WebGL acceleration. You can still enjoy the local holiday soundtrack, customize greetings, or retry 3D.'
                : 'Your browser temporarily paused the WebGL canvas. Tap Retry 3D or restore the tab to resume exploring.'}
            </p>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="rf-cta-luminous mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f59e0b] px-5 py-2 text-xs sm:text-sm font-semibold text-[#050814]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry 3D View</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
