import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import { SANTA_WORD, type ColliderCircle } from './types';

export interface SecretGiftRoomHandle {
  setCollectedSlots: (slots: boolean[]) => void;
  openDoor: () => boolean;
  openGiantGift: () => boolean;
  isDoorUnlocked: () => boolean;
  isDoorOpen: () => boolean;
  isGiantGiftOpened: () => boolean;
  isPlayerInsideRoom: (pos: THREE.Vector3) => boolean;
  isPlayerNearDoor: (pos: THREE.Vector3) => boolean;
  isPlayerNearGiantGift: (pos: THREE.Vector3) => boolean;
  clampRoomAwarePosition: (pos: THREE.Vector3, outdoorClamp: (p: THREE.Vector3) => void) => void;
  getDoorWorldPos: () => { x: number; z: number };
  getRoomEntryTarget: () => { x: number; z: number; lookX: number; lookZ: number };
  getCourtyardExitTarget: () => { x: number; z: number; lookX: number; lookZ: number };
  resetPuzzle: () => void;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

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

export function buildSecretGiftRoom(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  maxAnisotropy: number,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): SecretGiftRoomHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // =========================================================================
  // 1. Ornate Secret Castle Door (at Keep Front Wall: x = 0, z = -42.65)
  // =========================================================================
  const DOOR_Z = -42.65;
  const ROOM_CENTER_Z = -56.0;
  const ROOM_MIN_X = -9.2;
  const ROOM_MAX_X = 9.2;
  const ROOM_FRONT_Z = -47.2;
  const ROOM_BACK_Z = -64.4;

  const doorStoneMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0xcbe0f8,
    roughness: 0.65,
    metalness: 0.1,
  });
  const doorWoodMat = new THREE.MeshStandardMaterial({
    color: 0x162952,
    roughness: 0.36,
    metalness: 0.34,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x78350f,
    emissiveIntensity: 0.28,
  });
  const portalGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const torchFlameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  materials.push(doorStoneMat, doorWoodMat, goldMat, portalGlowMat, torchFlameMat);

  // Dynamic Lintel Plaque displaying S · A · N · T · A runes
  const lintelCanvas = document.createElement('canvas');
  lintelCanvas.width = 512;
  lintelCanvas.height = 128;
  const lCtx = lintelCanvas.getContext('2d')!;
  const lintelTex = new THREE.CanvasTexture(lintelCanvas);
  lintelTex.colorSpace = THREE.SRGBColorSpace;
  lintelTex.anisotropy = maxAnisotropy;

  function redrawDoorLintel(slots: boolean[]) {
    const allFound = slots.length === 5 && slots.every(Boolean);

    const bg = lCtx.createLinearGradient(0, 0, 512, 128);
    bg.addColorStop(0, '#071228');
    bg.addColorStop(0.5, allFound ? '#1a2d55' : '#0f1f3f');
    bg.addColorStop(1, '#071228');
    lCtx.fillStyle = bg;
    lCtx.fillRect(0, 0, 512, 128);

    lCtx.strokeStyle = allFound ? '#34d399' : '#fbbf24';
    lCtx.lineWidth = 6;
    lCtx.strokeRect(6, 6, 500, 116);

    lCtx.font = 'bold 16px "Plus Jakarta Sans", sans-serif';
    lCtx.textAlign = 'center';
    lCtx.textBaseline = 'middle';
    lCtx.fillStyle = allFound ? '#a7f3d0' : '#94a3b8';
    lCtx.fillText(
      allFound ? 'SECRET DOOR UNLOCKED · TAP OR ENTER' : 'SECRET CASTLE DOOR · COLLECT LETTERS',
      256,
      28,
    );

    const startX = 96;
    const step = 80;
    SANTA_WORD.forEach((ch, idx) => {
      const cx = startX + idx * step;
      const lit = Boolean(slots[idx]);
      lCtx.fillStyle = lit ? 'rgba(251, 191, 36, 0.24)' : 'rgba(255, 255, 255, 0.05)';
      lCtx.strokeStyle = lit ? '#fbbf24' : 'rgba(148, 163, 184, 0.35)';
      lCtx.lineWidth = lit ? 3.5 : 2;
      lCtx.beginPath();
      lCtx.roundRect(cx - 26, 48, 52, 56, 10);
      lCtx.fill();
      lCtx.stroke();

      lCtx.fillStyle = lit ? '#fef08a' : '#64748b';
      lCtx.font = 'bold 34px Georgia, serif';
      lCtx.fillText(ch, cx, 78);
    });

    lintelTex.needsUpdate = true;
  }
  redrawDoorLintel([false, false, false, false, false]);

  const lintelMat = new THREE.MeshStandardMaterial({
    map: lintelTex,
    emissive: 0x1e3a8a,
    emissiveMap: lintelTex,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });
  materials.push(lintelMat);

  const secretGroup = new THREE.Group();

  // Carved Arch Surround around Secret Door (open inner arch width = 3.5m, height = 4.2m)
  const archFrameShape = new THREE.Shape();
  archFrameShape.moveTo(-2.35, 0);
  archFrameShape.lineTo(-1.75, 0);
  archFrameShape.lineTo(-1.75, 2.95);
  archFrameShape.absarc(0, 2.95, 1.75, Math.PI, 0, true);
  archFrameShape.lineTo(1.75, 0);
  archFrameShape.lineTo(2.35, 0);
  archFrameShape.lineTo(2.35, 5.2);
  archFrameShape.lineTo(-2.35, 5.2);
  archFrameShape.closePath();

  const archFrameGeo = new THREE.ExtrudeGeometry(archFrameShape, {
    depth: 0.55,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  archFrameGeo.translate(0, 0, -0.275);
  const keystoneGeo = new THREE.BoxGeometry(0.65, 0.75, 0.72);
  const lintelPlaqueGeo = new THREE.BoxGeometry(3.4, 0.88, 0.14);
  const doorLeafGeo = new THREE.BoxGeometry(1.72, 4.0, 0.18);
  const doorTrimGeo = new THREE.BoxGeometry(1.38, 0.16, 0.24);
  const doorHandleGeo = new THREE.TorusGeometry(0.16, 0.035, 8, 16);
  const portalPlaneGeo = new THREE.PlaneGeometry(3.35, 4.15);
  const torchPoleGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.52, 8);
  const torchFlameGeo = new THREE.SphereGeometry(0.14, 10, 10);
  const thresholdGlowGeo = new THREE.RingGeometry(1.4, 1.85, 32);
  thresholdGlowGeo.rotateX(-Math.PI / 2);

  geometries.push(
    archFrameGeo,
    keystoneGeo,
    lintelPlaqueGeo,
    doorLeafGeo,
    doorTrimGeo,
    doorHandleGeo,
    portalPlaneGeo,
    torchPoleGeo,
    torchFlameGeo,
    thresholdGlowGeo,
  );

  const archFrame = new THREE.Mesh(archFrameGeo, doorStoneMat);
  archFrame.position.set(0, 0, DOOR_Z);
  archFrame.castShadow = true;
  archFrame.receiveShadow = true;

  const keystone = new THREE.Mesh(keystoneGeo, goldMat);
  keystone.position.set(0, 4.95, DOOR_Z + 0.12);

  const lintelPlaque = new THREE.Mesh(lintelPlaqueGeo, lintelMat);
  lintelPlaque.position.set(0, 5.68, DOOR_Z + 0.34);

  // Twin Pivoting Castle Doors (pivot at outer jambs so they swing inward!)
  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-1.72, 0, DOOR_Z);
  const leftLeaf = new THREE.Mesh(doorLeafGeo, doorWoodMat);
  leftLeaf.position.set(0.86, 2.0, 0);
  leftLeaf.castShadow = true;
  const leftTrimTop = new THREE.Mesh(doorTrimGeo, goldMat);
  leftTrimTop.position.set(0.86, 3.35, 0);
  const leftTrimMid = new THREE.Mesh(doorTrimGeo, goldMat);
  leftTrimMid.position.set(0.86, 1.9, 0);
  const leftTrimBot = new THREE.Mesh(doorTrimGeo, goldMat);
  leftTrimBot.position.set(0.86, 0.55, 0);
  const leftHandle = new THREE.Mesh(doorHandleGeo, goldMat);
  leftHandle.position.set(1.44, 1.55, 0.13);
  leftDoorPivot.add(leftLeaf, leftTrimTop, leftTrimMid, leftTrimBot, leftHandle);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(1.72, 0, DOOR_Z);
  const rightLeaf = new THREE.Mesh(doorLeafGeo, doorWoodMat);
  rightLeaf.position.set(-0.86, 2.0, 0);
  rightLeaf.castShadow = true;
  const rightTrimTop = new THREE.Mesh(doorTrimGeo, goldMat);
  rightTrimTop.position.set(-0.86, 3.35, 0);
  const rightTrimMid = new THREE.Mesh(doorTrimGeo, goldMat);
  rightTrimMid.position.set(-0.86, 1.9, 0);
  const rightTrimBot = new THREE.Mesh(doorTrimGeo, goldMat);
  rightTrimBot.position.set(-0.86, 0.55, 0);
  const rightHandle = new THREE.Mesh(doorHandleGeo, goldMat);
  rightHandle.position.set(-1.44, 1.55, 0.13);
  rightDoorPivot.add(rightLeaf, rightTrimTop, rightTrimMid, rightTrimBot, rightHandle);

  const portalCurtain = new THREE.Mesh(portalPlaneGeo, portalGlowMat);
  portalCurtain.position.set(0, 2.08, DOOR_Z - 0.15);

  const thresholdGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });
  materials.push(thresholdGlowMat);
  const thresholdGlow = new THREE.Mesh(thresholdGlowGeo, thresholdGlowMat);
  thresholdGlow.position.set(0, 0.04, DOOR_Z + 1.2);

  // Wall Sconces flanking the Secret Door
  for (const sx of [-2.45, 2.45]) {
    const sconce = new THREE.Mesh(torchPoleGeo, goldMat);
    sconce.position.set(sx, 2.65, DOOR_Z + 0.35);
    const flame = new THREE.Mesh(torchFlameGeo, torchFlameMat);
    flame.position.set(sx, 3.05, DOOR_Z + 0.35);
    secretGroup.add(sconce, flame);
  }

  const doorLight = new THREE.PointLight(0xfbbf24, 12, 11, 1.7);
  doorLight.position.set(0, 3.6, DOOR_Z + 1.4);

  [leftLeaf, rightLeaf, leftHandle, rightHandle, lintelPlaque].forEach((m) => {
    m.userData = { interactiveType: 'secret-door' };
    interactiveObjects.push(m);
  });

  secretGroup.add(
    archFrame,
    keystone,
    lintelPlaque,
    leftDoorPivot,
    rightDoorPivot,
    portalCurtain,
    thresholdGlow,
    doorLight,
  );

  // Door collider keeps player out until door opens (parked far away when open)
  const doorCollider: ColliderCircle = { x: 0, z: DOOR_Z + 0.45, radius: 1.55 };
  colliders.push(doorCollider);

  // =========================================================================
  // 2. Enclosed Castle Passageway (z = -42.65 to -47.2, width = 3.8m)
  // =========================================================================
  const passageWallMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0x9bb7dc,
    roughness: 0.72,
    metalness: 0.08,
  });
  const roomFloorMat = new THREE.MeshStandardMaterial({
    map: textures.giftFloorAlbedo,
    roughness: 0.34,
    metalness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const crimsonCarpetMat = new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    roughness: 0.78,
    metalness: 0.06,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x101c38,
    roughness: 0.75,
    metalness: 0.14,
  });
  materials.push(passageWallMat, roomFloorMat, crimsonCarpetMat, ceilingMat);

  const passWallGeo = new THREE.BoxGeometry(0.45, 4.6, 4.8);
  const passCeilGeo = new THREE.BoxGeometry(4.4, 0.35, 4.8);
  const passFloorGeo = new THREE.PlaneGeometry(3.9, 4.9);
  passFloorGeo.rotateX(-Math.PI / 2);
  const passCarpetGeo = new THREE.BoxGeometry(2.1, 0.03, 14.5);
  geometries.push(passWallGeo, passCeilGeo, passFloorGeo, passCarpetGeo);

  for (const side of [-1, 1]) {
    const pWall = new THREE.Mesh(passWallGeo, passageWallMat);
    pWall.position.set(side * 2.0, 2.3, -44.95);
    pWall.receiveShadow = true;
    secretGroup.add(pWall);
  }
  const passCeil = new THREE.Mesh(passCeilGeo, ceilingMat);
  passCeil.position.set(0, 4.55, -44.95);
  const passFloor = new THREE.Mesh(passFloorGeo, roomFloorMat);
  passFloor.position.set(0, 0.034, -44.95);
  const passCarpet = new THREE.Mesh(passCarpetGeo, crimsonCarpetMat);
  passCarpet.position.set(0, 0.048, -49.5);
  secretGroup.add(passCeil, passFloor, passCarpet);

  // =========================================================================
  // 3. Grand Enclosed Castle Gift Room (x in [-9.2, 9.2], z in [-47.2, -64.4])
  // =========================================================================
  const roomFloorGeo = new THREE.PlaneGeometry(18.6, 17.4);
  roomFloorGeo.rotateX(-Math.PI / 2);
  const roomCeilGeo = new THREE.BoxGeometry(19.0, 0.45, 17.8);
  const sideWallGeo = new THREE.BoxGeometry(0.55, 9.2, 17.6);
  const backWallGeo = new THREE.BoxGeometry(18.8, 9.2, 0.55);
  const frontWallWingGeo = new THREE.BoxGeometry(7.35, 9.2, 0.55);
  const frontHeaderGeo = new THREE.BoxGeometry(4.2, 4.6, 0.55);
  const pillarGeo = new THREE.CylinderGeometry(0.42, 0.5, 8.9, 12);
  const ceilBeamGeo = new THREE.BoxGeometry(18.4, 0.48, 0.46);
  const alcoveGlowGeo = new THREE.BoxGeometry(0.14, 3.6, 1.5);
  const alcoveTopGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.14, 14);
  alcoveTopGeo.rotateZ(Math.PI / 2);
  geometries.push(
    roomFloorGeo,
    roomCeilGeo,
    sideWallGeo,
    backWallGeo,
    frontWallWingGeo,
    frontHeaderGeo,
    pillarGeo,
    ceilBeamGeo,
    alcoveGlowGeo,
    alcoveTopGeo,
  );

  const windowWarmMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });
  materials.push(windowWarmMat);

  const roomFloor = new THREE.Mesh(roomFloorGeo, roomFloorMat);
  roomFloor.position.set(0, 0.036, -55.8);
  roomFloor.receiveShadow = true;

  const roomCeil = new THREE.Mesh(roomCeilGeo, ceilingMat);
  roomCeil.position.set(0, 9.15, -55.8);

  const leftRoomWall = new THREE.Mesh(sideWallGeo, passageWallMat);
  leftRoomWall.position.set(ROOM_MIN_X, 4.6, -55.8);
  const rightRoomWall = new THREE.Mesh(sideWallGeo, passageWallMat);
  rightRoomWall.position.set(ROOM_MAX_X, 4.6, -55.8);
  const backRoomWall = new THREE.Mesh(backWallGeo, passageWallMat);
  backRoomWall.position.set(0, 4.6, ROOM_BACK_Z);

  const frontLeftWing = new THREE.Mesh(frontWallWingGeo, passageWallMat);
  frontLeftWing.position.set(-5.55, 4.6, ROOM_FRONT_Z);
  const frontRightWing = new THREE.Mesh(frontWallWingGeo, passageWallMat);
  frontRightWing.position.set(5.55, 4.6, ROOM_FRONT_Z);
  const frontTopHeader = new THREE.Mesh(frontHeaderGeo, passageWallMat);
  frontTopHeader.position.set(0, 6.9, ROOM_FRONT_Z);

  secretGroup.add(
    roomFloor,
    roomCeil,
    leftRoomWall,
    rightRoomWall,
    backRoomWall,
    frontLeftWing,
    frontRightWing,
    frontTopHeader,
  );

  // Decorative Stone Columns, Vaulted Beams & Glowing Alcove Windows inside Room
  for (const pz of [-49.6, -55.8, -62.0]) {
    const beam = new THREE.Mesh(ceilBeamGeo, doorWoodMat);
    beam.position.set(0, 8.75, pz);
    secretGroup.add(beam);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, doorStoneMat);
      pillar.position.set(side * 8.65, 4.45, pz);
      secretGroup.add(pillar);
    }
  }
  for (const side of [-1, 1]) {
    for (const wz of [-52.7, -58.9]) {
      const aBody = new THREE.Mesh(alcoveGlowGeo, windowWarmMat);
      aBody.position.set(side * 8.88, 4.1, wz);
      const aTop = new THREE.Mesh(alcoveTopGeo, windowWarmMat);
      aTop.position.set(side * 8.88, 5.9, wz);
      secretGroup.add(aBody, aTop);
    }
  }

  // Suspended Gold & Crystal Chandelier above Giant Gift Box
  const chandGroup = new THREE.Group();
  chandGroup.position.set(0, 7.65, ROOM_CENTER_Z);
  const chandRodGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.8, 8);
  const chandRingGeo = new THREE.TorusGeometry(2.1, 0.09, 10, 28);
  chandRingGeo.rotateX(Math.PI / 2);
  const chandBulbGeo = new THREE.SphereGeometry(0.14, 10, 10);
  geometries.push(chandRodGeo, chandRingGeo, chandBulbGeo);

  const chandRod = new THREE.Mesh(chandRodGeo, goldMat);
  chandRod.position.y = 0.7;
  const chandRing = new THREE.Mesh(chandRingGeo, goldMat);
  chandGroup.add(chandRod, chandRing);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = new THREE.Mesh(chandBulbGeo, torchFlameMat);
    b.position.set(Math.cos(a) * 2.1, 0.14, Math.sin(a) * 2.1);
    chandGroup.add(b);
  }
  const chandelierLight = new THREE.PointLight(0xfef08a, 46, 24, 1.45);
  chandelierLight.position.set(0, -0.4, 0);
  chandGroup.add(chandelierLight);
  secretGroup.add(chandGroup);

  // Cozy Castle Hearth Fireplace on Back Wall (z = -63.8)
  const hearthGroup = new THREE.Group();
  hearthGroup.position.set(0, 0, -63.85);
  const hearthMantelGeo = new THREE.BoxGeometry(4.4, 3.0, 0.85);
  const hearthVoidGeo = new THREE.BoxGeometry(2.4, 1.85, 0.52);
  const hearthFlameGeo = new THREE.ConeGeometry(0.45, 1.15, 8);
  const hearthWreathGeo = new THREE.TorusGeometry(0.65, 0.14, 8, 18);
  const darkVoidMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x0f513d, roughness: 0.8 });
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 });
  geometries.push(hearthMantelGeo, hearthVoidGeo, hearthFlameGeo, hearthWreathGeo);
  materials.push(darkVoidMat, pineMat, fireMat);

  const mantel = new THREE.Mesh(hearthMantelGeo, doorStoneMat);
  mantel.position.y = 1.5;
  const voidBox = new THREE.Mesh(hearthVoidGeo, darkVoidMat);
  voidBox.position.set(0, 0.95, 0.22);
  const hFlame = new THREE.Mesh(hearthFlameGeo, fireMat);
  hFlame.position.set(0, 0.72, 0.28);
  const hWreath = new THREE.Mesh(hearthWreathGeo, pineMat);
  hWreath.position.set(0, 3.85, 0.45);
  const hearthLight = new THREE.PointLight(0xfb923c, 22, 14, 1.6);
  hearthLight.position.set(0, 1.4, 1.2);
  hearthGroup.add(mantel, voidBox, hFlame, hWreath, hearthLight);
  secretGroup.add(hearthGroup);

  // 4 Twinkling Corner Mini Christmas Trees in the Gift Room
  const miniConeGeoA = new THREE.ConeGeometry(1.15, 2.2, 12);
  const miniConeGeoB = new THREE.ConeGeometry(0.85, 1.8, 12);
  const miniTrunkGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.9, 8);
  const miniStarGeo = new THREE.OctahedronGeometry(0.24, 0);
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.9 });
  geometries.push(miniConeGeoA, miniConeGeoB, miniTrunkGeo, miniStarGeo);
  materials.push(barkMat);

  for (const [tx, tz] of [
    [-7.3, -49.0],
    [7.3, -49.0],
    [-7.3, -62.5],
    [7.3, -62.5],
  ]) {
    const mt = new THREE.Group();
    mt.position.set(tx, 0, tz);
    const mTrunk = new THREE.Mesh(miniTrunkGeo, barkMat);
    mTrunk.position.y = 0.45;
    const mLow = new THREE.Mesh(miniConeGeoA, pineMat);
    mLow.position.y = 1.6;
    const mTop = new THREE.Mesh(miniConeGeoB, pineMat);
    mTop.position.y = 2.8;
    const mStar = new THREE.Mesh(miniStarGeo, goldMat);
    mStar.position.y = 3.85;
    mt.add(mTrunk, mLow, mTop, mStar);
    secretGroup.add(mt);
  }

  // 36 Colorful Wrapped Gift Boxes Filling the Room
  const gBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const gRibAGeo = new THREE.BoxGeometry(1.04, 1.02, 0.16);
  const gRibBGeo = new THREE.BoxGeometry(0.16, 1.02, 1.04);
  geometries.push(gBoxGeo, gRibAGeo, gRibBGeo);

  const giftWrapColors = [0xe11d48, 0x059669, 0x2563eb, 0x7c3aed, 0xf59e0b, 0x0284c7];
  const giftMats = giftWrapColors.map((col) => {
    const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.36, metalness: 0.16 });
    materials.push(m);
    return m;
  });

  const giftPileSpots: [number, number, number, number][] = [];
  // Side wall gift stacks
  for (let i = 0; i < 10; i++) {
    const z = -48.8 - i * 1.45;
    giftPileSpots.push([-7.6 + (i % 2) * 0.85, 0, z, 0.72 + (i % 3) * 0.18]);
    giftPileSpots.push([7.6 - (i % 2) * 0.85, 0, z, 0.75 + ((i + 1) % 3) * 0.18]);
  }
  // Stacked upper layer gifts along walls
  for (let i = 0; i < 6; i++) {
    const z = -50.2 - i * 2.2;
    giftPileSpots.push([-7.55, 0.85, z, 0.55]);
    giftPileSpots.push([7.55, 0.85, z, 0.55]);
  }
  // Gifts ringing the central Giant Gift Dais
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.3;
    if (Math.abs(Math.sin(ang) - 1) < 0.15) continue; // Keep front carpet approach clear
    giftPileSpots.push([
      Math.cos(ang) * 3.25,
      0,
      ROOM_CENTER_Z + Math.sin(ang) * 3.25,
      0.68 + (i % 3) * 0.15,
    ]);
  }

  giftPileSpots.forEach(([gx, gy, gz, sc], idx) => {
    const g = new THREE.Group();
    const wMat = giftMats[idx % giftMats.length];
    const b = new THREE.Mesh(gBoxGeo, wMat);
    b.position.y = 0.5;
    const ra = new THREE.Mesh(gRibAGeo, goldMat);
    ra.position.y = 0.5;
    const rb = new THREE.Mesh(gRibBGeo, goldMat);
    rb.position.y = 0.5;
    g.add(b, ra, rb);
    g.scale.set(sc * 1.08, sc * 0.85, sc);
    g.position.set(gx, gy, gz);
    g.rotation.y = idx * 0.65;
    secretGroup.add(g);
  });

  // =========================================================================
  // 4. Giant Centerpiece Gift Box (0, 0.28, -56.0) + Animated Lid & Confetti
  // =========================================================================
  const daisGeo = new THREE.CylinderGeometry(2.65, 2.95, 0.28, 8);
  const daisTrimGeo = new THREE.TorusGeometry(2.7, 0.08, 8, 24);
  daisTrimGeo.rotateX(Math.PI / 2);
  const giantBaseGeo = new THREE.BoxGeometry(2.3, 1.55, 2.3);
  const giantBaseRibAGeo = new THREE.BoxGeometry(2.35, 1.57, 0.34);
  const giantBaseRibBGeo = new THREE.BoxGeometry(0.34, 1.57, 2.35);
  const giantCoreGeo = new THREE.BoxGeometry(1.9, 1.25, 1.9);
  const giantLidGeo = new THREE.BoxGeometry(2.48, 0.36, 2.48);
  const giantLidRibAGeo = new THREE.BoxGeometry(2.52, 0.39, 0.36);
  const giantLidRibBGeo = new THREE.BoxGeometry(0.36, 0.39, 2.52);
  const giantBowGeo = new THREE.TorusGeometry(0.38, 0.11, 10, 20);
  const giantHaloRingGeo = new THREE.RingGeometry(2.85, 3.08, 40);
  giantHaloRingGeo.rotateX(-Math.PI / 2);
  const starEmblemGeo = new THREE.ExtrudeGeometry(createStarShape(0.68, 0.28), {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
  });
  starEmblemGeo.center();

  geometries.push(
    daisGeo,
    daisTrimGeo,
    giantBaseGeo,
    giantBaseRibAGeo,
    giantBaseRibBGeo,
    giantCoreGeo,
    giantLidGeo,
    giantLidRibAGeo,
    giantLidRibBGeo,
    giantBowGeo,
    giantHaloRingGeo,
    starEmblemGeo,
  );

  const daisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.42,
  });
  const giantWrapMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.28,
  });
  const giantCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
  });
  const giantHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  materials.push(daisMat, giantWrapMat, giantCoreMat, giantHaloMat);

  const giantGroup = new THREE.Group();
  giantGroup.position.set(0, 0, ROOM_CENTER_Z);

  const daisMesh = new THREE.Mesh(daisGeo, daisMat);
  daisMesh.position.y = 0.14;
  const daisTrim = new THREE.Mesh(daisTrimGeo, goldMat);
  daisTrim.position.y = 0.28;
  const daisHalo = new THREE.Mesh(giantHaloRingGeo, giantHaloMat);
  daisHalo.position.y = 0.05;

  const boxGroup = new THREE.Group();
  boxGroup.position.y = 0.28;

  const giantBase = new THREE.Mesh(giantBaseGeo, giantWrapMat);
  giantBase.position.y = 0.775;
  const gRibA = new THREE.Mesh(giantBaseRibAGeo, goldMat);
  gRibA.position.y = 0.78;
  const gRibB = new THREE.Mesh(giantBaseRibBGeo, goldMat);
  gRibB.position.y = 0.78;
  const giantCore = new THREE.Mesh(giantCoreGeo, giantCoreMat);
  giantCore.position.y = 0.74;

  // Back-hinged Lid Pivot at y = 1.55, z = -1.18 so it opens backward smoothly!
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.55, -1.18);

  const giantLid = new THREE.Mesh(giantLidGeo, giantWrapMat);
  giantLid.position.set(0, 0.18, 1.18);
  const lidRibA = new THREE.Mesh(giantLidRibAGeo, goldMat);
  lidRibA.position.set(0, 0.18, 1.18);
  const lidRibB = new THREE.Mesh(giantLidRibBGeo, goldMat);
  lidRibB.position.set(0, 0.18, 1.18);
  const gBowL = new THREE.Mesh(giantBowGeo, goldMat);
  gBowL.position.set(-0.28, 0.48, 1.18);
  gBowL.rotation.set(0.75, 0.2, 0.75);
  const gBowR = new THREE.Mesh(giantBowGeo, goldMat);
  gBowR.position.set(0.28, 0.48, 1.18);
  gBowR.rotation.set(0.75, -0.2, -0.75);
  lidPivot.add(giantLid, lidRibA, lidRibB, gBowL, gBowR);

  const risingStar = new THREE.Mesh(starEmblemGeo, goldMat);
  risingStar.position.set(0, 1.2, 0);
  risingStar.visible = false;

  const giantInnerLight = new THREE.PointLight(0xfbbf24, 24, 16, 1.5);
  giantInnerLight.position.set(0, 2.35, 0);

  [giantBase, gRibA, gRibB, giantLid, lidRibA, lidRibB, gBowL, gBowR].forEach((m) => {
    m.userData = { interactiveType: 'giant-castle-gift' };
    interactiveObjects.push(m);
  });

  boxGroup.add(giantBase, gRibA, gRibB, giantCore, lidPivot, risingStar, giantInnerLight);
  giantGroup.add(daisMesh, daisTrim, daisHalo, boxGroup);
  secretGroup.add(giantGroup);

  // Collider around the Giant Gift Dais
  colliders.push({ x: 0, z: ROOM_CENTER_Z, radius: 2.65 });

  // Indoor Confetti & Sparkle Fountain (220 particles inside the Gift Room)
  const confettiCount = 220;
  const confettiPos = new Float32Array(confettiCount * 3);
  const confettiVel = new Float32Array(confettiCount * 3);
  const confettiCol = new Float32Array(confettiCount * 3);
  const confettiPalette = [0xfbbf24, 0xff5a5f, 0x7dd3fc, 0x34d399, 0xfef08a, 0xf472b6];
  const _cCol = new THREE.Color();
  for (let i = 0; i < confettiCount; i++) {
    _cCol.setHex(confettiPalette[i % confettiPalette.length]);
    confettiCol[i * 3] = _cCol.r;
    confettiCol[i * 3 + 1] = _cCol.g;
    confettiCol[i * 3 + 2] = _cCol.b;
  }
  const confettiGeo = new THREE.BufferGeometry();
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(confettiPos, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(confettiCol, 3));
  const confettiMat = new THREE.PointsMaterial({
    size: 0.28,
    map: textures.snowflakeSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(confettiGeo);
  materials.push(confettiMat);
  const confettiPoints = new THREE.Points(confettiGeo, confettiMat);
  confettiPoints.visible = false;
  confettiPoints.frustumCulled = false;
  secretGroup.add(confettiPoints);

  scene.add(secretGroup);

  // =========================================================================
  // State & Methods
  // =========================================================================
  let doorUnlocked = false;
  let doorOpen = false;
  let giantGiftOpened = false;
  let confettiActive = false;
  let confettiAge = 0;
  const _sparkOrigin = new THREE.Vector3();

  function setCollectedSlots(slots: boolean[]) {
    doorUnlocked = slots.length === 5 && slots.every(Boolean);
    redrawDoorLintel(slots);
  }

  function openDoor(): boolean {
    if (!doorUnlocked || doorOpen) return false;
    doorOpen = true;
    doorCollider.z = -200; // Clear doorway collision cleanly
    _sparkOrigin.set(0, 2.0, DOOR_Z + 0.6);
    spawnSparkleBurst(_sparkOrigin, 0xfbbf24);
    return true;
  }

  function launchConfettiBurst() {
    confettiActive = true;
    confettiAge = 0;
    confettiPoints.visible = true;
    confettiMat.opacity = 1;

    const attr = confettiGeo.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < confettiCount; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 1.4;
      arr[i * 3 + 1] = 1.9 + Math.random() * 0.4;
      arr[i * 3 + 2] = ROOM_CENTER_Z + (Math.random() - 0.5) * 1.4;

      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 4.2;
      confettiVel[i * 3] = Math.cos(ang) * spd;
      confettiVel[i * 3 + 1] = 3.2 + Math.random() * 4.4;
      confettiVel[i * 3 + 2] = Math.sin(ang) * spd;
    }
    attr.needsUpdate = true;
  }

  function openGiantGift(): boolean {
    if (giantGiftOpened) return false;
    giantGiftOpened = true;
    risingStar.visible = true;
    risingStar.position.set(0, 1.35, 0);
    _sparkOrigin.set(0, 2.3, ROOM_CENTER_Z);
    spawnSparkleBurst(_sparkOrigin, 0xfbbf24);
    launchConfettiBurst();
    return true;
  }

  function isPlayerInsideRoom(pos: THREE.Vector3): boolean {
    return pos.z < -45.5;
  }

  function isPlayerNearDoor(pos: THREE.Vector3): boolean {
    return pos.z >= -45.5 && Math.hypot(pos.x, pos.z - DOOR_Z) < 5.2;
  }

  function isPlayerNearGiantGift(pos: THREE.Vector3): boolean {
    return isPlayerInsideRoom(pos) && Math.hypot(pos.x, pos.z - ROOM_CENTER_Z) < 5.0;
  }

  function clampRoomAwarePosition(pos: THREE.Vector3, outdoorClamp: (p: THREE.Vector3) => void) {
    // Region A: Inside Castle Secret Gift Room
    if (pos.z <= -47.0) {
      // Allow stepping back south into the archway passage if centered
      if (pos.z > -47.5 && Math.abs(pos.x) <= 1.45) {
        pos.x = THREE.MathUtils.clamp(pos.x, -1.35, 1.35);
        return;
      }
      pos.x = THREE.MathUtils.clamp(pos.x, ROOM_MIN_X + 0.9, ROOM_MAX_X - 0.9);
      pos.z = THREE.MathUtils.clamp(pos.z, ROOM_BACK_Z + 1.15, ROOM_FRONT_Z - 0.55);
      return;
    }

    // Region B: Connecting Castle Passageway (only reachable when door is open)
    if (doorOpen && pos.z < -41.75) {
      if (Math.abs(pos.x) <= 1.75) {
        pos.x = THREE.MathUtils.clamp(pos.x, -1.35, 1.35);
        return;
      }
    }

    // Region C: Courtyard & Main Park
    outdoorClamp(pos);
  }

  function resetPuzzle() {
    doorUnlocked = false;
    doorOpen = false;
    giantGiftOpened = false;
    confettiActive = false;
    confettiPoints.visible = false;
    risingStar.visible = false;
    doorCollider.z = DOOR_Z + 0.45;
    redrawDoorLintel([false, false, false, false, false]);
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean) {
    const dt = Math.min(delta, 0.05);

    // Smoothly swing twin castle doors inward when opened
    const targetDoorAngle = doorOpen ? 1.82 : 0;
    leftDoorPivot.rotation.y = THREE.MathUtils.damp(leftDoorPivot.rotation.y, targetDoorAngle, 5.0, dt);
    rightDoorPivot.rotation.y = THREE.MathUtils.damp(rightDoorPivot.rotation.y, -targetDoorAngle, 5.0, dt);

    // Portal glow shimmer when unlocked
    const targetPortalOpacity = doorOpen ? 0.14 : doorUnlocked ? 0.32 : 0;
    portalGlowMat.opacity = THREE.MathUtils.damp(portalGlowMat.opacity, targetPortalOpacity, 4.5, dt);
    thresholdGlowMat.opacity = THREE.MathUtils.damp(
      thresholdGlowMat.opacity,
      doorUnlocked ? 0.78 : 0.2,
      4,
      dt,
    );
    doorLight.intensity = THREE.MathUtils.damp(doorLight.intensity, doorUnlocked ? 24 : 11, 4, dt);

    // Fireplace flicker
    if (!reducedMotion) {
      hFlame.scale.set(
        0.94 + Math.sin(elapsed * 14) * 0.08,
        0.9 + Math.cos(elapsed * 19) * 0.12,
        0.94 + Math.cos(elapsed * 12) * 0.08,
      );
      hearthLight.intensity = 20 + Math.sin(elapsed * 17) * 3.5;
    }

    // Giant Gift Box lid opening & rising star
    const targetLidRot = giantGiftOpened ? -1.92 : 0;
    lidPivot.rotation.x = THREE.MathUtils.damp(lidPivot.rotation.x, targetLidRot, 4.2, dt);

    if (giantGiftOpened) {
      const starBaseY = 2.65 + (reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.14);
      risingStar.position.y = THREE.MathUtils.damp(risingStar.position.y, starBaseY, 3.4, dt);
      if (!reducedMotion) {
        risingStar.rotation.y = elapsed * 1.1;
      }
      giantInnerLight.intensity = THREE.MathUtils.damp(giantInnerLight.intensity, 52, 4, dt);
      giantHaloMat.opacity = 0.85;
    } else {
      giantInnerLight.intensity = THREE.MathUtils.damp(giantInnerLight.intensity, 22, 4, dt);
      if (!reducedMotion) {
        daisHalo.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.04);
      }
    }

    // Indoor Confetti Fountain animation
    if (confettiActive) {
      confettiAge += dt;
      const attr = confettiGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < confettiCount; i++) {
        const idx = i * 3;
        confettiVel[idx + 1] -= 3.6 * dt; // Gentle gravity
        confettiVel[idx] *= 1 - 0.65 * dt; // Air drag
        confettiVel[idx + 2] *= 1 - 0.65 * dt;
        arr[idx] += confettiVel[idx] * dt;
        arr[idx + 1] += confettiVel[idx + 1] * dt;
        arr[idx + 2] += confettiVel[idx + 2] * dt;
        if (!reducedMotion) {
          arr[idx] += Math.sin(elapsed * 5 + i) * 0.35 * dt;
        }
        if (arr[idx + 1] < 0.15) {
          arr[idx + 1] = 0.15;
          confettiVel[idx + 1] = 0;
        }
      }
      attr.needsUpdate = true;

      if (confettiAge > 4.5) {
        confettiMat.opacity = Math.max(0, 1 - (confettiAge - 4.5) / 2.2);
        if (confettiMat.opacity <= 0.01) {
          confettiActive = false;
          confettiPoints.visible = false;
        }
      }
    }
  }

  function dispose() {
    lintelTex.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    setCollectedSlots,
    openDoor,
    openGiantGift,
    isDoorUnlocked: () => doorUnlocked,
    isDoorOpen: () => doorOpen,
    isGiantGiftOpened: () => giantGiftOpened,
    isPlayerInsideRoom,
    isPlayerNearDoor,
    isPlayerNearGiantGift,
    clampRoomAwarePosition,
    getDoorWorldPos: () => ({ x: 0, z: DOOR_Z + 1.3 }),
    getRoomEntryTarget: () => ({ x: 0, z: -49.5, lookX: 0, lookZ: ROOM_CENTER_Z }),
    getCourtyardExitTarget: () => ({ x: 0, z: -40.8, lookX: 0, lookZ: -34.7 }),
    resetPuzzle,
    update,
    dispose,
  };
}
