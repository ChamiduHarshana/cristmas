import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import { SANTA_WORD, type RadarLetterMarker } from './types';

export interface LetterCollectResult {
  id: string;
  letter: string;
  pos: THREE.Vector3;
}

export interface LetterDropsHandle {
  update: (elapsed: number, delta: number, reducedMotion: boolean, exploring: boolean) => void;
  collectById: (id: string) => LetterCollectResult | null;
  checkProximity: (playerPos: THREE.Vector3) => LetterCollectResult | null;
  triggerNextFromSanta: (santaWorldPos: THREE.Vector3) => string | null;
  getNearestHint: (playerPos: THREE.Vector3) => { letter: string; x: number; z: number; dist: number } | null;
  fillRadarMarkers: (out: RadarLetterMarker[]) => void;
  hasPendingDrops: () => boolean;
  reset: () => void;
  dispose: () => void;
}

const LETTER_BOX_COLORS = [0xe11d48, 0x0ea5e9, 0x10b981, 0xf59e0b, 0x8b5cf6];
const LETTER_RIBBON_COLORS = [0xfef08a, 0xf8fafc, 0xfbbf24, 0xffe4e6, 0xe0f2fe];

const LETTER_LANDING_SPOTS: [number, number][] = [
  [-5.2, 10.4],  // South-West Plaza
  [5.4, 9.4],    // South-East Plaza
  [-5.4, -9.2],  // North-West Plaza near Campfire
  [5.5, -9.4],   // North-East Plaza near Cocoa
  [0.0, -21.4],  // Scenic Castle Pathway
  [-6.8, -31.2], // Castle Courtyard West
  [6.6, -38.4],  // Castle Courtyard North-East
  [-6.6, -38.4], // Castle Courtyard North-West
  [9.6, 4.2],    // East Promenade
  [-9.2, 2.0],   // West Promenade
];

function createLetterPlaqueTexture(letter: string, accentColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 192, 192);

  // Soft outer glow halo
  const glow = ctx.createRadialGradient(96, 96, 20, 96, 96, 90);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
  glow.addColorStop(0.65, 'rgba(125, 211, 252, 0.25)');
  glow.addColorStop(1, 'rgba(5, 8, 20, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(96, 96, 90, 0, Math.PI * 2);
  ctx.fill();

  // Frosted midnight medallion disc
  ctx.fillStyle = '#09142c';
  ctx.beginPath();
  ctx.arc(96, 96, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(96, 96, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(96, 96, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Bold letter glyph
  ctx.fillStyle = '#fef9c3';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 96, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildShuffledLetters(): { id: string; letter: string }[] {
  const items = SANTA_WORD.map((letter, idx) => ({
    id: `santa-letter-${idx}-${letter}`,
    letter,
  }));
  // Fisher-Yates shuffle
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  // Guarantee non-sequential order so S-A-N-T-A never drops in exact sequence
  if (items.map((x) => x.letter).join('') === 'SANTA') {
    const tmp = items[0];
    items[0] = items[3];
    items[3] = tmp;
  }
  return items;
}

function buildShuffledSpots(): [number, number][] {
  const arr = [...LETTER_LANDING_SPOTS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function buildLetterDrops(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  interactiveObjects: THREE.Object3D[],
  maxAnisotropy: number,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): LetterDropsHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const plaqueTextures: THREE.CanvasTexture[] = [];

  const boxGeo = new THREE.BoxGeometry(0.76, 0.64, 0.76);
  const lidGeo = new THREE.BoxGeometry(0.82, 0.14, 0.82);
  const ribAGeo = new THREE.BoxGeometry(0.83, 0.66, 0.15);
  const ribBGeo = new THREE.BoxGeometry(0.15, 0.66, 0.83);
  const bowGeo = new THREE.TorusGeometry(0.13, 0.04, 8, 14);
  const plaqueGeo = new THREE.PlaneGeometry(0.88, 0.88);
  const canopyGeo = new THREE.SphereGeometry(0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45);
  const beaconGeo = new THREE.RingGeometry(0.46, 0.72, 24);
  beaconGeo.rotateX(-Math.PI / 2);

  const cordPts = [
    new THREE.Vector3(-0.3, 0.32, -0.3),
    new THREE.Vector3(-0.74, 1.5, -0.48),
    new THREE.Vector3(0.3, 0.32, -0.3),
    new THREE.Vector3(0.74, 1.5, -0.48),
    new THREE.Vector3(-0.3, 0.32, 0.3),
    new THREE.Vector3(-0.74, 1.5, 0.48),
    new THREE.Vector3(0.3, 0.32, 0.3),
    new THREE.Vector3(0.74, 1.5, 0.48),
  ];
  const cordGeo = new THREE.BufferGeometry().setFromPoints(cordPts);
  geometries.push(boxGeo, lidGeo, ribAGeo, ribBGeo, bowGeo, plaqueGeo, canopyGeo, beaconGeo, cordGeo);

  const sharedCanopyMat = new THREE.MeshStandardMaterial({
    map: textures.awningAlbedo,
    roughness: 0.6,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });
  const sharedCordMat = new THREE.LineBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.82,
  });
  materials.push(sharedCanopyMat, sharedCordMat);

  interface LetterDropSlot {
    id: string;
    letter: string;
    active: boolean;
    landed: boolean;
    collected: boolean;
    timer: number;
    duration: number;
    root: THREE.Group;
    giftPivot: THREE.Group;
    chuteGroup: THREE.Group;
    plaqueGroup: THREE.Group;
    beaconRing: THREE.Mesh;
    canopyMat: THREE.MeshStandardMaterial;
    beaconMat: THREE.MeshBasicMaterial;
    startPos: THREE.Vector3;
    targetPos: THREE.Vector3;
  }

  const slots: LetterDropSlot[] = [];
  const plaqueCssHex = ['#ff5a5f', '#7dd3fc', '#34d399', '#fbbf24', '#c4b5fd'];

  SANTA_WORD.forEach((letter, idx) => {
    const boxColor = LETTER_BOX_COLORS[idx % LETTER_BOX_COLORS.length];
    const ribColor = LETTER_RIBBON_COLORS[idx % LETTER_RIBBON_COLORS.length];

    const boxMat = new THREE.MeshStandardMaterial({
      color: boxColor,
      emissive: boxColor,
      emissiveIntensity: 0.34,
      roughness: 0.3,
      metalness: 0.25,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: ribColor,
      emissive: 0x78350f,
      emissiveIntensity: 0.28,
      roughness: 0.2,
      metalness: 0.85,
    });
    const canopyMat = sharedCanopyMat.clone();
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const plaqueTex = createLetterPlaqueTexture(letter, plaqueCssHex[idx], maxAnisotropy);
    const plaqueMat = new THREE.MeshBasicMaterial({
      map: plaqueTex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    plaqueTextures.push(plaqueTex);
    materials.push(boxMat, ribMat, canopyMat, beaconMat, plaqueMat);

    const root = new THREE.Group();
    root.visible = false;

    const giftPivot = new THREE.Group();
    const boxMesh = new THREE.Mesh(boxGeo, boxMat);
    boxMesh.position.y = 0.32;
    boxMesh.castShadow = true;
    const lidMesh = new THREE.Mesh(lidGeo, boxMat);
    lidMesh.position.y = 0.62;
    const ribA = new THREE.Mesh(ribAGeo, ribMat);
    ribA.position.y = 0.33;
    const ribB = new THREE.Mesh(ribBGeo, ribMat);
    ribB.position.y = 0.33;
    const bowL = new THREE.Mesh(bowGeo, ribMat);
    bowL.position.set(-0.09, 0.72, 0);
    bowL.rotation.set(0.9, 0, 0.7);
    const bowR = new THREE.Mesh(bowGeo, ribMat);
    bowR.position.set(0.09, 0.72, 0);
    bowR.rotation.set(0.9, 0, -0.7);

    giftPivot.add(boxMesh, lidMesh, ribA, ribB, bowL, bowR);

    const chuteGroup = new THREE.Group();
    const canopyMesh = new THREE.Mesh(canopyGeo, canopyMat);
    canopyMesh.position.y = 1.44;
    const cordsMesh = new THREE.LineSegments(cordGeo, sharedCordMat);
    chuteGroup.add(canopyMesh, cordsMesh);

    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.y = 1.38;
    const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueGroup.add(plaqueMesh);

    const beaconRing = new THREE.Mesh(beaconGeo, beaconMat);
    beaconRing.position.y = 0.04;
    beaconRing.visible = false;

    const id = `santa-letter-${idx}-${letter}`;
    [boxMesh, lidMesh, ribA, ribB, plaqueMesh].forEach((m) => {
      m.userData = {
        interactiveType: 'letter-gift',
        letterDropId: id,
        letter,
      };
      interactiveObjects.push(m);
    });

    root.add(giftPivot, chuteGroup, plaqueGroup, beaconRing);
    scene.add(root);

    slots.push({
      id,
      letter,
      active: false,
      landed: false,
      collected: false,
      timer: 0,
      duration: 5.5,
      root,
      giftPivot,
      chuteGroup,
      plaqueGroup,
      beaconRing,
      canopyMat,
      beaconMat,
      startPos: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
    });
  });

  let pendingQueue: { id: string; letter: string }[] = [];
  let shuffledSpots: [number, number][] = [];
  let spotCursor = 0;
  let nextDropCountdown = 0.8;

  function initSchedule() {
    pendingQueue = buildShuffledLetters();
    shuffledSpots = buildShuffledSpots();
    spotCursor = 0;
    nextDropCountdown = 0.9;
    for (const s of slots) {
      s.active = false;
      s.landed = false;
      s.collected = false;
      s.timer = 0;
      s.root.visible = false;
    }
  }
  initSchedule();

  function launchDrop(item: { id: string; letter: string }, originPos?: THREE.Vector3): boolean {
    const slot = slots.find((s) => s.id === item.id);
    if (!slot || slot.active || slot.collected) return false;

    const [tx, tz] = shuffledSpots[spotCursor % shuffledSpots.length];
    spotCursor += 1;

    slot.targetPos.set(tx, 0.12, tz);
    if (originPos) {
      slot.startPos.set(originPos.x, Math.max(14.5, originPos.y), originPos.z);
    } else {
      slot.startPos.set(tx + (Math.random() - 0.5) * 8, 17.5 + Math.random() * 4, tz - 4);
    }

    slot.active = true;
    slot.landed = false;
    slot.timer = 0;
    slot.duration = 4.6 + Math.random() * 1.6;
    slot.root.position.copy(slot.startPos);
    slot.root.visible = true;
    slot.chuteGroup.visible = true;
    slot.chuteGroup.scale.setScalar(1);
    slot.canopyMat.opacity = 0.94;
    slot.beaconRing.visible = false;
    return true;
  }

  function triggerNextFromSanta(santaWorldPos: THREE.Vector3): string | null {
    const nextItem = pendingQueue.shift();
    if (!nextItem) return null;
    if (launchDrop(nextItem, santaWorldPos)) {
      return nextItem.letter;
    }
    return null;
  }

  function collectById(id: string): LetterCollectResult | null {
    const slot = slots.find((s) => s.id === id);
    if (!slot || !slot.active || slot.collected) return null;

    slot.collected = true;
    slot.active = false;
    slot.root.visible = false;
    const pos = slot.root.position.clone();
    pos.y += 0.6;
    spawnSparkleBurst(pos, 0x7dd3fc);
    return { id: slot.id, letter: slot.letter, pos };
  }

  function checkProximity(playerPos: THREE.Vector3): LetterCollectResult | null {
    for (const slot of slots) {
      if (!slot.active || slot.collected || slot.root.position.y > 2.2) continue;
      const dist = Math.hypot(
        playerPos.x - slot.root.position.x,
        playerPos.z - slot.root.position.z,
      );
      if (dist < 2.25) {
        return collectById(slot.id);
      }
    }
    return null;
  }

  function getNearestHint(
    playerPos: THREE.Vector3,
  ): { letter: string; x: number; z: number; dist: number } | null {
    let best: { letter: string; x: number; z: number; dist: number } | null = null;
    for (const slot of slots) {
      if (!slot.active || slot.collected) continue;
      const d = Math.hypot(slot.root.position.x - playerPos.x, slot.root.position.z - playerPos.z);
      if (!best || d < best.dist) {
        best = {
          letter: slot.letter,
          x: slot.root.position.x,
          z: slot.root.position.z,
          dist: d,
        };
      }
    }
    return best;
  }

  function fillRadarMarkers(out: RadarLetterMarker[]) {
    let count = 0;
    for (const slot of slots) {
      if (!slot.active || slot.collected) continue;
      if (!out[count]) {
        out[count] = {
          id: slot.id,
          letter: slot.letter,
          x: slot.root.position.x,
          z: slot.root.position.z,
          landed: slot.landed,
        };
      } else {
        out[count].id = slot.id;
        out[count].letter = slot.letter;
        out[count].x = slot.root.position.x;
        out[count].z = slot.root.position.z;
        out[count].landed = slot.landed;
      }
      count += 1;
    }
    out.length = count;
  }

  function hasPendingDrops(): boolean {
    return pendingQueue.length > 0;
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean, exploring: boolean) {
    const dt = Math.min(delta, 0.05);

    // Random/staggered schedule dropping single-letter gifts until all 5 SANTA letters are released
    if (exploring && pendingQueue.length > 0) {
      let activeUncollected = 0;
      for (const s of slots) {
        if (s.active && !s.collected) activeUncollected += 1;
      }
      if (activeUncollected < 3) {
        nextDropCountdown -= dt;
        if (nextDropCountdown <= 0) {
          const next = pendingQueue.shift();
          if (next) launchDrop(next);
          nextDropCountdown = activeUncollected === 0 ? 2.4 : 4.2 + Math.random() * 3.8;
        }
      }
    }

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      if (!slot.active || slot.collected) continue;

      if (!slot.landed) {
        slot.timer += dt;
        const t = Math.min(1, slot.timer / slot.duration);
        const ease = 1 - Math.pow(1 - t, 2.0);
        slot.root.position.lerpVectors(slot.startPos, slot.targetPos, ease);

        if (!reducedMotion) {
          slot.root.position.x += Math.sin(elapsed * 2.1 + i) * (1 - t) * 0.42;
          slot.giftPivot.rotation.z = Math.sin(elapsed * 2.1 + i) * (1 - t) * 0.14;
          slot.giftPivot.rotation.y += dt * 0.85;
          slot.plaqueGroup.rotation.y += dt * 1.4;
        }

        if (t >= 1) {
          slot.landed = true;
          slot.root.position.copy(slot.targetPos);
          slot.giftPivot.rotation.z = 0;
          slot.beaconRing.visible = true;
        }
      } else {
        if (slot.chuteGroup.visible) {
          slot.canopyMat.opacity = Math.max(0, slot.canopyMat.opacity - dt * 1.5);
          slot.chuteGroup.scale.y = Math.max(0.15, slot.chuteGroup.scale.y - dt * 1.3);
          if (slot.canopyMat.opacity <= 0.01) {
            slot.chuteGroup.visible = false;
          }
        }
        if (!reducedMotion) {
          slot.giftPivot.position.y = Math.sin(elapsed * 2.5 + i) * 0.075;
          slot.giftPivot.rotation.y += dt * 0.72;
          slot.plaqueGroup.position.y = 1.38 + Math.sin(elapsed * 2.7 + i) * 0.11;
          slot.plaqueGroup.rotation.y += dt * 1.35;
          slot.beaconRing.scale.setScalar(1 + Math.sin(elapsed * 3.1 + i) * 0.11);
        }
      }
    }
  }

  function reset() {
    initSchedule();
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    plaqueTextures.forEach((t) => t.dispose());
  }

  return {
    update,
    collectById,
    checkProximity,
    triggerNextFromSanta,
    getNearestHint,
    fillRadarMarkers,
    hasPendingDrops,
    reset,
    dispose,
  };
}
