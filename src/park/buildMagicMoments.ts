import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ColliderCircle, ParkGreeting } from './types';

export interface MagicMomentsHandle {
  setGreeting: (greeting: ParkGreeting | null) => void;
  releaseWishLantern: (origin: THREE.Vector3, forward: THREE.Vector3) => THREE.Vector3;
  triggerSantaDrop: (santaWorldPos: THREE.Vector3, playerPos: THREE.Vector3) => boolean;
  collectSantaDrop: () => { pos: THREE.Vector3; message: string } | null;
  checkSantaDropProximity: (playerPos: THREE.Vector3) => { pos: THREE.Vector3; message: string } | null;
  hasActiveSantaDrop: () => boolean;
  getSantaDropRadarState: (out: { active: boolean; x: number; z: number }) => void;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

const BONUS_DROP_MESSAGES = [
  'Santa Air Drop: Warm holiday wishes & extra park sparkles!',
  'Santa Air Drop: A parcel of winter cheer landed right for you!',
  'Santa Air Drop: Golden sleigh blessings from above the pines!',
  'Santa Air Drop: Cozy cocoa luck & starry night magic unlocked!',
  'Santa Air Drop: Express cheer delivered straight from Santa’s sleigh!',
];

const SAFE_DROP_SPOTS: [number, number][] = [
  [-5.2, 10.5],
  [5.5, 8.8],
  [-5.0, -9.8],
  [5.2, -10.0],
  [9.8, 4.2],
  [-9.5, 1.8],
];

export function buildMagicMoments(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  maxAnisotropy: number,
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): MagicMomentsHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // =========================================================================
  // 1. Custom 3D Greeting Banner Archway (South Promenade: z = 9.8)
  // =========================================================================
  const bannerCanvas = document.createElement('canvas');
  bannerCanvas.width = 768;
  bannerCanvas.height = 240;
  const bCtx = bannerCanvas.getContext('2d')!;
  const bannerTex = new THREE.CanvasTexture(bannerCanvas);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.anisotropy = maxAnisotropy;

  function redrawGreetingBanner(greeting: ParkGreeting | null) {
    const rec = greeting?.recipient.trim() || '';
    const snd = greeting?.sender.trim() || '';
    const note = greeting?.note?.trim() || '';

    const bgGrad = bCtx.createLinearGradient(0, 0, 768, 240);
    bgGrad.addColorStop(0, '#09142c');
    bgGrad.addColorStop(0.5, '#13244a');
    bgGrad.addColorStop(1, '#09142c');
    bCtx.fillStyle = bgGrad;
    bCtx.fillRect(0, 0, 768, 240);

    // Ornate double gold border
    bCtx.strokeStyle = '#fbbf24';
    bCtx.lineWidth = 8;
    bCtx.strokeRect(10, 10, 748, 220);
    bCtx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    bCtx.lineWidth = 2;
    bCtx.strokeRect(22, 22, 724, 196);

    // Corner holly dots
    for (const [cx, cy] of [
      [42, 42],
      [726, 42],
      [42, 198],
      [726, 198],
    ]) {
      bCtx.fillStyle = '#34d399';
      bCtx.beginPath();
      bCtx.arc(cx, cy, 8, 0, Math.PI * 2);
      bCtx.fill();
      bCtx.fillStyle = '#ff5a5f';
      bCtx.beginPath();
      bCtx.arc(cx + 6, cy + 4, 4.5, 0, Math.PI * 2);
      bCtx.fill();
    }

    const headline = rec ? `Merry Christmas, ${rec}!` : 'Merry Christmas!';
    bCtx.fillStyle = '#f8fafc';
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    const fontSize = headline.length > 26 ? 32 : headline.length > 20 ? 38 : 44;
    bCtx.font = `bold ${fontSize}px Georgia, serif`;
    bCtx.fillText(headline, 384, note ? 78 : snd ? 96 : 120, 680);

    if (note) {
      const clipped = note.length > 56 ? `${note.slice(0, 53)}...` : note;
      bCtx.fillStyle = '#e0f2fe';
      bCtx.font = 'italic 20px "Plus Jakarta Sans", sans-serif';
      bCtx.fillText(`"${clipped}"`, 384, snd ? 132 : 148, 660);
    }

    if (snd) {
      bCtx.fillStyle = '#fde68a';
      bCtx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      bCtx.fillText(`With warm wishes from ${snd}`, 384, note ? 178 : 162, 660);
    }

    bannerTex.needsUpdate = true;
  }

  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(0, 0, 9.8);
  bannerGroup.visible = false;

  const bPoleMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.35,
    metalness: 0.85,
  });
  const bGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
  });
  const bPanelMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    emissive: 0x1e3a8a,
    emissiveMap: bannerTex,
    emissiveIntensity: 0.55,
    roughness: 0.32,
  });
  const bBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  materials.push(bPoleMat, bGoldMat, bPanelMat, bBulbMat);

  const bPoleGeo = new THREE.CylinderGeometry(0.09, 0.13, 4.65, 10);
  const bFinialGeo = new THREE.SphereGeometry(0.16, 10, 10);
  const bFrameGeo = new THREE.BoxGeometry(4.15, 1.38, 0.12);
  const bFaceGeo = new THREE.PlaneGeometry(3.96, 1.24);
  const bBulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  geometries.push(bPoleGeo, bFinialGeo, bFrameGeo, bFaceGeo, bBulbGeo);

  for (const px of [-2.35, 2.35]) {
    const pole = new THREE.Mesh(bPoleGeo, bPoleMat);
    pole.position.set(px, 2.325, 0);
    pole.castShadow = true;
    const finial = new THREE.Mesh(bFinialGeo, bGoldMat);
    finial.position.set(px, 4.72, 0);
    bannerGroup.add(pole, finial);
  }
  colliders.push({ x: -2.35, z: 9.8, radius: 0.38 });
  colliders.push({ x: 2.35, z: 9.8, radius: 0.38 });

  const bannerSwingPivot = new THREE.Group();
  bannerSwingPivot.position.set(0, 4.5, 0);

  const frameMesh = new THREE.Mesh(bFrameGeo, bGoldMat);
  frameMesh.position.y = -0.62;
  const frontFace = new THREE.Mesh(bFaceGeo, bPanelMat);
  frontFace.position.set(0, -0.62, 0.068);
  const backFace = new THREE.Mesh(bFaceGeo, bPanelMat);
  backFace.position.set(0, -0.62, -0.068);
  backFace.rotation.y = Math.PI;
  bannerSwingPivot.add(frameMesh, frontFace, backFace);

  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(bBulbGeo, bBulbMat);
    bulb.position.set(i * 0.45, 0.12, 0);
    bannerSwingPivot.add(bulb);
  }

  const bannerLight = new THREE.PointLight(0xfbbf24, 14, 10, 1.8);
  bannerLight.position.set(0, 3.85, 0.85);
  bannerGroup.add(bannerSwingPivot, bannerLight);
  scene.add(bannerGroup);

  function setGreeting(greeting: ParkGreeting | null) {
    if (
      !greeting ||
      (!greeting.recipient.trim() && !greeting.sender.trim() && !(greeting.note || '').trim())
    ) {
      bannerGroup.visible = false;
      return;
    }
    redrawGreetingBanner(greeting);
    bannerGroup.visible = true;
  }

  // =========================================================================
  // 2. Pooled Wish Sky Lantern System (12 Warm Floating Paper Lanterns)
  // =========================================================================
  const lanternBodyGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.48, 8, 1, true);
  const lanternCapGeo = new THREE.CircleGeometry(0.24, 8);
  lanternCapGeo.rotateX(-Math.PI / 2);
  const lanternRimGeo = new THREE.TorusGeometry(0.16, 0.018, 6, 16);
  lanternRimGeo.rotateX(Math.PI / 2);
  const lanternFlameGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const lanternHaloGeo = new THREE.PlaneGeometry(1.1, 1.1);
  geometries.push(lanternBodyGeo, lanternCapGeo, lanternRimGeo, lanternFlameGeo, lanternHaloGeo);

  interface LanternSlot {
    active: boolean;
    age: number;
    lifetime: number;
    phase: number;
    driftX: number;
    driftZ: number;
    group: THREE.Group;
    paperMat: THREE.MeshStandardMaterial;
    haloMat: THREE.MeshBasicMaterial;
    flameMat: THREE.MeshBasicMaterial;
  }

  const lanternPool: LanternSlot[] = [];
  const lanternColors = [0xf59e0b, 0xff7849, 0xfbbf24, 0xef4444];
  for (let i = 0; i < 12; i++) {
    const col = lanternColors[i % lanternColors.length];
    const paperMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.95,
      roughness: 0.65,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 1,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      map: textures.snowflakeSprite,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materials.push(paperMat, flameMat, haloMat);

    const grp = new THREE.Group();
    grp.visible = false;

    const body = new THREE.Mesh(lanternBodyGeo, paperMat);
    const cap = new THREE.Mesh(lanternCapGeo, paperMat);
    cap.position.y = 0.24;
    const rim = new THREE.Mesh(lanternRimGeo, bGoldMat);
    rim.position.y = -0.24;
    const flame = new THREE.Mesh(lanternFlameGeo, flameMat);
    flame.position.y = -0.14;
    const halo = new THREE.Mesh(lanternHaloGeo, haloMat);
    halo.position.y = 0.02;

    grp.add(body, cap, rim, flame, halo);
    scene.add(grp);

    lanternPool.push({
      active: false,
      age: 0,
      lifetime: 26,
      phase: i * 1.1,
      driftX: 0,
      driftZ: 0,
      group: grp,
      paperMat,
      haloMat,
      flameMat,
    });
  }

  let nextLanternSlot = 0;
  function releaseWishLantern(origin: THREE.Vector3, forward: THREE.Vector3): THREE.Vector3 {
    const slot = lanternPool[nextLanternSlot];
    nextLanternSlot = (nextLanternSlot + 1) % lanternPool.length;

    slot.active = true;
    slot.age = 0;
    slot.lifetime = 25 + Math.random() * 5;
    slot.phase = Math.random() * Math.PI * 2;
    slot.driftX = (Math.random() - 0.5) * 0.24;
    slot.driftZ = (Math.random() - 0.5) * 0.24;

    const spawnX = origin.x + forward.x * 3.0;
    const spawnZ = origin.z + forward.z * 3.0;
    slot.group.position.set(spawnX, 1.55, spawnZ);
    slot.group.visible = true;
    slot.paperMat.opacity = 0.92;
    slot.flameMat.opacity = 1;
    slot.haloMat.opacity = 0.5;

    const posClone = slot.group.position.clone();
    spawnSparkleBurst(posClone, 0xfbbf24);
    return posClone;
  }

  // =========================================================================
  // 3. Santa's Occasional Parachute Gift Drop
  // =========================================================================
  const dropRoot = new THREE.Group();
  dropRoot.visible = false;

  const dropBoxMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.35,
  });
  const dropRibMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.38,
    roughness: 0.2,
    metalness: 0.88,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    map: textures.awningAlbedo,
    roughness: 0.62,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const cordMat = new THREE.LineBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.85,
  });
  const dropBeaconMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  materials.push(dropBoxMat, dropRibMat, canopyMat, cordMat, dropBeaconMat);

  const dBoxGeo = new THREE.BoxGeometry(0.68, 0.58, 0.68);
  const dRibAGeo = new THREE.BoxGeometry(0.73, 0.61, 0.14);
  const dRibBGeo = new THREE.BoxGeometry(0.14, 0.61, 0.73);
  const dCanopyGeo = new THREE.SphereGeometry(0.95, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const dBeaconGeo = new THREE.RingGeometry(0.45, 0.68, 24);
  dBeaconGeo.rotateX(-Math.PI / 2);

  const cordPts = [
    new THREE.Vector3(-0.28, 0.28, -0.28),
    new THREE.Vector3(-0.78, 1.55, -0.52),
    new THREE.Vector3(0.28, 0.28, -0.28),
    new THREE.Vector3(0.78, 1.55, -0.52),
    new THREE.Vector3(-0.28, 0.28, 0.28),
    new THREE.Vector3(-0.78, 1.55, 0.52),
    new THREE.Vector3(0.28, 0.28, 0.28),
    new THREE.Vector3(0.78, 1.55, 0.52),
  ];
  const cordGeo = new THREE.BufferGeometry().setFromPoints(cordPts);
  geometries.push(dBoxGeo, dRibAGeo, dRibBGeo, dCanopyGeo, dBeaconGeo, cordGeo);

  const dropGiftGroup = new THREE.Group();
  const dBox = new THREE.Mesh(dBoxGeo, dropBoxMat);
  dBox.position.y = 0.29;
  dBox.castShadow = true;
  const dRibA = new THREE.Mesh(dRibAGeo, dropRibMat);
  dRibA.position.y = 0.29;
  const dRibB = new THREE.Mesh(dRibBGeo, dropRibMat);
  dRibB.position.y = 0.29;

  for (const m of [dBox, dRibA, dRibB]) {
    m.userData = { interactiveType: 'santa-drop' };
    interactiveObjects.push(m);
  }
  dropGiftGroup.add(dBox, dRibA, dRibB);

  const chuteGroup = new THREE.Group();
  const canopyMesh = new THREE.Mesh(dCanopyGeo, canopyMat);
  canopyMesh.position.y = 1.45;
  const cordsMesh = new THREE.LineSegments(cordGeo, cordMat);
  chuteGroup.add(canopyMesh, cordsMesh);

  const beaconRing = new THREE.Mesh(dBeaconGeo, dropBeaconMat);
  beaconRing.position.y = 0.04;
  beaconRing.visible = false;

  const dropLight = new THREE.PointLight(0xfbbf24, 14, 9, 1.8);
  dropLight.position.y = 0.7;

  dropRoot.add(dropGiftGroup, chuteGroup, beaconRing, dropLight);
  scene.add(dropRoot);

  // Parachute Descent Stardust Trail
  const dTrailCount = 26;
  const dTrailPos = new Float32Array(dTrailCount * 3);
  const dTrailGeo = new THREE.BufferGeometry();
  dTrailGeo.setAttribute('position', new THREE.BufferAttribute(dTrailPos, 3));
  const dTrailMat = new THREE.PointsMaterial({
    size: 0.34,
    color: 0xfef08a,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(dTrailGeo);
  materials.push(dTrailMat);
  const dTrailPoints = new THREE.Points(dTrailGeo, dTrailMat);
  dTrailPoints.visible = false;
  dTrailPoints.frustumCulled = false;
  scene.add(dTrailPoints);

  let dropActive = false;
  let dropLanded = false;
  let dropTimer = 0;
  const dropDuration = 6.5;
  let dropSpotIndex = 0;
  let dropMessageIndex = 0;
  const dropStartPos = new THREE.Vector3();
  const dropTargetPos = new THREE.Vector3();
  let dropTrailTimer = 0;

  function triggerSantaDrop(santaWorldPos: THREE.Vector3, playerPos: THREE.Vector3): boolean {
    if (dropActive) return false;

    // Choose a safe spot nicely visible near the player (or cycle safely)
    let bestIdx = dropSpotIndex % SAFE_DROP_SPOTS.length;
    let bestScore = Infinity;
    for (let i = 0; i < SAFE_DROP_SPOTS.length; i++) {
      const [sx, sz] = SAFE_DROP_SPOTS[i];
      const d = Math.hypot(sx - playerPos.x, sz - playerPos.z);
      const score = Math.abs(d - 9.0) + (i === dropSpotIndex % SAFE_DROP_SPOTS.length ? 3 : 0);
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    dropSpotIndex = (bestIdx + 1) % SAFE_DROP_SPOTS.length;

    const [tx, tz] = SAFE_DROP_SPOTS[bestIdx];
    dropStartPos.set(santaWorldPos.x, Math.max(15.5, santaWorldPos.y), santaWorldPos.z);
    dropTargetPos.set(tx, 0.14, tz);

    dropActive = true;
    dropLanded = false;
    dropTimer = 0;
    dropRoot.position.copy(dropStartPos);
    dropRoot.visible = true;
    chuteGroup.visible = true;
    chuteGroup.scale.setScalar(1);
    canopyMat.opacity = 0.95;
    cordMat.opacity = 0.85;
    beaconRing.visible = false;

    const attr = dTrailGeo.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < dTrailCount; i++) {
      arr[i * 3] = dropStartPos.x;
      arr[i * 3 + 1] = dropStartPos.y + 0.5;
      arr[i * 3 + 2] = dropStartPos.z;
    }
    attr.needsUpdate = true;
    dTrailPoints.visible = true;
    return true;
  }

  function collectSantaDrop(): { pos: THREE.Vector3; message: string } | null {
    if (!dropActive) return null;
    dropActive = false;
    dropLanded = false;
    dropRoot.visible = false;
    dTrailPoints.visible = false;
    const pos = dropRoot.position.clone();
    pos.y += 0.4;
    spawnSparkleBurst(pos, 0xff5a5f);
    const message = BONUS_DROP_MESSAGES[dropMessageIndex % BONUS_DROP_MESSAGES.length];
    dropMessageIndex += 1;
    return { pos, message };
  }

  function checkSantaDropProximity(
    playerPos: THREE.Vector3,
  ): { pos: THREE.Vector3; message: string } | null {
    if (!dropActive || !dropLanded) return null;
    const dist = Math.hypot(
      playerPos.x - dropRoot.position.x,
      playerPos.z - dropRoot.position.z,
    );
    if (dist < 2.25) {
      return collectSantaDrop();
    }
    return null;
  }

  function hasActiveSantaDrop(): boolean {
    return dropActive;
  }

  function getSantaDropRadarState(out: { active: boolean; x: number; z: number }) {
    out.active = dropActive;
    out.x = dropRoot.position.x;
    out.z = dropRoot.position.z;
  }

  // =========================================================================
  // Update Loop (Zero GC)
  // =========================================================================
  function update(elapsed: number, delta: number, reducedMotion: boolean) {
    const dt = Math.min(delta, 0.05);

    // 1. Greeting Banner gentle breeze sway
    if (bannerGroup.visible && !reducedMotion) {
      bannerSwingPivot.rotation.x = Math.sin(elapsed * 1.15) * 0.032;
    }

    // 2. Wish Sky Lanterns ascent & gentle sway
    for (const slot of lanternPool) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age >= slot.lifetime) {
        slot.active = false;
        slot.group.visible = false;
        continue;
      }

      const riseSpeed = reducedMotion ? 0.55 : 0.95;
      slot.group.position.y += riseSpeed * dt;
      if (!reducedMotion) {
        slot.group.position.x +=
          (slot.driftX + Math.sin(elapsed * 0.8 + slot.phase) * 0.14) * dt;
        slot.group.position.z +=
          (slot.driftZ + Math.cos(elapsed * 0.7 + slot.phase) * 0.14) * dt;
        slot.group.rotation.y += dt * 0.35;
        slot.group.rotation.z = Math.sin(elapsed * 1.4 + slot.phase) * 0.05;
      }

      const lifeT = slot.age / slot.lifetime;
      const fade = lifeT > 0.75 ? Math.max(0, 1 - (lifeT - 0.75) / 0.25) : 1;
      slot.paperMat.opacity = 0.92 * fade;
      slot.flameMat.opacity = fade;
      slot.haloMat.opacity = 0.48 * fade;
    }

    // 3. Santa Parachute Drop descent & landed beacon
    if (dropActive) {
      if (!dropLanded) {
        dropTimer += dt;
        const t = Math.min(1, dropTimer / dropDuration);
        // Smooth ease-out curve
        const ease = 1 - Math.pow(1 - t, 2.1);
        dropRoot.position.lerpVectors(dropStartPos, dropTargetPos, ease);

        if (!reducedMotion) {
          dropRoot.position.x += Math.sin(elapsed * 2.4) * (1 - t) * 0.45;
          dropGiftGroup.rotation.z = Math.sin(elapsed * 2.4) * (1 - t) * 0.14;
          dropGiftGroup.rotation.y += dt * 0.9;
        }

        // Update glow trail
        dropTrailTimer += dt;
        if (dropTrailTimer >= 0.06) {
          dropTrailTimer = 0;
          const attr = dTrailGeo.attributes.position as THREE.BufferAttribute;
          const arr = attr.array as Float32Array;
          for (let i = dTrailCount - 1; i > 0; i--) {
            arr[i * 3] = arr[(i - 1) * 3];
            arr[i * 3 + 1] = arr[(i - 1) * 3 + 1];
            arr[i * 3 + 2] = arr[(i - 1) * 3 + 2];
          }
          arr[0] = dropRoot.position.x;
          arr[1] = dropRoot.position.y + 0.65;
          arr[2] = dropRoot.position.z;
          attr.needsUpdate = true;
        }

        if (t >= 1) {
          dropLanded = true;
          dropRoot.position.copy(dropTargetPos);
          dropGiftGroup.rotation.z = 0;
          dTrailPoints.visible = false;
          beaconRing.visible = true;
        }
      } else {
        // Fold away parachute once landed & pulse gentle beacon
        if (chuteGroup.visible) {
          canopyMat.opacity = Math.max(0, canopyMat.opacity - dt * 1.4);
          cordMat.opacity = canopyMat.opacity * 0.85;
          chuteGroup.scale.y = Math.max(0.15, chuteGroup.scale.y - dt * 1.2);
          if (canopyMat.opacity <= 0.01) {
            chuteGroup.visible = false;
          }
        }
        if (!reducedMotion) {
          dropGiftGroup.position.y = Math.sin(elapsed * 2.8) * 0.08;
          dropGiftGroup.rotation.y += dt * 0.85;
          beaconRing.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.12);
        }
      }
    }
  }

  function dispose() {
    bannerTex.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    setGreeting,
    releaseWishLantern,
    triggerSantaDrop,
    collectSantaDrop,
    checkSantaDropProximity,
    hasActiveSantaDrop,
    getSantaDropRadarState,
    update,
    dispose,
  };
}
