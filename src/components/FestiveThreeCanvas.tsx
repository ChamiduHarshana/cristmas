import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Gift,
  RotateCcw,
  Sparkles,
  VideoOff,
} from 'lucide-react';
import type { SceneType } from '../types/surprise';
import { SCENE_META } from '../types/surprise';
import {
  buildFestiveSceneModel,
  createContactShadowTexture,
  createSnowflakeTexture,
} from '../scenes/festiveModels';
import { playFestiveChime } from '../utils/festiveAudio';

interface FestiveThreeCanvasProps {
  sceneType: SceneType;
  isRevealed: boolean;
  onTriggerReveal?: () => void;
  recipientName?: string;
  senderName?: string;
  ambientOnly?: boolean;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const FestiveThreeCanvas: React.FC<FestiveThreeCanvasProps> = ({
  sceneType,
  isRevealed,
  onTriggerReveal,
  recipientName,
  senderName,
  ambientOnly = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const arStreamRef = useRef<MediaStream | null>(null);

  const revealRef = useRef(isRevealed);
  revealRef.current = isRevealed;

  const onRevealRef = useRef(onTriggerReveal);
  onRevealRef.current = onTriggerReveal;

  const triggerBurstRef = useRef<(() => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const arActiveRef = useRef(false);
  const stagePlinthRef = useRef<THREE.Mesh | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);

  const [arMode, setArMode] = useState(false);
  const [arError, setArError] = useState<string | null>(null);
  const [arLoading, setArLoading] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglError, setWebglError] = useState(false);

  // Sync AR transparency / background cleanly without recreating renderer
  useEffect(() => {
    arActiveRef.current = arMode;
    if (sceneRef.current) {
      sceneRef.current.background = arMode ? null : new THREE.Color(0x070b0a);
      sceneRef.current.fog = arMode ? null : new THREE.FogExp2(0x070b0a, 0.045);
    }
    if (stagePlinthRef.current) {
      stagePlinthRef.current.visible = !arMode && !ambientOnly;
    }
  }, [arMode, ambientOnly]);

  // Camera AR Mode toggle using getUserMedia({ video: { facingMode: 'environment' } })
  const toggleArMode = async () => {
    if (arMode) {
      if (arStreamRef.current) {
        arStreamRef.current.getTracks().forEach((track) => track.stop());
        arStreamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setArMode(false);
      setArError(null);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setArError('Camera AR is unavailable on this device. Continuing in 3D Stage Mode.');
      return;
    }

    setArLoading(true);
    setArError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      arStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setArMode(true);
    } catch {
      setArError('Camera access was denied or unavailable. Enjoying 3D Stage Mode.');
      setArMode(false);
    } finally {
      setArLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (arStreamRef.current) {
        arStreamRef.current.getTracks().forEach((track) => track.stop());
        arStreamRef.current = null;
      }
    };
  }, []);

  // Main Three.js WebGL initialization
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = ambientOnly ? 0.92 : 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl && !ambientOnly;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = ambientOnly ? 'auto' : 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = arActiveRef.current ? null : new THREE.Color(0x070b0a);
    scene.fog = arActiveRef.current ? null : new THREE.FogExp2(0x070b0a, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    const initialCamPos = ambientOnly
      ? new THREE.Vector3(2.8, 2.3, 6.2)
      : new THREE.Vector3(0, 2.25, 5.15);
    const initialTarget = ambientOnly
      ? new THREE.Vector3(0, 1.35, 0)
      : new THREE.Vector3(0, 1.25, 0);
    camera.position.copy(initialCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableRotate = !ambientOnly;
    controls.enableZoom = !ambientOnly;
    controls.minDistance = 2.8;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = ambientOnly ? 0.42 : 0.55;
    controls.update();

    resetCameraRef.current = () => {
      camera.position.copy(initialCamPos);
      controls.target.copy(initialTarget);
      controls.update();
    };

    // 3-point warm/cool festive lighting rig
    const keyLight = new THREE.DirectionalLight(0xffe7ba, 2.2);
    keyLight.position.set(4.5, 7.5, 5.0);
    keyLight.castShadow = !isSoftwareGl && !ambientOnly;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x69b8a0, 0x1a0b0d, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xd4af37, 1.45);
    rimLight.position.set(-4.5, 4.0, -4.5);
    scene.add(rimLight);

    // Subtle dark-obsidian emerald stage plinth (hidden in Camera AR & ambient landing mode)
    const plinthGeo = new THREE.CylinderGeometry(2.3, 2.5, 0.12, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x0b1714,
      roughness: 0.42,
      metalness: 0.35,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.06;
    plinth.receiveShadow = true;
    plinth.visible = !arActiveRef.current && !ambientOnly;
    stagePlinthRef.current = plinth;
    scene.add(plinth);

    // Contact shadow grounding plane
    const contactTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(3.2, 3.2);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      opacity: ambientOnly ? 0.35 : 0.55,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.y = 0.005;
    scene.add(shadowPlane);

    // Build selected 3D centerpiece
    const model = buildFestiveSceneModel(sceneType, isSoftwareGl);
    scene.add(model.rootGroup);

    // Golden particle burst system for tap-to-reveal celebration
    const burstCount = 120;
    const burstPos = new Float32Array(burstCount * 3);
    const burstVel = new Float32Array(burstCount * 3);
    let burstAge = -1;
    const burstDuration = 1.65;

    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const flakeTex = createSnowflakeTexture();
    const burstMat = new THREE.PointsMaterial({
      size: 0.18,
      map: flakeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffd97d,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.visible = false;
    scene.add(burstPoints);

    triggerBurstRef.current = () => {
      const posAttr = burstGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < burstCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 1.6 + Math.random() * 2.8;
        posAttr.setXYZ(i, 0, 1.35, 0);
        burstVel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        burstVel[i * 3 + 1] = Math.abs(Math.cos(phi)) * speed * 1.15 + 0.6;
        burstVel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      }
      posAttr.needsUpdate = true;
      burstAge = 0;
      burstMat.opacity = 1;
      burstPoints.visible = true;
    };

    // Falling ambient snow particles
    const snowCount = ambientOnly ? 200 : 280;
    const snowPos = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    const snowDrift = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 13;
      snowPos[i * 3 + 1] = Math.random() * 8;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 13;
      snowSpeeds[i] = 0.42 + Math.random() * 0.65;
      snowDrift[i] = Math.random() * Math.PI * 2;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      size: 0.14,
      map: flakeTex,
      transparent: true,
      opacity: ambientOnly ? 0.65 : 0.85,
      depthWrite: false,
      color: 0xfff8ea,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster distinguishing tap from orbit drag
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;

    const handlePointerDown = (e: PointerEvent) => {
      if (ambientOnly) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (ambientOnly || !pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 10) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(model.hitProxy, false);
      if (hits.length > 0) {
        playFestiveChime();
        triggerBurstRef.current?.();
        onRevealRef.current?.();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (ambientOnly) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(model.hitProxy, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Animate falling snow
      const posAttr = snowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        let y = posAttr.getY(i) - snowSpeeds[i] * delta;
        let x = posAttr.getX(i) + Math.sin(elapsed + snowDrift[i]) * 0.18 * delta;
        if (y < -0.2) {
          y = 7.5;
          x = (Math.random() - 0.5) * 13;
        }
        posAttr.setY(i, y);
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;

      // Animate radial golden reveal burst
      if (burstAge >= 0) {
        burstAge += delta;
        const t = burstAge / burstDuration;
        if (t >= 1) {
          burstAge = -1;
          burstPoints.visible = false;
        } else {
          const bAttr = burstGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < burstCount; i++) {
            const x = bAttr.getX(i) + burstVel[i * 3] * delta;
            const y = bAttr.getY(i) + burstVel[i * 3 + 1] * delta;
            const z = bAttr.getZ(i) + burstVel[i * 3 + 2] * delta;
            burstVel[i * 3 + 1] -= 2.4 * delta;
            bAttr.setXYZ(i, x, y, z);
          }
          bAttr.needsUpdate = true;
          burstMat.opacity = Math.max(0, 1 - t * t);
        }
      }

      model.update(elapsed, delta, revealRef.current ? 1 : 0);
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      model.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      contactTex.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
      flakeTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [sceneType, ambientOnly]);

  const meta = SCENE_META[sceneType];

  const handleTapTrigger = () => {
    playFestiveChime();
    triggerBurstRef.current?.();
    onTriggerReveal?.();
  };

  return (
    <div className="relative w-full h-full min-h-[540px] overflow-hidden bg-[#070b0a]">
      {/* Live Camera AR Feed behind transparent WebGL canvas when AR Mode is active */}
      {!ambientOnly && (
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            arMode ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}

      {/* Isolated WebGL mount container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Fallback if WebGL context cannot initialize */}
      {webglError && !ambientOnly && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#070b0a]">
          <Sparkles className="w-10 h-10 text-[#D4AF37] mb-3" />
          <h3 className="font-display text-2xl font-semibold text-[#F4F1EA]">
            3D Scene Ready
          </h3>
          <p className="mt-2 max-w-md text-sm text-[#9FB0A9]">
            Your browser paused WebGL rendering, but your surprise card is ready right below.
          </p>
          <button
            type="button"
            onClick={handleTapTrigger}
            className="mt-5 px-5 py-2.5 rounded-full bg-[#D4AF37] text-[#070b0a] font-semibold text-sm hover:bg-[#E5C453] transition-colors cursor-pointer"
          >
            Open Surprise Card
          </button>
        </div>
      )}

      {/* Interactive HUD only when not ambientOnly */}
      {!ambientOnly && (
        <>
          {(recipientName || senderName) && (
            <div className="pointer-events-none absolute top-20 left-4 right-4 sm:right-auto z-10 max-w-md">
              <div className="inline-block rounded-2xl bg-[#0c1412]/80 border border-white/10 px-4 py-2.5 shadow-lg">
                <p className="text-xs text-[#D4AF37] font-medium">
                  {meta.title} {arMode ? '· Camera AR Active' : '· 3D Stage'}
                </p>
                {recipientName && (
                  <p className="font-display text-xl sm:text-2xl font-semibold text-[#F4F1EA] leading-tight mt-0.5">
                    For {recipientName}
                  </p>
                )}
                <p className="text-xs text-[#9FB0A9] mt-0.5">
                  {isRevealed ? 'Surprise unwrapped · drag to rotate 3D' : meta.revealPrompt}
                </p>
              </div>
            </div>
          )}

          {arError && (
            <div className="absolute top-20 right-4 max-w-sm z-20 rounded-2xl bg-[#0c1412]/90 border border-white/10 px-4 py-3 text-xs text-[#F4F1EA] flex items-start gap-2.5 shadow-xl">
              <VideoOff className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              <span className="flex-1">{arError}</span>
              <button
                type="button"
                onClick={() => setArError(null)}
                className="text-[#9FB0A9] hover:text-white font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Floating minimal bottom glass pill bar */}
          <div
            className={`absolute bottom-6 left-1/2 -translate-x-1/2 z-20 w-[min(94vw,580px)] transition-transform duration-200 ${
              dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
            }`}
          >
            <div className="flex justify-center mb-1.5">
              <button
                type="button"
                onClick={() => setDockCollapsed((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0c1412]/85 border border-white/10 text-[11px] font-medium text-[#9FB0A9] hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Show Bar</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Minimize</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5 rounded-full bg-[#0c1412]/85 border border-white/10 shadow-2xl">
              <button
                type="button"
                onClick={handleTapTrigger}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#D4AF37] text-[#070b0a] text-xs sm:text-sm font-semibold hover:bg-[#E5C453] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Gift className="w-4 h-4" />
                <span>{isRevealed ? 'View Memory Card' : 'Tap to Open Surprise'}</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleArMode()}
                disabled={arLoading}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  arMode
                    ? 'bg-[#8F1626] border-white/20 text-[#F4F1EA] hover:bg-[#A81C2E]'
                    : 'bg-white/5 border-white/10 text-[#F4F1EA] hover:bg-white/10'
                }`}
              >
                <Camera className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  {arLoading
                    ? 'Starting Camera...'
                    : arMode
                      ? 'Exit Camera AR'
                      : 'Camera AR Mode'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => resetCameraRef.current?.()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/5 border border-white/10 text-xs sm:text-sm text-[#9FB0A9] hover:text-[#F4F1EA] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Reset 3D View"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
