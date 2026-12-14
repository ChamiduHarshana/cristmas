import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import { buildLivelyAttractions } from './buildLivelyAttractions';
import { buildMagicMoments } from './buildMagicMoments';
import { buildWinterCastle } from './buildWinterCastle';
import { buildLetterDrops, type LetterCollectResult } from './buildLetterDrops';
import { buildSecretGiftRoom } from './buildSecretGiftRoom';
import type {
  ColliderCircle,
  ParkAmbiencePreset,
  ParkGreeting,
  RadarGiftMarker,
  RadarLetterMarker,
  SantaFlightPhase,
  SkyAmbience,
} from './types';

export interface ParkWorldHandle {
  colliders: ColliderCircle[];
  interactiveObjects: THREE.Object3D[];
  parkMaxRadius: number;
  groundHeightAt: (x: number, z: number) => number;
  clampPlayerPosition: (pos: THREE.Vector3) => void;
  collectGift: (giftId: string) => THREE.Vector3 | null;
  resetGiftHunt: () => void;
  triggerBellSparkle: (bellObject: THREE.Object3D, hitPos: THREE.Vector3) => void;
  setSkyAmbience: (mode: SkyAmbience) => void;
  setAmbiencePreset: (preset: ParkAmbiencePreset) => void;
  startTreeCelebration: () => void;
  setGreeting: (greeting: ParkGreeting | null) => void;
  releaseWishLantern: (origin: THREE.Vector3, forward: THREE.Vector3) => THREE.Vector3;
  triggerSantaDrop: (santaWorldPos: THREE.Vector3, playerPos: THREE.Vector3) => boolean;
  collectSantaDrop: () => { pos: THREE.Vector3; message: string } | null;
  checkSantaDropProximity: (playerPos: THREE.Vector3) => { pos: THREE.Vector3; message: string } | null;
  hasActiveSantaDrop: () => boolean;
  // SANTA Letter Drop & Castle Secret Gift Room methods
  collectLetterDrop: (id: string) => LetterCollectResult | null;
  checkLetterDropProximity: (playerPos: THREE.Vector3) => LetterCollectResult | null;
  triggerNextLetterFromSanta: (santaWorldPos: THREE.Vector3) => string | null;
  getNearestLetterHint: (playerPos: THREE.Vector3) => { letter: string; x: number; z: number; dist: number } | null;
  hasPendingLetterDrops: () => boolean;
  setLetterCollectedSlots: (slots: boolean[]) => void;
  openSecretDoor: () => boolean;
  openGiantGift: () => boolean;
  isDoorUnlocked: () => boolean;
  isDoorOpen: () => boolean;
  isGiantGiftOpened: () => boolean;
  isPlayerInsideRoom: (pos: THREE.Vector3) => boolean;
  isPlayerNearDoor: (pos: THREE.Vector3) => boolean;
  isPlayerNearGiantGift: (pos: THREE.Vector3) => boolean;
  getDoorWorldPos: () => { x: number; z: number };
  getRoomEntryTarget: () => { x: number; z: number; lookX: number; lookZ: number };
  getCourtyardExitTarget: () => { x: number; z: number; lookX: number; lookZ: number };
  resetCastlePuzzle: () => void;
  fillRadarData: (
    giftsOut: RadarGiftMarker[],
    lettersOut: RadarLetterMarker[],
    dropOut: { active: boolean; x: number; z: number },
  ) => void;
  triggerSparkleAt: (pos: THREE.Vector3, colorHex?: number) => void;
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    santaPhase?: SantaFlightPhase,
    exploring?: boolean,
  ) => void;
  dispose: () => void;
}

const GIFT_COLORS = [0xff5a5f, 0x0f766e, 0x1d4ed8, 0xfbbf24, 0x7c3aed, 0x059669];
const RIBBON_COLORS = [0xfde68a, 0xffffff, 0xff5a5f, 0x7dd3fc];
const FAIRY_COLORS = [0xfbbf24, 0xff5a5f, 0x7dd3fc, 0x34d399, 0xe0f2fe];

function createStarShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function buildWrappedGift(
  w: number,
  h: number,
  d: number,
  boxColor: number,
  ribbonColor: number,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  emissiveHex = 0x000000,
  emissiveIntensity = 0,
  metalness = 0.08,
  roughness = 0.58,
): THREE.Group {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness,
    metalness,
    emissive: emissiveHex,
    emissiveIntensity,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.24,
    metalness: 0.55,
  });
  materials.push(boxMat, ribMat);

  const boxGeo = new THREE.BoxGeometry(w, h, d);
  const lidGeo = new THREE.BoxGeometry(w * 1.05, h * 0.2, d * 1.05);
  const ribAGeo = new THREE.BoxGeometry(w * 1.07, h * 1.03, d * 0.16);
  const ribBGeo = new THREE.BoxGeometry(w * 0.16, h * 1.03, d * 1.07);
  const bowGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.16, Math.min(w, d) * 0.045, 8, 16);
  geometries.push(boxGeo, lidGeo, ribAGeo, ribBGeo, bowGeo);

  const body = new THREE.Mesh(boxGeo, boxMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  const lid = new THREE.Mesh(lidGeo, boxMat);
  lid.position.y = h * 0.94;
  lid.castShadow = true;

  const ribA = new THREE.Mesh(ribAGeo, ribMat);
  ribA.position.y = h * 0.52;
  const ribB = new THREE.Mesh(ribBGeo, ribMat);
  ribB.position.y = h * 0.52;

  const bowLeft = new THREE.Mesh(bowGeo, ribMat);
  bowLeft.position.set(-Math.min(w, d) * 0.12, h * 1.08, 0);
  bowLeft.rotation.set(Math.PI * 0.35, 0, Math.PI * 0.25);

  const bowRight = new THREE.Mesh(bowGeo, ribMat);
  bowRight.position.set(Math.min(w, d) * 0.12, h * 1.08, 0);
  bowRight.rotation.set(Math.PI * 0.35, 0, -Math.PI * 0.25);

  group.add(body, lid, ribA, ribB, bowLeft, bowRight);
  return group;
}

function buildHolidayLampPost(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  isSoftwareGl: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.38,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.65,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.92,
  });
  const wreathMat = new THREE.MeshStandardMaterial({
    color: 0x115e46,
    roughness: 0.82,
    metalness: 0.04,
  });
  const berryMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.35,
    metalness: 0.12,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(ironMat, brassMat, glassMat, wreathMat, berryMat, bulbMat);

  const baseGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.55, 10);
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.1, 3.2, 10);
  const collarGeo = new THREE.TorusGeometry(0.12, 0.03, 8, 16);
  const armGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8);
  const lanternCapGeo = new THREE.ConeGeometry(0.28, 0.26, 6);
  const lanternGlassGeo = new THREE.CylinderGeometry(0.22, 0.15, 0.44, 6);
  const bulbGeo = new THREE.SphereGeometry(0.09, 10, 10);
  const wreathGeo = new THREE.TorusGeometry(0.22, 0.055, 8, 16);
  const bowGeo = new THREE.BoxGeometry(0.14, 0.08, 0.06);
  geometries.push(
    baseGeo,
    poleGeo,
    collarGeo,
    armGeo,
    lanternCapGeo,
    lanternGlassGeo,
    bulbGeo,
    wreathGeo,
    bowGeo,
  );

  const base = new THREE.Mesh(baseGeo, ironMat);
  base.position.y = 0.275;
  base.castShadow = true;

  const pole = new THREE.Mesh(poleGeo, ironMat);
  pole.position.y = 2.05;
  pole.castShadow = true;

  const collar = new THREE.Mesh(collarGeo, brassMat);
  collar.position.y = 3.55;
  collar.rotation.x = Math.PI / 2;

  const arm = new THREE.Mesh(armGeo, ironMat);
  arm.position.y = 3.65;
  arm.rotation.z = Math.PI / 2;

  const cap = new THREE.Mesh(lanternCapGeo, ironMat);
  cap.position.y = 4.18;

  const glass = new THREE.Mesh(lanternGlassGeo, glassMat);
  glass.position.y = 3.84;

  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.y = 3.84;

  const wreath = new THREE.Mesh(wreathGeo, wreathMat);
  wreath.position.set(0, 2.75, 0.11);

  const bow = new THREE.Mesh(bowGeo, berryMat);
  bow.position.set(0, 2.53, 0.16);

  group.add(base, pole, collar, arm, cap, glass, bulb, wreath, bow);
  return group;
}

function buildSnowman(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xe8f3ff,
    roughness: 0.78,
    metalness: 0.02,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.65,
    metalness: 0.05,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.2,
  });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x452b1a, roughness: 0.88 });
  materials.push(snowMat, scarfMat, hatMat, carrotMat, woodMat);

  const lowerGeo = new THREE.SphereGeometry(0.62, 18, 16);
  const midGeo = new THREE.SphereGeometry(0.45, 16, 14);
  const headGeo = new THREE.SphereGeometry(0.31, 16, 14);
  const scarfGeo = new THREE.TorusGeometry(0.32, 0.07, 8, 18);
  const tailGeo = new THREE.BoxGeometry(0.14, 0.48, 0.06);
  const brimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 16);
  const crownGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.34, 16);
  const hatBandGeo = new THREE.CylinderGeometry(0.245, 0.245, 0.07, 16);
  const noseGeo = new THREE.ConeGeometry(0.045, 0.22, 8);
  const coalGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const armGeo = new THREE.CylinderGeometry(0.024, 0.03, 0.75, 6);
  geometries.push(
    lowerGeo,
    midGeo,
    headGeo,
    scarfGeo,
    tailGeo,
    brimGeo,
    crownGeo,
    hatBandGeo,
    noseGeo,
    coalGeo,
    armGeo,
  );

  const lower = new THREE.Mesh(lowerGeo, snowMat);
  lower.position.y = 0.56;
  lower.castShadow = true;
  lower.receiveShadow = true;

  const mid = new THREE.Mesh(midGeo, snowMat);
  mid.position.y = 1.38;
  mid.castShadow = true;

  const head = new THREE.Mesh(headGeo, snowMat);
  head.position.y = 2.02;
  head.castShadow = true;

  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.position.y = 1.74;
  scarf.rotation.x = Math.PI / 2;

  const scarfTail = new THREE.Mesh(tailGeo, scarfMat);
  scarfTail.position.set(0.22, 1.5, 0.28);
  scarfTail.rotation.set(0.25, 0, -0.2);

  const brim = new THREE.Mesh(brimGeo, hatMat);
  brim.position.y = 2.28;
  const crown = new THREE.Mesh(crownGeo, hatMat);
  crown.position.y = 2.46;
  const band = new THREE.Mesh(hatBandGeo, scarfMat);
  band.position.y = 2.34;

  const nose = new THREE.Mesh(noseGeo, carrotMat);
  nose.position.set(0, 2.02, 0.36);
  nose.rotation.x = Math.PI / 2;

  const eyeL = new THREE.Mesh(coalGeo, hatMat);
  eyeL.position.set(-0.1, 2.1, 0.27);
  const eyeR = new THREE.Mesh(coalGeo, hatMat);
  eyeR.position.set(0.1, 2.1, 0.27);
  const btn1 = new THREE.Mesh(coalGeo, hatMat);
  btn1.position.set(0, 1.48, 0.44);
  const btn2 = new THREE.Mesh(coalGeo, hatMat);
  btn2.position.set(0, 1.28, 0.43);

  const armL = new THREE.Mesh(armGeo, woodMat);
  armL.position.set(-0.62, 1.52, 0);
  armL.rotation.z = Math.PI * 0.32;
  const armR = new THREE.Mesh(armGeo, woodMat);
  armR.position.set(0.62, 1.52, 0);
  armR.rotation.z = -Math.PI * 0.32;

  group.add(
    lower,
    mid,
    head,
    scarf,
    scarfTail,
    brim,
    crown,
    band,
    nose,
    eyeL,
    eyeR,
    btn1,
    btn2,
    armL,
    armR,
  );
  return group;
}

function buildParkBench(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e26,
    roughness: 0.72,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.38,
    metalness: 0.8,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  materials.push(woodMat, ironMat, snowMat);

  const legGeo = new THREE.BoxGeometry(0.1, 0.55, 0.62);
  const seatGeo = new THREE.BoxGeometry(2.1, 0.08, 0.56);
  const backGeo = new THREE.BoxGeometry(2.1, 0.44, 0.08);
  const snowCapGeo = new THREE.BoxGeometry(2.06, 0.04, 0.14);
  geometries.push(legGeo, seatGeo, backGeo, snowCapGeo);

  const legL = new THREE.Mesh(legGeo, ironMat);
  legL.position.set(-0.85, 0.275, 0);
  legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, ironMat);
  legR.position.set(0.85, 0.275, 0);
  legR.castShadow = true;

  const seat = new THREE.Mesh(seatGeo, woodMat);
  seat.position.set(0, 0.52, 0.04);
  seat.castShadow = true;

  const back = new THREE.Mesh(backGeo, woodMat);
  back.position.set(0, 0.88, -0.22);
  back.rotation.x = -0.14;
  back.castShadow = true;

  const snow = new THREE.Mesh(snowCapGeo, snowMat);
  snow.position.set(0, 1.11, -0.24);

  group.add(legL, legR, seat, back, snow);
  return group;
}

function buildGlowingCandyCanePost(
  candyMat: THREE.MeshStandardMaterial,
  glowCapMat: THREE.MeshStandardMaterial,
  glowBaseMat: THREE.MeshBasicMaterial,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 1.25, 0),
    new THREE.Vector3(0.06, 1.56, 0),
    new THREE.Vector3(0.24, 1.66, 0),
    new THREE.Vector3(0.4, 1.54, 0),
    new THREE.Vector3(0.42, 1.32, 0),
  ]);
  const caneGeo = new THREE.TubeGeometry(curve, 24, 0.085, 10, false);
  const capBulbGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const collarRingGeo = new THREE.RingGeometry(0.12, 0.34, 18);
  collarRingGeo.rotateX(-Math.PI / 2);
  geometries.push(caneGeo, capBulbGeo, collarRingGeo);

  const cane = new THREE.Mesh(caneGeo, candyMat);
  cane.castShadow = true;

  const tipGlow = new THREE.Mesh(capBulbGeo, glowCapMat);
  tipGlow.position.set(0.42, 1.28, 0);

  const baseHalo = new THREE.Mesh(collarRingGeo, glowBaseMat);
  baseHalo.position.y = 0.035;

  group.add(cane, tipGlow, baseHalo);
  return group;
}

function buildHolidayArch(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x3f2419,
    roughness: 0.72,
    metalness: 0.08,
  });
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.82,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.25,
    metalness: 0.85,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.45,
    metalness: 0.15,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(timberMat, garlandMat, goldMat, redMat, bulbMat);

  const pillarGeo = new THREE.CylinderGeometry(0.18, 0.24, 4.1, 10);
  const plinthGeo = new THREE.BoxGeometry(0.7, 0.42, 0.7);
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.6, 3.85, 0),
    new THREE.Vector3(-1.4, 4.85, 0),
    new THREE.Vector3(0, 5.2, 0),
    new THREE.Vector3(1.4, 4.85, 0),
    new THREE.Vector3(2.6, 3.85, 0),
  ]);
  const beamGeo = new THREE.TubeGeometry(archCurve, 28, 0.14, 10, false);
  const garlandGeo = new THREE.TubeGeometry(archCurve, 28, 0.22, 8, false);
  const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.45, 0.2), {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
  starGeo.center();
  const bulbGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const ribbonGeo = new THREE.BoxGeometry(0.32, 0.24, 0.28);
  geometries.push(pillarGeo, plinthGeo, beamGeo, garlandGeo, starGeo, bulbGeo, ribbonGeo);

  for (const sx of [-2.6, 2.6]) {
    const plinth = new THREE.Mesh(plinthGeo, timberMat);
    plinth.position.set(sx, 0.21, 0);
    const pillar = new THREE.Mesh(pillarGeo, timberMat);
    pillar.position.set(sx, 2.05, 0);
    pillar.castShadow = true;
    const bow = new THREE.Mesh(ribbonGeo, redMat);
    bow.position.set(sx, 3.65, 0.16);
    group.add(plinth, pillar, bow);
  }

  const beam = new THREE.Mesh(beamGeo, timberMat);
  const garland = new THREE.Mesh(garlandGeo, garlandMat);
  garland.position.y = -0.08;

  const star = new THREE.Mesh(starGeo, goldMat);
  star.position.set(0, 5.58, 0);

  group.add(beam, garland, star);

  for (let i = 0; i <= 8; i++) {
    const pt = archCurve.getPoint(i / 8);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(pt.x, pt.y - 0.26, 0.12);
    group.add(bulb);
  }

  return group;
}

function buildNorthPolePostbox(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.34,
    metalness: 0.48,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: textures.northPolePlaque,
    roughness: 0.35,
    metalness: 0.3,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(crimsonMat, goldMat, snowMat, plaqueMat, bulbMat);

  const plinthGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.35, 14);
  const bodyGeo = new THREE.CylinderGeometry(0.32, 0.34, 1.35, 16);
  const domeGeo = new THREE.SphereGeometry(0.33, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const collarGeo = new THREE.TorusGeometry(0.34, 0.04, 8, 20);
  const slotGeo = new THREE.BoxGeometry(0.34, 0.09, 0.12);
  const plaqueGeo = new THREE.PlaneGeometry(0.46, 0.18);
  const snowCapGeo = new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.36);
  const finialGeo = new THREE.SphereGeometry(0.08, 10, 10);
  geometries.push(
    plinthGeo,
    bodyGeo,
    domeGeo,
    collarGeo,
    slotGeo,
    plaqueGeo,
    snowCapGeo,
    finialGeo,
  );

  const plinth = new THREE.Mesh(plinthGeo, goldMat);
  plinth.position.y = 0.175;
  plinth.castShadow = true;

  const body = new THREE.Mesh(bodyGeo, crimsonMat);
  body.position.y = 1.02;
  body.castShadow = true;

  const dome = new THREE.Mesh(domeGeo, crimsonMat);
  dome.position.y = 1.69;

  const collar = new THREE.Mesh(collarGeo, goldMat);
  collar.position.y = 1.68;
  collar.rotation.x = Math.PI / 2;

  const slot = new THREE.Mesh(slotGeo, goldMat);
  slot.position.set(0, 1.4, 0.31);

  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.set(0, 1.05, 0.345);

  const snow = new THREE.Mesh(snowCapGeo, snowMat);
  snow.position.y = 1.71;

  const finial = new THREE.Mesh(finialGeo, bulbMat);
  finial.position.y = 2.1;

  group.add(plinth, body, dome, collar, slot, plaque, snow, finial);
  return group;
}

function buildHolidayCocoaStall(
  textures: ProceduralTextures,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3621,
    roughness: 0.78,
    metalness: 0.05,
  });
  const counterMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a2b,
    roughness: 0.65,
    metalness: 0.05,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    map: textures.awningAlbedo,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: textures.cocoaSignAlbedo,
    roughness: 0.38,
  });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f513d, roughness: 0.85 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.86 });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
  });
  const cookieMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const frostingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(
    woodMat,
    counterMat,
    awningMat,
    signMat,
    pineMat,
    snowMat,
    mugMat,
    brassMat,
    cookieMat,
    frostingMat,
    bulbMat,
  );

  const baseGeo = new THREE.BoxGeometry(3.2, 1.05, 1.55);
  const topGeo = new THREE.BoxGeometry(3.45, 0.1, 1.78);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8);
  const awningGeo = new THREE.BoxGeometry(3.55, 0.1, 2.05);
  const snowRoofGeo = new THREE.BoxGeometry(3.5, 0.08, 2.0);
  const signBoardGeo = new THREE.BoxGeometry(2.55, 0.74, 0.09);
  const garlandGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.3, 8);
  garlandGeo.rotateZ(Math.PI / 2);
  const urnGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.42, 12);
  const trayGeo = new THREE.BoxGeometry(0.75, 0.04, 0.48);
  const cookieGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10);
  const mugGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.16, 10);
  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  geometries.push(
    baseGeo,
    topGeo,
    postGeo,
    awningGeo,
    snowRoofGeo,
    signBoardGeo,
    garlandGeo,
    urnGeo,
    trayGeo,
    cookieGeo,
    mugGeo,
    bulbGeo,
  );

  const base = new THREE.Mesh(baseGeo, woodMat);
  base.position.y = 0.525;
  base.castShadow = true;
  base.receiveShadow = true;

  const counter = new THREE.Mesh(topGeo, counterMat);
  counter.position.y = 1.08;
  counter.castShadow = true;

  for (const [px, pz] of [
    [-1.48, -0.66],
    [1.48, -0.66],
    [-1.48, 0.66],
    [1.48, 0.66],
  ]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, 1.38, pz);
    post.castShadow = true;
    group.add(post);
  }

  const awning = new THREE.Mesh(awningGeo, awningMat);
  awning.position.set(0, 2.74, 0.08);
  awning.rotation.x = 0.18;
  awning.castShadow = true;

  const roofSnow = new THREE.Mesh(snowRoofGeo, snowMat);
  roofSnow.position.set(0, 2.81, 0.08);
  roofSnow.rotation.x = 0.18;

  const signBoard = new THREE.Mesh(signBoardGeo, signMat);
  signBoard.position.set(0, 3.22, 0.32);

  const garland = new THREE.Mesh(garlandGeo, pineMat);
  garland.position.set(0, 2.52, 0.92);

  for (let i = -3; i <= 3; i++) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(i * 0.46, 2.45, 1.0);
    group.add(bulb);
  }

  // Brass Cocoa Urn, Sugar Cookie Tray & Steaming Mugs
  const urn = new THREE.Mesh(urnGeo, brassMat);
  urn.position.set(-1.05, 1.34, -0.1);
  group.add(urn);

  const tray = new THREE.Mesh(trayGeo, frostingMat);
  tray.position.set(0.75, 1.15, 0.15);
  group.add(tray);
  for (let c = 0; c < 4; c++) {
    const cookie = new THREE.Mesh(cookieGeo, c % 2 === 0 ? cookieMat : frostingMat);
    cookie.position.set(0.55 + (c % 2) * 0.35, 1.18, 0.05 + Math.floor(c / 2) * 0.2);
    group.add(cookie);
  }

  for (const mx of [-0.48, -0.22, 0.05]) {
    const mug = new THREE.Mesh(mugGeo, mugMat);
    mug.position.set(mx, 1.21, 0.35);
    group.add(mug);
  }

  const boothLight = new THREE.PointLight(0xfbbf24, 18, 12, 1.7);
  boothLight.position.set(0, 2.2, 1.0);
  group.add(base, counter, awning, roofSnow, signBoard, garland, boothLight);

  return group;
}

function buildCocoaHangoutTable(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x162138, roughness: 0.4, metalness: 0.78 });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(woodMat, ironMat, mugMat, lanternMat);

  const topGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.07, 14);
  const legGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.78, 8);
  const baseGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.06, 12);
  const stoolTopGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10);
  const stoolLegGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.46, 6);
  const lanternGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.16, 6);
  const mugGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.12, 8);
  geometries.push(topGeo, legGeo, baseGeo, stoolTopGeo, stoolLegGeo, lanternGeo, mugGeo);

  const top = new THREE.Mesh(topGeo, woodMat);
  top.position.y = 0.78;
  top.castShadow = true;
  const leg = new THREE.Mesh(legGeo, ironMat);
  leg.position.y = 0.39;
  const base = new THREE.Mesh(baseGeo, ironMat);
  base.position.y = 0.03;
  const lantern = new THREE.Mesh(lanternGeo, lanternMat);
  lantern.position.set(0, 0.89, 0);
  const mugA = new THREE.Mesh(mugGeo, mugMat);
  mugA.position.set(0.24, 0.87, 0.16);
  const mugB = new THREE.Mesh(mugGeo, mugMat);
  mugB.position.set(-0.22, 0.87, -0.18);
  group.add(top, leg, base, lantern, mugA, mugB);

  for (const [sx, sz] of [
    [-0.86, 0],
    [0.86, 0],
  ]) {
    const sTop = new THREE.Mesh(stoolTopGeo, woodMat);
    sTop.position.set(sx, 0.46, sz);
    const sLeg = new THREE.Mesh(stoolLegGeo, ironMat);
    sLeg.position.set(sx, 0.23, sz);
    group.add(sTop, sLeg);
  }

  return group;
}

function buildWoodenBridge(
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): THREE.Group {
  const group = new THREE.Group();

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e26,
    roughness: 0.76,
    metalness: 0.04,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x4c2b18,
    roughness: 0.72,
    metalness: 0.05,
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.86 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(timberMat, railMat, snowMat, bulbMat);

  const plankGeo = new THREE.BoxGeometry(0.46, 0.09, 1.9);
  const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.92, 8);
  const lanternGeo = new THREE.SphereGeometry(0.08, 8, 8);
  geometries.push(plankGeo, postGeo, lanternGeo);

  // Arched planks spanning X in [-2.6, 2.6]
  const plankCount = 11;
  for (let i = 0; i < plankCount; i++) {
    const u = (i / (plankCount - 1)) * 2 - 1; // -1 .. 1
    const x = u * 2.55;
    const archY = 0.42 * (1 - u * u);
    const slopeAngle = Math.atan(-2 * 0.42 * u / 2.55);

    const plank = new THREE.Mesh(plankGeo, timberMat);
    plank.position.set(x, archY + 0.045, 0);
    plank.rotation.z = slopeAngle;
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Guard posts & curved wooden handrails on both Z sides
  for (const sz of [-0.88, 0.88]) {
    const railPts: THREE.Vector3[] = [];
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const px = u * 2.45;
      const py = 0.42 * (1 - u * u);
      const post = new THREE.Mesh(postGeo, railMat);
      post.position.set(px, py + 0.46, sz);
      post.castShadow = true;
      group.add(post);

      if (Math.abs(u) === 1) {
        const bulb = new THREE.Mesh(lanternGeo, bulbMat);
        bulb.position.set(px, py + 0.98, sz);
        group.add(bulb);
      }
      railPts.push(new THREE.Vector3(px, py + 0.88, sz));
    }

    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = new THREE.TubeGeometry(railCurve, 20, 0.055, 8, false);
    const railSnowGeo = new THREE.TubeGeometry(railCurve, 16, 0.04, 6, false);
    geometries.push(railGeo, railSnowGeo);

    const rail = new THREE.Mesh(railGeo, railMat);
    const railSnow = new THREE.Mesh(railSnowGeo, snowMat);
    railSnow.position.y = 0.045;
    group.add(rail, railSnow);
  }

  return group;
}

export function buildChristmasParkWorld(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): ParkWorldHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const colliders: ColliderCircle[] = [];
  const interactiveObjects: THREE.Object3D[] = [];
  const parkMaxRadius = 26.5;

  // =========================================================================
  // 1. Night Sky Stars, Winter Moon & Toggleable Aurora Borealis Canopy
  // =========================================================================
  const starCount = 780;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * (Math.PI * 0.44);
    const r = 82 + Math.random() * 14;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = i % 5 === 0 ? 0xfef08a : i % 3 === 0 ? 0xbae6fd : 0xf8fafc;
    tmpColor.setHex(tint);
    starCol[i * 3] = tmpColor.r;
    starCol[i * 3 + 1] = tmpColor.g;
    starCol[i * 3 + 2] = tmpColor.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    fog: false,
  });
  geometries.push(starGeo);
  materials.push(starMat);
  scene.add(new THREE.Points(starGeo, starMat));

  const moonGeo = new THREE.SphereGeometry(3.8, 24, 24);
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, fog: false });
  const moonHaloGeo = new THREE.SphereGeometry(6.8, 20, 20);
  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    fog: false,
  });
  geometries.push(moonGeo, moonHaloGeo);
  materials.push(moonMat, moonHaloMat);
  const moonGroup = new THREE.Group();
  moonGroup.position.set(36, 44, -52);
  moonGroup.add(new THREE.Mesh(moonGeo, moonMat), new THREE.Mesh(moonHaloGeo, moonHaloMat));
  scene.add(moonGroup);

  // Aurora Borealis Shimmering Curtain Shader (Starry Night vs Aurora Sky)
  const auroraUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 0 },
  };
  let targetAuroraOpacity = 0;

  const auroraMat = new THREE.ShaderMaterial({
    uniforms: auroraUniforms,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(uv.x * 9.0 + uTime * 0.6) * 2.4;
        pos.x += cos(uv.x * 6.0 - uTime * 0.45) * 1.6;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpacity;
      void main() {
        float curtain = 0.5 + 0.5 * sin(vUv.x * 18.0 + uTime * 0.8 + sin(vUv.x * 7.0 - uTime * 0.35) * 2.0);
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        vec3 emerald = vec3(0.204, 0.827, 0.600);
        vec3 iceCyan = vec3(0.490, 0.827, 0.988);
        vec3 col = mix(emerald, iceCyan, smoothstep(0.25, 0.85, vUv.y));
        float alpha = verticalFade * edgeFade * (0.28 + 0.72 * curtain) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const auroraGeoA = new THREE.PlaneGeometry(78, 22, 48, 8);
  const auroraGeoB = new THREE.PlaneGeometry(68, 18, 40, 8);
  geometries.push(auroraGeoA, auroraGeoB);
  materials.push(auroraMat);

  const auroraA = new THREE.Mesh(auroraGeoA, auroraMat);
  auroraA.position.set(-6, 36, -42);
  auroraA.rotation.set(0.32, 0.18, 0.04);

  const auroraB = new THREE.Mesh(auroraGeoB, auroraMat);
  auroraB.position.set(16, 39, -36);
  auroraB.rotation.set(0.38, -0.35, -0.05);

  scene.add(auroraA, auroraB);

  // =========================================================================
  // 2. Snowy Terrain & Stone Walkways
  // =========================================================================
  const groundGeo = new THREE.CircleGeometry(105, 64);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.snowAlbedo,
    color: 0xcbe0f7,
    roughness: 0.88,
    metalness: 0.02,
  });
  geometries.push(groundGeo);
  materials.push(groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const walkwayMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleAlbedo,
    color: 0x8ea7c7,
    roughness: 0.78,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(walkwayMat);

  const ringPathGeo = new THREE.RingGeometry(10.0, 13.2, 56);
  ringPathGeo.rotateX(-Math.PI / 2);
  const ringPath = new THREE.Mesh(ringPathGeo, walkwayMat);
  ringPath.position.y = 0.025;
  ringPath.receiveShadow = true;
  scene.add(ringPath);

  const plazaApronGeo = new THREE.RingGeometry(3.4, 5.4, 40);
  plazaApronGeo.rotateX(-Math.PI / 2);
  const plazaApron = new THREE.Mesh(plazaApronGeo, walkwayMat);
  plazaApron.position.y = 0.026;
  plazaApron.receiveShadow = true;
  scene.add(plazaApron);

  const nsPathGeo = new THREE.PlaneGeometry(3.0, 48);
  nsPathGeo.rotateX(-Math.PI / 2);
  const nsPath = new THREE.Mesh(nsPathGeo, walkwayMat);
  nsPath.position.y = 0.028;
  nsPath.receiveShadow = true;
  scene.add(nsPath);

  const ewPathGeo = new THREE.PlaneGeometry(48, 3.0);
  ewPathGeo.rotateX(-Math.PI / 2);
  const ewPath = new THREE.Mesh(ewPathGeo, walkwayMat);
  ewPath.position.y = 0.028;
  ewPath.receiveShadow = true;
  scene.add(ewPath);
  geometries.push(ringPathGeo, plazaApronGeo, nsPathGeo, ewPathGeo);

  // =========================================================================
  // 3. Giant 14.5m Centerpiece Christmas Tree + Interactive Ornaments & Bells
  // =========================================================================
  const treeGroup = new THREE.Group();
  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.78,
    metalness: 0.12,
  });
  const plinthTrimMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.85 });
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    color: 0x5c3c28,
    roughness: 0.92,
    metalness: 0.02,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.84,
    metalness: 0.04,
  });
  const foliageTipMat = new THREE.MeshStandardMaterial({
    color: 0x156a4f,
    roughness: 0.78,
    metalness: 0.05,
  });
  const tinselMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const starTopMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.9,
  });
  materials.push(
    stonePlinthMat,
    plinthTrimMat,
    trunkMat,
    foliageMat,
    foliageTipMat,
    tinselMat,
    starTopMat,
  );

  const treeShadowGeo = new THREE.PlaneGeometry(11, 11);
  treeShadowGeo.rotateX(-Math.PI / 2);
  const treeShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  geometries.push(treeShadowGeo);
  materials.push(treeShadowMat);
  const treeShadow = new THREE.Mesh(treeShadowGeo, treeShadowMat);
  treeShadow.position.y = 0.02;
  treeGroup.add(treeShadow);

  const plinthGeo = new THREE.CylinderGeometry(3.35, 3.6, 0.65, 12);
  const plinthRimGeo = new THREE.TorusGeometry(3.4, 0.14, 10, 24);
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.78, 3.6, 12);
  geometries.push(plinthGeo, plinthRimGeo, trunkGeo);

  const plinth = new THREE.Mesh(plinthGeo, stonePlinthMat);
  plinth.position.y = 0.325;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const plinthRim = new THREE.Mesh(plinthRimGeo, plinthTrimMat);
  plinthRim.position.y = 0.65;
  plinthRim.rotation.x = Math.PI / 2;

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 2.0;
  trunk.castShadow = true;
  treeGroup.add(plinth, plinthRim, trunk);

  const tiers = [
    { y: 2.3, h: 3.4, r: 4.55 },
    { y: 4.1, h: 3.1, r: 3.85 },
    { y: 5.8, h: 2.8, r: 3.15 },
    { y: 7.4, h: 2.5, r: 2.45 },
    { y: 8.9, h: 2.2, r: 1.78 },
    { y: 10.3, h: 2.0, r: 1.12 },
  ];
  tiers.forEach((t, idx) => {
    const coneGeo = new THREE.ConeGeometry(t.r, t.h, 14, 2);
    const snowRingGeo = new THREE.TorusGeometry(t.r * 0.92, 0.08, 6, 18);
    geometries.push(coneGeo, snowRingGeo);
    const cone = new THREE.Mesh(coneGeo, idx % 2 === 0 ? foliageMat : foliageTipMat);
    cone.position.y = t.y + t.h * 0.5;
    cone.rotation.y = idx * 0.32;
    cone.castShadow = true;
    cone.receiveShadow = true;

    const snowCollar = new THREE.Mesh(snowRingGeo, plinthTrimMat);
    snowCollar.position.y = t.y + 0.14;
    snowCollar.rotation.x = Math.PI / 2;

    treeGroup.add(cone, snowCollar);
  });

  const spiralPts: THREE.Vector3[] = [];
  const spiralSteps = 90;
  for (let i = 0; i <= spiralSteps; i++) {
    const p = i / spiralSteps;
    const angle = p * Math.PI * 2 * 5.2;
    const y = 2.5 + p * 9.3;
    const r = THREE.MathUtils.lerp(4.45, 0.55, p);
    spiralPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPts);
  const treeGarlandGeo = new THREE.TubeGeometry(garlandCurve, 120, 0.075, 8, false);
  geometries.push(treeGarlandGeo);
  treeGroup.add(new THREE.Mesh(treeGarlandGeo, tinselMat));

  const topStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.88, 0.36), {
    depth: 0.22,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  topStarGeo.center();
  geometries.push(topStarGeo);
  const topStar = new THREE.Mesh(topStarGeo, starTopMat);
  topStar.position.y = 12.85;
  treeGroup.add(topStar);

  const starLight = new THREE.PointLight(0xfbbf24, 48, 36, 1.7);
  starLight.position.set(0, 12.9, 0);
  const treeMidLight = new THREE.PointLight(0xff8e63, 28, 22, 1.8);
  treeMidLight.position.set(0, 4.5, 2.2);
  treeGroup.add(starLight, treeMidLight);

  // Instanced Fairy Lights
  const bulbCount = 135;
  const bulbGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  geometries.push(bulbGeo);
  materials.push(bulbMat);
  const fairyInstances = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  const dummy = new THREE.Object3D();
  const bulbBaseColors: THREE.Color[] = [];
  for (let i = 0; i < bulbCount; i++) {
    const p = i / bulbCount;
    const angle = p * Math.PI * 2 * 6.5 + (i % 3) * 0.4;
    const y = 2.4 + p * 9.5;
    const r = THREE.MathUtils.lerp(4.45, 0.58, p) + 0.06;
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.scale.setScalar(0.85 + (i % 4) * 0.15);
    dummy.updateMatrix();
    fairyInstances.setMatrixAt(i, dummy.matrix);
    const col = new THREE.Color(FAIRY_COLORS[i % FAIRY_COLORS.length]);
    bulbBaseColors.push(col);
    fairyInstances.setColorAt(i, col);
  }
  fairyInstances.instanceMatrix.needsUpdate = true;
  if (fairyInstances.instanceColor) fairyInstances.instanceColor.needsUpdate = true;
  fairyInstances.computeBoundingSphere();
  treeGroup.add(fairyInstances);

  // Instanced Metallic Baubles
  const ornamentCount = 86;
  const ornamentGeo = new THREE.SphereGeometry(0.18, 12, 12);
  const ornamentMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.88,
  });
  geometries.push(ornamentGeo);
  materials.push(ornamentMat);
  const ornamentInstances = new THREE.InstancedMesh(ornamentGeo, ornamentMat, ornamentCount);
  const ornamentPalette = [0xff5a5f, 0xfbbf24, 0x7dd3fc, 0xe0f2fe, 0x34d399];
  for (let i = 0; i < ornamentCount; i++) {
    const p = (i + 0.5) / ornamentCount;
    const angle = i * 2.39996;
    const y = 2.5 + p * 9.1;
    const r = THREE.MathUtils.lerp(4.32, 0.62, p);
    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.22);
    dummy.updateMatrix();
    ornamentInstances.setMatrixAt(i, dummy.matrix);
    ornamentInstances.setColorAt(i, tmpColor.setHex(ornamentPalette[i % ornamentPalette.length]));
  }
  ornamentInstances.instanceMatrix.needsUpdate = true;
  if (ornamentInstances.instanceColor) ornamentInstances.instanceColor.needsUpdate = true;
  ornamentInstances.computeBoundingSphere();
  treeGroup.add(ornamentInstances);

  // 12 Interactive Hanging Golden Bells & Large Ornaments around lower/mid boughs
  const bellGeo = new THREE.ConeGeometry(0.22, 0.34, 12, 1, true);
  const clapperGeo = new THREE.SphereGeometry(0.075, 10, 10);
  const bigOrnGeo = new THREE.SphereGeometry(0.27, 14, 14);
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.16,
    metalness: 0.92,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
  });
  const bigOrnRedMat = new THREE.MeshStandardMaterial({
    color: 0xff5a5f,
    roughness: 0.18,
    metalness: 0.82,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.28,
  });
  const bigOrnIceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.16,
    metalness: 0.84,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.28,
  });
  geometries.push(bellGeo, clapperGeo, bigOrnGeo);
  materials.push(bellMat, bigOrnRedMat, bigOrnIceMat);

  interface BellSwingEntry {
    group: THREE.Group;
    swingTimer: number;
  }
  const treeBells: BellSwingEntry[] = [];

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const isUpper = i % 2 === 1;
    const y = isUpper ? 4.35 : 2.65;
    const r = isUpper ? 3.58 : 4.28;
    const bellGroup = new THREE.Group();
    bellGroup.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);

    if (i % 3 === 0) {
      const orb = new THREE.Mesh(bigOrnGeo, i % 6 === 0 ? bigOrnRedMat : bigOrnIceMat);
      orb.userData = { interactiveType: 'tree-bell', bellIndex: i, bellRoot: bellGroup };
      bellGroup.add(orb);
      interactiveObjects.push(orb);
    } else {
      const bell = new THREE.Mesh(bellGeo, bellMat);
      bell.userData = { interactiveType: 'tree-bell', bellIndex: i, bellRoot: bellGroup };
      const clapper = new THREE.Mesh(clapperGeo, starTopMat);
      clapper.position.y = -0.15;
      clapper.userData = { interactiveType: 'tree-bell', bellIndex: i, bellRoot: bellGroup };
      bellGroup.add(bell, clapper);
      interactiveObjects.push(bell, clapper);
    }

    treeGroup.add(bellGroup);
    treeBells.push({ group: bellGroup, swingTimer: 0 });
  }

  // 16 Wrapped Base Gifts
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + (i % 2) * 0.12;
    const dist = i % 2 === 0 ? 2.55 : 3.25;
    const gw = 0.55 + (i % 3) * 0.18;
    const gh = 0.42 + (i % 4) * 0.14;
    const gd = 0.52 + ((i + 1) % 3) * 0.16;
    const gift = buildWrappedGift(
      gw,
      gh,
      gd,
      GIFT_COLORS[i % GIFT_COLORS.length],
      RIBBON_COLORS[i % RIBBON_COLORS.length],
      geometries,
      materials,
    );
    gift.position.set(Math.cos(angle) * dist, i % 2 === 0 ? 0.65 : 0.0, Math.sin(angle) * dist);
    gift.rotation.y = angle + 0.5;
    treeGroup.add(gift);
  }

  scene.add(treeGroup);
  colliders.push({ x: 0, z: 0, radius: 4.15 });

  // =========================================================================
  // 4. Holiday Archways, Lamp Posts, Benches, Snowmen, Glowing Candy Canes
  // =========================================================================
  for (const [az, rotY] of [
    [-16.5, 0],
    [16.5, Math.PI],
  ] as const) {
    const arch = buildHolidayArch(geometries, materials);
    arch.position.set(0, 0, az);
    arch.rotation.y = rotY;
    scene.add(arch);
    colliders.push({ x: -2.6, z: az, radius: 0.6 });
    colliders.push({ x: 2.6, z: az, radius: 0.6 });
  }

  const lampLights: THREE.PointLight[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const dist = 13.7;
    const lx = Math.cos(angle) * dist;
    const lz = Math.sin(angle) * dist;
    const lamp = buildHolidayLampPost(geometries, materials, isSoftwareGl);
    lamp.position.set(lx, 0, lz);
    lamp.rotation.y = -angle + Math.PI / 2;
    scene.add(lamp);
    colliders.push({ x: lx, z: lz, radius: 0.55 });

    if (i % 2 === 0) {
      const lpLight = new THREE.PointLight(0xfbbf24, 16, 15, 1.8);
      lpLight.position.set(lx, 3.85, lz);
      scene.add(lpLight);
      lampLights.push(lpLight);
    }
  }

  const benchAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  benchAngles.forEach((ang) => {
    const dist = 8.9;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const bench = buildParkBench(geometries, materials);
    bench.position.set(bx, 0, bz);
    bench.lookAt(0, 0, 0);
    scene.add(bench);
    colliders.push({ x: bx, z: bz, radius: 1.15 });
  });

  // 3 Cheerful Snowmen (including one paired right beside the Cozy Campfire!)
  const snowmanSpots: [number, number, number][] = [
    [-11.3, -3.7, 2.3], // Paired beside Campfire at (-9.5, -5.5)
    [8.2, -7.5, -0.6],
    [-8.4, 8.1, 2.4],
  ];
  snowmanSpots.forEach(([sx, sz, sRot]) => {
    const snowman = buildSnowman(geometries, materials);
    snowman.position.set(sx, 0, sz);
    snowman.rotation.y = sRot;
    scene.add(snowman);
    colliders.push({ x: sx, z: sz, radius: 0.85 });
  });

  // Glowing Candy Cane Pathway Accents
  const candyMat = new THREE.MeshStandardMaterial({
    map: textures.candyStripeAlbedo,
    roughness: 0.25,
    metalness: 0.1,
  });
  const caneGlowCapMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const caneGlowBaseMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  materials.push(candyMat, caneGlowCapMat, caneGlowBaseMat);

  const caneSpots: [number, number, number][] = [
    [-2.0, -7.5, 0],
    [2.0, -7.5, Math.PI],
    [-2.0, 7.5, 0],
    [2.0, 7.5, Math.PI],
    [-7.5, -2.0, Math.PI / 2],
    [-7.5, 2.0, -Math.PI / 2],
    [7.5, -2.0, Math.PI / 2],
    [7.5, 2.0, -Math.PI / 2],
  ];
  caneSpots.forEach(([cx, cz, cRot]) => {
    const cane = buildGlowingCandyCanePost(
      candyMat,
      caneGlowCapMat,
      caneGlowBaseMat,
      geometries,
    );
    cane.position.set(cx, 0, cz);
    cane.rotation.y = cRot;
    scene.add(cane);
    colliders.push({ x: cx, z: cz, radius: 0.38 });
  });

  // =========================================================================
  // 5. NEW Landmarks: Cozy Campfire, Frozen Ice Pond + Wooden Bridge,
  //    North Pole Postbox & Holiday Cocoa Stall
  // =========================================================================
  // 5A. Cozy Campfire Spot (-9.5, 0, -5.5) with stone hearth, flickering light & embers
  const campfireGroup = new THREE.Group();
  campfireGroup.position.set(-9.5, 0, -5.5);

  const hearthStoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
  const emberBedMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff5a1f,
    transparent: true,
    opacity: 0.85,
  });
  const flameInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.92,
  });
  materials.push(hearthStoneMat, emberBedMat, flameOuterMat, flameInnerMat);

  const stoneGeo = new THREE.DodecahedronGeometry(0.22, 0);
  const logGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.15, 8);
  const emberBedGeo = new THREE.CircleGeometry(0.55, 14);
  emberBedGeo.rotateX(-Math.PI / 2);
  const flameOuterGeo = new THREE.ConeGeometry(0.32, 0.95, 8);
  const flameInnerGeo = new THREE.ConeGeometry(0.18, 0.62, 8);
  geometries.push(stoneGeo, logGeo, emberBedGeo, flameOuterGeo, flameInnerGeo);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, hearthStoneMat);
    st.position.set(Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72);
    st.rotation.set(i * 0.5, a, 0.3);
    st.castShadow = true;
    campfireGroup.add(st);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    const log = new THREE.Mesh(logGeo, trunkMat);
    log.position.set(Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12);
    log.rotation.set(Math.PI / 2 - 0.25, a, 0.2);
    campfireGroup.add(log);
  }
  const emberBed = new THREE.Mesh(emberBedGeo, emberBedMat);
  emberBed.position.y = 0.04;

  const flameOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
  flameOuter.position.y = 0.54;
  const flameInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
  flameInner.position.y = 0.42;

  const campfireLight = new THREE.PointLight(0xff7838, 22, 16, 1.7);
  campfireLight.position.set(0, 0.95, 0);

  // Rising Ember Particles
  const emberCount = 42;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpeed = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 0.65;
    emberPos[i * 3 + 1] = 0.2 + Math.random() * 2.5;
    emberPos[i * 3 + 2] = (Math.random() - 0.5) * 0.65;
    emberSpeed[i] = 0.7 + Math.random() * 1.1;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    size: 0.14,
    color: 0xfbbf24,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(emberGeo);
  materials.push(emberMat);
  const emberPoints = new THREE.Points(emberGeo, emberMat);

  campfireGroup.add(emberBed, flameOuter, flameInner, campfireLight, emberPoints);
  scene.add(campfireGroup);
  colliders.push({ x: -9.5, z: -5.5, radius: 1.35 });

  // 5B. Frozen Ice Pond & Small Wooden Bridge (-14.5, 0, 5.5)
  const pondCenter = { x: -14.5, z: 5.5 };
  const pondGeo = new THREE.CircleGeometry(3.6, 32);
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = new THREE.MeshPhysicalMaterial({
    color: 0x67b8de,
    emissive: 0x0c3454,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  geometries.push(pondGeo);
  materials.push(pondMat);
  const icePond = new THREE.Mesh(pondGeo, pondMat);
  icePond.scale.set(0.92, 1, 1.48);
  icePond.position.set(pondCenter.x, 0.022, pondCenter.z);
  icePond.receiveShadow = true;
  scene.add(icePond);

  // Decorative perimeter snow stones around the pond (skipping bridge entry paths along X)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rx = Math.cos(a) * 3.35;
    const rz = Math.sin(a) * 5.2;
    if (Math.abs(rz) < 1.25) continue; // Keep bridge approaches clear!
    const rock = new THREE.Mesh(stoneGeo, plinthTrimMat);
    rock.position.set(pondCenter.x + rx, 0.14, pondCenter.z + rz);
    rock.scale.set(1.3, 0.85, 1.3);
    scene.add(rock);
    colliders.push({ x: pondCenter.x + rx, z: pondCenter.z + rz, radius: 0.55 });
  }
  // Keep player on the bridge rather than wading into the north/south pond halves
  colliders.push({ x: pondCenter.x, z: pondCenter.z - 2.9, radius: 1.85 });
  colliders.push({ x: pondCenter.x, z: pondCenter.z + 2.9, radius: 1.85 });

  const woodenBridge = buildWoodenBridge(geometries, materials);
  woodenBridge.position.set(pondCenter.x, 0, pondCenter.z);
  scene.add(woodenBridge);

  // 5C. North Pole Postbox (4.2, 0, 12.2)
  const postbox = buildNorthPolePostbox(textures, geometries, materials);
  postbox.position.set(4.2, 0, 12.2);
  postbox.rotation.y = -Math.PI * 0.28;
  scene.add(postbox);
  colliders.push({ x: 4.2, z: 12.2, radius: 0.72 });

  // 5D. Hot Cocoa & Treats Booth + Cozy Hangout Patio Tables (15.8, 0, -5.0)
  const stall = buildHolidayCocoaStall(textures, geometries, materials);
  stall.position.set(15.8, 0, -5.0);
  stall.rotation.y = -Math.PI * 0.52;
  scene.add(stall);
  colliders.push({ x: 15.8, z: -5.0, radius: 1.95 });

  for (const [tx, tz, trot] of [
    [14.6, -2.0, 0.3],
    [15.0, -8.2, -0.4],
  ] as const) {
    const table = buildCocoaHangoutTable(geometries, materials);
    table.position.set(tx, 0, tz);
    table.rotation.y = trot;
    scene.add(table);
    colliders.push({ x: tx, z: tz, radius: 1.05 });
  }

  // 5E. Lively Park Attractions (Toy Train, Ferris Wheel, Visitors, Reindeer & Carol Corner)
  const livelyAttractions = buildLivelyAttractions(
    scene,
    textures,
    colliders,
    interactiveObjects,
  );

  // =========================================================================
  // 6. Golden Gift Hunt (5 Hidden Collectible Golden Gifts)
  // =========================================================================
  interface HiddenGiftEntry {
    id: string;
    label: string;
    group: THREE.Group;
    halo: THREE.Mesh;
    collected: boolean;
    baseY: number;
  }
  const hiddenGifts: HiddenGiftEntry[] = [];
  const giftHaloGeo = new THREE.TorusGeometry(0.45, 0.035, 8, 22);
  giftHaloGeo.rotateX(Math.PI / 2);
  const giftHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.78,
  });
  geometries.push(giftHaloGeo);
  materials.push(giftHaloMat);

  const goldenSpots: { id: string; label: string; x: number; z: number }[] = [
    { id: 'gift-arch', label: 'North Arch Gift', x: 2.0, z: -15.2 },
    { id: 'gift-campfire', label: 'Campfire Gift', x: -12.3, z: -5.2 },
    { id: 'gift-bridge', label: 'Pond Bridge Gift', x: -10.5, z: 7.4 },
    { id: 'gift-stall', label: 'Cocoa Stall Gift', x: 12.6, z: -2.8 },
    { id: 'gift-postbox', label: 'North Pole Gift', x: 5.0, z: 11.2 },
  ];

  goldenSpots.forEach((spot, idx) => {
    const gift = buildWrappedGift(
      0.66,
      0.58,
      0.66,
      0xfbbf24,
      0xe11d48,
      geometries,
      materials,
      0x92400e,
      0.48,
      0.88,
      0.18,
    );
    gift.position.set(spot.x, 0.14, spot.z);
    gift.rotation.y = idx * 0.75;

    const halo = new THREE.Mesh(giftHaloGeo, giftHaloMat);
    halo.position.y = 0.92;
    gift.add(halo);

    gift.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData = {
          interactiveType: 'golden-gift',
          giftId: spot.id,
          giftLabel: spot.label,
        };
        interactiveObjects.push(child);
      }
    });

    scene.add(gift);
    hiddenGifts.push({
      id: spot.id,
      label: spot.label,
      group: gift,
      halo,
      collected: false,
      baseY: 0.14,
    });
  });

  // =========================================================================
  // 7. Pooled 3D Sparkle Burst Effect (for Golden Gifts & Tree Bells)
  // =========================================================================
  const sparkleCount = 40;
  const sparklePoolSize = 8;
  interface SparkleSlot {
    active: boolean;
    age: number;
    velocities: Float32Array;
    geometry: THREE.BufferGeometry;
    material: THREE.PointsMaterial;
    points: THREE.Points;
  }
  const sparklePool: SparkleSlot[] = [];
  for (let i = 0; i < sparklePoolSize; i++) {
    const sPos = new Float32Array(sparkleCount * 3);
    const sVel = new Float32Array(sparkleCount * 3);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({
      size: 0.36,
      map: textures.snowflakeSprite,
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(sGeo, sMat);
    pts.visible = false;
    pts.frustumCulled = false;
    scene.add(pts);
    sparklePool.push({ active: false, age: 0, velocities: sVel, geometry: sGeo, material: sMat, points: pts });
  }
  let nextSparkle = 0;

  function spawnSparkleBurst(pos: THREE.Vector3, colorHex: number) {
    const slot = sparklePool[nextSparkle];
    nextSparkle = (nextSparkle + 1) % sparklePoolSize;
    slot.active = true;
    slot.age = 0;
    slot.points.visible = true;
    slot.material.color.setHex(colorHex);
    slot.material.opacity = 1;

    const attr = slot.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < sparkleCount; i++) {
      arr[i * 3] = pos.x;
      arr[i * 3 + 1] = pos.y;
      arr[i * 3 + 2] = pos.z;

      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      slot.velocities[i * 3] = Math.cos(a) * spd;
      slot.velocities[i * 3 + 1] = 1.2 + Math.random() * 2.8;
      slot.velocities[i * 3 + 2] = Math.sin(a) * spd;
    }
    attr.needsUpdate = true;
  }

  const magicMoments = buildMagicMoments(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
  );

  const winterCastle = buildWinterCastle(
    scene,
    textures,
    colliders,
    interactiveObjects,
    spawnSparkleBurst,
  );

  const letterDrops = buildLetterDrops(
    scene,
    textures,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
  );

  const secretGiftRoom = buildSecretGiftRoom(
    scene,
    textures,
    colliders,
    interactiveObjects,
    textures.snowAlbedo.anisotropy || 1,
    spawnSparkleBurst,
  );

  // =========================================================================
  // 8. Natural Perimeter Evergreen Pine Grove (Framing Castle & Park Grounds)
  // =========================================================================
  const pineCount = 96;
  const pineTrunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.2, 8);
  const pineLowGeo = new THREE.ConeGeometry(1.6, 3.2, 9);
  const pineMidGeo = new THREE.ConeGeometry(1.22, 2.7, 9);
  const pineTopGeo = new THREE.ConeGeometry(0.8, 2.1, 9);
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.92 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x0d4333, roughness: 0.85 });
  geometries.push(pineTrunkGeo, pineLowGeo, pineMidGeo, pineTopGeo);
  materials.push(pineTrunkMat, pineLeafMat);

  const trunkInst = new THREE.InstancedMesh(pineTrunkGeo, pineTrunkMat, pineCount);
  const lowInst = new THREE.InstancedMesh(pineLowGeo, pineLeafMat, pineCount);
  const midInst = new THREE.InstancedMesh(pineMidGeo, pineLeafMat, pineCount);
  const topInst = new THREE.InstancedMesh(pineTopGeo, pineLeafMat, pineCount);

  for (let i = 0; i < pineCount; i++) {
    const angle = (i / pineCount) * Math.PI * 2 + (i % 3) * 0.04;
    const dist = 28.5 + (i % 5) * 4.2 + Math.sin(i * 1.7) * 1.8;
    let px = Math.cos(angle) * dist;
    let pz = Math.sin(angle) * dist;
    // Keep North Castle Pathway, Courtyard & Gift Room clear of pine trees
    if (Math.abs(px) < 16.5 && pz < -16.0 && pz > -69.0) {
      if (Math.abs(px) < 10.5) {
        pz = -68.5 - (i % 4) * 3.2;
      } else {
        px = (px >= 0 ? 1 : -1) * (16.5 + (i % 4) * 2.4);
      }
    }
    const sc = 0.85 + ((i * 19) % 35) / 100;

    dummy.scale.set(sc, sc, sc);
    dummy.rotation.y = i * 0.9;

    dummy.position.set(px, 1.1 * sc, pz);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 2.6 * sc, pz);
    dummy.updateMatrix();
    lowInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 4.1 * sc, pz);
    dummy.updateMatrix();
    midInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 5.4 * sc, pz);
    dummy.updateMatrix();
    topInst.setMatrixAt(i, dummy.matrix);

    const tint = i % 3 === 0 ? 0x0f513d : i % 3 === 1 ? 0x0a3d2f : 0x134e3e;
    tmpColor.setHex(tint);
    lowInst.setColorAt(i, tmpColor);
    midInst.setColorAt(i, tmpColor);
    topInst.setColorAt(i, tmpColor);
  }
  [trunkInst, lowInst, midInst, topInst].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
  });

  // =========================================================================
  // 9. 3D Falling Snowfall Particle System (Spanning Main Park + Castle)
  // =========================================================================
  const snowCount = 1350;
  const snowPos = new Float32Array(snowCount * 3);
  const snowMeta = new Float32Array(snowCount * 2);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 68;
    snowPos[i * 3 + 1] = Math.random() * 25;
    snowPos[i * 3 + 2] = -44.5 + Math.random() * 78.5;
    snowMeta[i * 2] = 0.85 + Math.random() * 1.35;
    snowMeta[i * 2 + 1] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.24,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(snowGeo);
  materials.push(snowMat);
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // State & Animation Helpers
  const _colorAnim = new THREE.Color();
  const _giftPosOut = new THREE.Vector3();
  let treeCelebrationTimer = 0;

  // Live Ambience Preset targets & smooth current values
  let targetSnowCount = 960;
  let currentSnowCount = 960;
  let targetSnowSpeed = 0.95;
  let currentSnowSpeed = 0.95;
  let targetSnowOpacity = 0.8;
  let targetSnowSize = 0.23;
  let targetLampFactor = 1.15;
  let currentLampFactor = 1.15;
  let targetCampfireFactor = 1.18;
  let currentCampfireFactor = 1.18;
  let targetStarFactor = 1.0;
  let currentStarFactor = 1.0;
  let targetTwinkleMult = 0.95;
  let currentTwinkleMult = 0.95;

  function setAmbiencePreset(preset: ParkAmbiencePreset) {
    if (preset === 'cozy') {
      targetSnowCount = 950;
      targetSnowSpeed = 0.95;
      targetSnowOpacity = 0.78;
      targetSnowSize = 0.23;
      targetLampFactor = 1.22;
      targetCampfireFactor = 1.25;
      targetStarFactor = 0.96;
      targetTwinkleMult = 0.85;
    } else if (preset === 'festive') {
      targetSnowCount = snowCount;
      targetSnowSpeed = 1.28;
      targetSnowOpacity = 0.92;
      targetSnowSize = 0.26;
      targetLampFactor = 1.08;
      targetCampfireFactor = 1.0;
      targetStarFactor = 1.24;
      targetTwinkleMult = 1.38;
    } else {
      targetSnowCount = 520;
      targetSnowSpeed = 0.58;
      targetSnowOpacity = 0.52;
      targetSnowSize = 0.19;
      targetLampFactor = 0.68;
      targetCampfireFactor = 0.85;
      targetStarFactor = 0.72;
      targetTwinkleMult = 0.55;
    }
  }

  function groundHeightAt(x: number, z: number): number {
    // Smooth arch height when standing on the Wooden Bridge across the Ice Pond
    const dx = x - pondCenter.x;
    const dz = z - pondCenter.z;
    if (Math.abs(dx) <= 2.65 && Math.abs(dz) <= 0.95) {
      const u = THREE.MathUtils.clamp(dx / 2.65, -1, 1);
      return 0.44 * (1 - u * u);
    }
    return 0;
  }

  function collectGift(giftId: string): THREE.Vector3 | null {
    const entry = hiddenGifts.find((g) => g.id === giftId);
    if (!entry || entry.collected) return null;
    entry.collected = true;
    entry.group.visible = false;
    _giftPosOut.copy(entry.group.position);
    _giftPosOut.y += 0.45;
    spawnSparkleBurst(_giftPosOut, 0xfbbf24);
    return _giftPosOut.clone();
  }

  function resetGiftHunt() {
    for (const g of hiddenGifts) {
      g.collected = false;
      g.group.visible = true;
    }
    treeCelebrationTimer = 0;
  }

  function triggerBellSparkle(bellObject: THREE.Object3D, hitPos: THREE.Vector3) {
    const bellRoot = (bellObject.userData?.bellRoot as THREE.Group | undefined) ?? bellObject;
    const match = treeBells.find((b) => b.group === bellRoot);
    if (match) {
      match.swingTimer = 2.2;
    }
    spawnSparkleBurst(hitPos, 0x7dd3fc);
  }

  function setSkyAmbience(mode: SkyAmbience) {
    targetAuroraOpacity = mode === 'aurora' ? 0.85 : 0;
  }

  function startTreeCelebration() {
    treeCelebrationTimer = 10.0;
    for (const b of treeBells) {
      b.swingTimer = 3.0;
    }
  }

  function triggerSparkleAt(pos: THREE.Vector3, colorHex = 0x7dd3fc) {
    spawnSparkleBurst(pos, colorHex);
  }

  function fillRadarData(
    giftsOut: RadarGiftMarker[],
    lettersOut: RadarLetterMarker[],
    dropOut: { active: boolean; x: number; z: number },
  ) {
    for (let i = 0; i < hiddenGifts.length; i++) {
      const hg = hiddenGifts[i];
      if (!giftsOut[i]) {
        giftsOut[i] = {
          id: hg.id,
          x: hg.group.position.x,
          z: hg.group.position.z,
          collected: hg.collected,
        };
      } else {
        giftsOut[i].id = hg.id;
        giftsOut[i].x = hg.group.position.x;
        giftsOut[i].z = hg.group.position.z;
        giftsOut[i].collected = hg.collected;
      }
    }
    giftsOut.length = hiddenGifts.length;
    letterDrops.fillRadarMarkers(lettersOut);
    magicMoments.getSantaDropRadarState(dropOut);
  }

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    santaPhase: SantaFlightPhase = 'circling',
    exploring = true,
  ) {
    const dt = Math.min(delta, 0.05);

    // Smoothly damp live ambience preset parameters
    currentSnowCount = THREE.MathUtils.damp(currentSnowCount, targetSnowCount, 3.2, dt);
    currentSnowSpeed = THREE.MathUtils.damp(currentSnowSpeed, targetSnowSpeed, 3.2, dt);
    snowMat.opacity = THREE.MathUtils.damp(snowMat.opacity, targetSnowOpacity, 3.2, dt);
    snowMat.size = THREE.MathUtils.damp(snowMat.size, targetSnowSize, 3.2, dt);
    currentLampFactor = THREE.MathUtils.damp(currentLampFactor, targetLampFactor, 3.2, dt);
    currentCampfireFactor = THREE.MathUtils.damp(currentCampfireFactor, targetCampfireFactor, 3.2, dt);
    currentStarFactor = THREE.MathUtils.damp(currentStarFactor, targetStarFactor, 3.2, dt);
    currentTwinkleMult = THREE.MathUtils.damp(currentTwinkleMult, targetTwinkleMult, 3.2, dt);

    const activeSnowDrawCount = Math.max(200, Math.min(snowCount, Math.round(currentSnowCount)));
    snowGeo.setDrawRange(0, activeSnowDrawCount);

    for (let i = 0; i < lampLights.length; i++) {
      lampLights[i].intensity = 16 * currentLampFactor;
    }
    treeMidLight.intensity = 28 * currentLampFactor;

    // Aurora smooth fade & shimmer
    auroraUniforms.uTime.value = reducedMotion ? 0 : elapsed;
    auroraUniforms.uOpacity.value = THREE.MathUtils.damp(
      auroraUniforms.uOpacity.value,
      targetAuroraOpacity,
      3.5,
      dt,
    );

    // Tree celebration mode countdown
    if (treeCelebrationTimer > 0) {
      treeCelebrationTimer = Math.max(0, treeCelebrationTimer - dt);
    }
    const celebrating = treeCelebrationTimer > 0;

    // Giant tree fairy bulb twinkle (celebratory shimmer boost when all 5 gifts found)
    const twinkleFreq = reducedMotion ? 0.4 : (celebrating ? 6.5 : 2.2) * currentTwinkleMult;
    for (let i = 0; i < bulbCount; i++) {
      const wave = celebrating
        ? 0.5 + 0.5 * Math.sin(elapsed * twinkleFreq + i * 0.45)
        : 0.62 + 0.38 * Math.sin(elapsed * twinkleFreq + i * 0.7);
      _colorAnim.copy(bulbBaseColors[i]).multiplyScalar(
        (celebrating ? 0.7 + wave * 0.8 : wave) * (0.78 + currentStarFactor * 0.22),
      );
      fairyInstances.setColorAt(i, _colorAnim);
    }
    if (fairyInstances.instanceColor) {
      fairyInstances.instanceColor.needsUpdate = true;
    }

    starLight.intensity = (celebrating ? 68 + Math.sin(elapsed * 8) * 18 : 48) * currentStarFactor;
    if (!reducedMotion) {
      topStar.rotation.y = celebrating ? elapsed * 2.2 : Math.sin(elapsed * 0.65) * 0.35;
    }

    // Tree Bell swinging
    for (const entry of treeBells) {
      if (entry.swingTimer > 0) {
        entry.swingTimer = Math.max(0, entry.swingTimer - dt);
        if (!reducedMotion) {
          entry.group.rotation.z = Math.sin(elapsed * 14) * 0.25 * (entry.swingTimer / 2.2);
        }
      } else {
        entry.group.rotation.z = THREE.MathUtils.damp(entry.group.rotation.z, 0, 8, dt);
      }
    }

    // Hidden Golden Gifts gentle levitation & halo spin
    for (let i = 0; i < hiddenGifts.length; i++) {
      const g = hiddenGifts[i];
      if (g.collected) continue;
      if (!reducedMotion) {
        g.group.position.y = g.baseY + Math.sin(elapsed * 2.4 + i) * 0.09;
        g.group.rotation.y += dt * 0.75;
        g.halo.rotation.z += dt * 1.4;
      }
    }

    // Campfire flicker & rising embers
    if (!reducedMotion) {
      const flick = 0.9 + Math.sin(elapsed * 16) * 0.08 + Math.cos(elapsed * 23) * 0.06;
      campfireLight.intensity = 21 * flick * currentCampfireFactor;
      flameOuter.scale.set(0.95 + Math.sin(elapsed * 13) * 0.08, flick, 0.95 + Math.cos(elapsed * 11) * 0.08);
      flameInner.scale.set(0.92 + Math.cos(elapsed * 17) * 0.08, flick * 1.04, 0.92);

      const eAttr = emberGeo.attributes.position as THREE.BufferAttribute;
      const eArr = eAttr.array as Float32Array;
      for (let i = 0; i < emberCount; i++) {
        eArr[i * 3 + 1] += emberSpeed[i] * dt;
        eArr[i * 3] += Math.sin(elapsed * 3.5 + i) * 0.18 * dt;
        eArr[i * 3 + 2] += Math.cos(elapsed * 3.1 + i) * 0.18 * dt;
        if (eArr[i * 3 + 1] > 2.9) {
          eArr[i * 3] = (Math.random() - 0.5) * 0.55;
          eArr[i * 3 + 1] = 0.2;
          eArr[i * 3 + 2] = (Math.random() - 0.5) * 0.55;
        }
      }
      eAttr.needsUpdate = true;
    }

    // Sparkle bursts update
    for (const slot of sparklePool) {
      if (!slot.active) continue;
      slot.age += dt;
      const t = slot.age / 1.1;
      if (t >= 1) {
        slot.active = false;
        slot.points.visible = false;
        continue;
      }
      const attr = slot.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < sparkleCount; i++) {
        const idx = i * 3;
        slot.velocities[idx + 1] -= 3.8 * dt;
        arr[idx] += slot.velocities[idx] * dt;
        arr[idx + 1] += slot.velocities[idx + 1] * dt;
        arr[idx + 2] += slot.velocities[idx + 2] * dt;
      }
      attr.needsUpdate = true;
      slot.material.opacity = Math.max(0, 1 - t);
    }

    // Falling snow update (only active draw range needs stepping)
    const posAttr = snowGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const speedMult = (reducedMotion ? 0.2 : 1.0) * currentSnowSpeed;
    for (let i = 0; i < activeSnowDrawCount; i++) {
      const idx = i * 3;
      const spd = snowMeta[i * 2];
      const ph = snowMeta[i * 2 + 1];
      arr[idx + 1] -= spd * speedMult * dt;
      if (!reducedMotion) {
        arr[idx] += Math.sin(elapsed * 0.9 + ph) * 0.22 * dt;
        arr[idx + 2] += Math.cos(elapsed * 0.7 + ph) * 0.16 * dt;
      }
      if (arr[idx + 1] < 0) {
        arr[idx + 1] = 25;
        arr[idx] = (Math.random() - 0.5) * 68;
        arr[idx + 2] = -44.5 + Math.random() * 78.5;
      }
    }
    posAttr.needsUpdate = true;

    // Update continuous lively attractions, castle, letter drops, secret room & visitors
    livelyAttractions.update(elapsed, delta, reducedMotion);
    magicMoments.update(elapsed, delta, reducedMotion);
    winterCastle.update(elapsed, delta, reducedMotion, celebrating, santaPhase);
    letterDrops.update(elapsed, delta, reducedMotion, exploring);
    secretGiftRoom.update(elapsed, delta, reducedMotion);
  }

  function clampPlayerPosition(pos: THREE.Vector3) {
    secretGiftRoom.clampRoomAwarePosition(pos, winterCastle.clampPlayerPosition);
  }

  function resetCastlePuzzle() {
    letterDrops.reset();
    secretGiftRoom.resetPuzzle();
  }

  function dispose() {
    livelyAttractions.dispose();
    magicMoments.dispose();
    winterCastle.dispose();
    letterDrops.dispose();
    secretGiftRoom.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    sparklePool.forEach((s) => {
      s.geometry.dispose();
      s.material.dispose();
    });
  }

  return {
    colliders,
    interactiveObjects,
    parkMaxRadius,
    groundHeightAt,
    clampPlayerPosition,
    collectGift,
    resetGiftHunt,
    triggerBellSparkle,
    setSkyAmbience,
    setAmbiencePreset,
    startTreeCelebration,
    setGreeting: magicMoments.setGreeting,
    releaseWishLantern: magicMoments.releaseWishLantern,
    triggerSantaDrop: magicMoments.triggerSantaDrop,
    collectSantaDrop: magicMoments.collectSantaDrop,
    checkSantaDropProximity: magicMoments.checkSantaDropProximity,
    hasActiveSantaDrop: magicMoments.hasActiveSantaDrop,
    collectLetterDrop: letterDrops.collectById,
    checkLetterDropProximity: letterDrops.checkProximity,
    triggerNextLetterFromSanta: letterDrops.triggerNextFromSanta,
    getNearestLetterHint: letterDrops.getNearestHint,
    hasPendingLetterDrops: letterDrops.hasPendingDrops,
    setLetterCollectedSlots: secretGiftRoom.setCollectedSlots,
    openSecretDoor: secretGiftRoom.openDoor,
    openGiantGift: secretGiftRoom.openGiantGift,
    isDoorUnlocked: secretGiftRoom.isDoorUnlocked,
    isDoorOpen: secretGiftRoom.isDoorOpen,
    isGiantGiftOpened: secretGiftRoom.isGiantGiftOpened,
    isPlayerInsideRoom: secretGiftRoom.isPlayerInsideRoom,
    isPlayerNearDoor: secretGiftRoom.isPlayerNearDoor,
    isPlayerNearGiantGift: secretGiftRoom.isPlayerNearGiantGift,
    getDoorWorldPos: secretGiftRoom.getDoorWorldPos,
    getRoomEntryTarget: secretGiftRoom.getRoomEntryTarget,
    getCourtyardExitTarget: secretGiftRoom.getCourtyardExitTarget,
    resetCastlePuzzle,
    fillRadarData,
    triggerSparkleAt,
    update,
    dispose,
  };
}
