import * as THREE from 'three';
import type { SceneType } from '../types/surprise';

export interface SceneBuildResult {
  rootGroup: THREE.Group;
  hitProxy: THREE.Mesh;
  update: (elapsed: number, delta: number, revealTarget: number) => void;
  dispose: () => void;
}

export function createSnowflakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 250, 240, 1)');
  grad.addColorStop(0.45, 'rgba(255, 244, 214, 0.72)');
  grad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(2, 10, 7, 0.78)');
  grad.addColorStop(0.5, 'rgba(2, 10, 7, 0.35)');
  grad.addColorStop(1, 'rgba(2, 10, 7, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMaterials(isSoftwareGl: boolean) {
  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.94,
    roughness: 0.18,
    anisotropy: 0.7,
    clearcoat: 0.35,
  });

  const warmGoldEmissive = new THREE.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xffb830,
    emissiveIntensity: 1.6,
    metalness: 0.5,
    roughness: 0.25,
  });

  const crimsonVelvet = new THREE.MeshPhysicalMaterial({
    color: 0x8f1626,
    roughness: 0.85,
    metalness: 0.05,
    sheen: 0.9,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffb5a7),
  });

  const crimsonGloss = new THREE.MeshPhysicalMaterial({
    color: 0xb01b2e,
    roughness: 0.16,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const emeraldGloss = new THREE.MeshPhysicalMaterial({
    color: 0x0f5c43,
    roughness: 0.16,
    metalness: 0.55,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const pineNeedles = new THREE.MeshStandardMaterial({
    color: 0x0c4430,
    roughness: 0.84,
    metalness: 0.04,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5ef,
    roughness: 0.78,
    metalness: 0.02,
  });

  const darkWalnut = new THREE.MeshStandardMaterial({
    color: 0x2c1810,
    roughness: 0.48,
    metalness: 0.08,
  });

  const glassDome = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.0,
    roughness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.92,
    transparent: true,
    opacity: isSoftwareGl ? 0.26 : 1.0,
    ior: 1.5,
    thickness: 0.6,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });

  return {
    gold,
    warmGoldEmissive,
    crimsonVelvet,
    crimsonGloss,
    emeraldGloss,
    pineNeedles,
    snowMat,
    darkWalnut,
    glassDome,
  };
}

function createStarShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const outer = 0.28;
  const inner = 0.12;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function buildFestiveSceneModel(
  sceneType: SceneType,
  isSoftwareGl: boolean,
): SceneBuildResult {
  const mats = createMaterials(isSoftwareGl);
  const rootGroup = new THREE.Group();
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = Object.values(mats);

  let revealCurrent = 0;

  if (sceneType === 'tree') {
    // 1. Velvet tree skirt (Lathe)
    const skirtGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0.04),
        new THREE.Vector2(0.95, 0.03),
        new THREE.Vector2(1.18, 0.0),
        new THREE.Vector2(0.01, 0.0),
      ],
      36,
    );
    disposableGeos.push(skirtGeo);
    const skirt = new THREE.Mesh(skirtGeo, mats.crimsonVelvet);
    skirt.receiveShadow = true;
    rootGroup.add(skirt);

    // Gold trim ring on skirt
    const trimGeo = new THREE.TorusGeometry(1.17, 0.025, 12, 48);
    trimGeo.rotateX(Math.PI / 2);
    disposableGeos.push(trimGeo);
    const trim = new THREE.Mesh(trimGeo, mats.gold);
    trim.position.y = 0.02;
    rootGroup.add(trim);

    // 2. Turned wood trunk
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.65, 20);
    disposableGeos.push(trunkGeo);
    const trunk = new THREE.Mesh(trunkGeo, mats.darkWalnut);
    trunk.position.y = 0.34;
    trunk.castShadow = true;
    rootGroup.add(trunk);

    // 3. Four overlapping pine bough tiers
    const tierConfigs = [
      { radius: 1.05, height: 1.05, y: 1.02 },
      { radius: 0.84, height: 0.92, y: 1.54 },
      { radius: 0.62, height: 0.78, y: 2.02 },
      { radius: 0.38, height: 0.62, y: 2.44 },
    ];
    tierConfigs.forEach((cfg) => {
      const coneGeo = new THREE.ConeGeometry(cfg.radius, cfg.height, 28, 2);
      disposableGeos.push(coneGeo);
      const cone = new THREE.Mesh(coneGeo, mats.pineNeedles);
      cone.position.y = cfg.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      rootGroup.add(cone);
    });

    // 4. Helical gold garland ribbon (TubeGeometry)
    const helixPts: THREE.Vector3[] = [];
    const turns = 3.2;
    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI * 2 * turns;
      const r = THREE.MathUtils.lerp(1.03, 0.18, t);
      const y = THREE.MathUtils.lerp(0.62, 2.55, t);
      helixPts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const garlandCurve = new THREE.CatmullRomCurve3(helixPts);
    const garlandGeo = new THREE.TubeGeometry(garlandCurve, 90, 0.024, 8, false);
    disposableGeos.push(garlandGeo);
    const garland = new THREE.Mesh(garlandGeo, mats.gold);
    rootGroup.add(garland);

    // 5. Ornaments (InstancedMesh for crimson, gold, emerald baubles)
    const baubleGeo = new THREE.SphereGeometry(0.075, 18, 18);
    disposableGeos.push(baubleGeo);
    const dummy = new THREE.Object3D();
    const baubleColors = [0xb01b2e, 0xd4af37, 0x166e50];
    const baubleMats = baubleColors.map(
      (hex) =>
        new THREE.MeshPhysicalMaterial({
          color: hex,
          metalness: 0.65,
          roughness: 0.16,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
        }),
    );
    disposableMats.push(...baubleMats);

    const baubleCount = 18;
    for (let i = 0; i < baubleCount; i++) {
      const t = (i + 0.5) / baubleCount;
      const angle = i * 2.39996; // Golden angle distribution
      const r = THREE.MathUtils.lerp(0.95, 0.25, t * 0.92);
      const y = THREE.MathUtils.lerp(0.72, 2.42, t * 0.92);
      const b = new THREE.Mesh(baubleGeo, baubleMats[i % baubleMats.length]);
      b.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      b.scale.setScalar(0.85 + (i % 3) * 0.14);
      b.castShadow = true;
      rootGroup.add(b);
    }

    // 6. Twinkling fairy light bulbs
    const bulbGeo = new THREE.SphereGeometry(0.032, 10, 10);
    disposableGeos.push(bulbGeo);
    const bulbMeshes: THREE.Mesh[] = [];
    const bulbMats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 24; i++) {
      const t = (i + 0.3) / 24;
      const angle = i * 1.9 + 0.6;
      const r = THREE.MathUtils.lerp(0.99, 0.21, t * 0.92);
      const y = THREE.MathUtils.lerp(0.68, 2.48, t * 0.92);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xfff0c2,
        emissive: 0xffc64b,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      });
      bulbMats.push(bMat);
      disposableMats.push(bMat);
      const bulb = new THREE.Mesh(bulbGeo, bMat);
      bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      bulbMeshes.push(bulb);
      rootGroup.add(bulb);
    }

    // 7. Mini gift boxes nested around the tree skirt
    const miniGiftGeo = new THREE.BoxGeometry(0.32, 0.24, 0.32);
    disposableGeos.push(miniGiftGeo);
    const miniPositions = [
      [0.65, 0.14, 0.55, 0.3],
      [-0.72, 0.14, 0.38, -0.5],
      [0.18, 0.14, -0.76, 0.8],
    ];
    miniPositions.forEach(([x, y, z, rot], idx) => {
      const g = new THREE.Mesh(
        miniGiftGeo,
        idx % 2 === 0 ? mats.crimsonGloss : mats.gold,
      );
      g.position.set(x, y, z);
      g.rotation.y = rot;
      g.castShadow = true;
      rootGroup.add(g);
    });

    // 8. Beveled 5-point Champagne Gold Star topper
    const starShape = createStarShape();
    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    starGeo.center();
    disposableGeos.push(starGeo);
    const starMesh = new THREE.Mesh(starGeo, mats.warmGoldEmissive);
    starMesh.position.set(0, 2.86, 0);
    rootGroup.add(starMesh);

    const starGlow = new THREE.PointLight(0xffd275, 1.8, 5, 2);
    starGlow.position.set(0, 2.86, 0);
    rootGroup.add(starGlow);

    // Hit proxy covering tree silhouette
    const hitGeo = new THREE.CylinderGeometry(0.45, 1.2, 3.0, 12);
    disposableGeos.push(hitGeo);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    disposableMats.push(hitMat);
    const hitProxy = new THREE.Mesh(hitGeo, hitMat);
    hitProxy.position.y = 1.5;
    hitProxy.layers.set(1);
    rootGroup.add(hitProxy);

    // Keep unused dummy variable satisfied cleanly
    void dummy;

    return {
      rootGroup,
      hitProxy,
      update: (elapsed, delta, revealTarget) => {
        revealCurrent = THREE.MathUtils.damp(revealCurrent, revealTarget, 5.5, delta);
        starMesh.rotation.y = elapsed * 0.9 + revealCurrent * Math.PI * 1.5;
        starMesh.position.y = 2.86 + Math.sin(elapsed * 2.2) * 0.03 + revealCurrent * 0.14;
        starGlow.intensity = 1.6 + Math.sin(elapsed * 3.1) * 0.35 + revealCurrent * 2.2;
        mats.warmGoldEmissive.emissiveIntensity = 1.4 + revealCurrent * 1.4;

        bulbMats.forEach((m, idx) => {
          const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + idx * 0.7);
          m.emissiveIntensity = 0.7 + wave * 1.5 + revealCurrent * 1.2;
        });

        rootGroup.rotation.y = Math.sin(elapsed * 0.25) * 0.08 + revealCurrent * 0.35;
      },
      dispose: () => {
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      },
    };
  }

  if (sceneType === 'gift') {
    const giftGroup = new THREE.Group();
    rootGroup.add(giftGroup);

    // 1. Box body (crimson velvet)
    const bodyGeo = new THREE.BoxGeometry(1.36, 1.02, 1.36);
    disposableGeos.push(bodyGeo);
    const body = new THREE.Mesh(bodyGeo, mats.crimsonVelvet);
    body.position.y = 0.51;
    body.castShadow = true;
    body.receiveShadow = true;
    giftGroup.add(body);

    // 2. Gold vertical cross ribbons on body
    const ribbonV1Geo = new THREE.BoxGeometry(1.4, 1.03, 0.24);
    const ribbonV2Geo = new THREE.BoxGeometry(0.24, 1.03, 1.4);
    disposableGeos.push(ribbonV1Geo, ribbonV2Geo);
    const r1 = new THREE.Mesh(ribbonV1Geo, mats.gold);
    r1.position.y = 0.51;
    const r2 = new THREE.Mesh(ribbonV2Geo, mats.gold);
    r2.position.y = 0.51;
    giftGroup.add(r1, r2);

    // 3. Inner golden glow core (revealed when lid opens)
    const coreGeo = new THREE.SphereGeometry(0.32, 24, 24);
    disposableGeos.push(coreGeo);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffe8a3,
      emissive: 0xffc145,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    disposableMats.push(coreMat);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.92;
    giftGroup.add(core);

    const innerLight = new THREE.PointLight(0xffcf6b, 0.4, 5, 2);
    innerLight.position.set(0, 1.05, 0);
    giftGroup.add(innerLight);

    // 4. Separate animated lid group
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 1.06, 0);
    giftGroup.add(lidGroup);

    const lidGeo = new THREE.BoxGeometry(1.48, 0.24, 1.48);
    const lidRim1Geo = new THREE.BoxGeometry(1.51, 0.26, 0.26);
    const lidRim2Geo = new THREE.BoxGeometry(0.26, 0.26, 1.51);
    disposableGeos.push(lidGeo, lidRim1Geo, lidRim2Geo);

    const lidMesh = new THREE.Mesh(lidGeo, mats.crimsonVelvet);
    lidMesh.castShadow = true;
    const lidR1 = new THREE.Mesh(lidRim1Geo, mats.gold);
    const lidR2 = new THREE.Mesh(lidRim2Geo, mats.gold);
    lidGroup.add(lidMesh, lidR1, lidR2);

    // 5. Sculpted Gold Bow on Lid (4 looped torus petals + center knot)
    const bowLoopGeo = new THREE.TorusGeometry(0.22, 0.055, 14, 32);
    disposableGeos.push(bowLoopGeo);
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(bowLoopGeo, mats.gold);
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      loop.position.set(Math.cos(angle) * 0.2, 0.23, Math.sin(angle) * 0.2);
      loop.rotation.y = -angle;
      loop.rotation.x = Math.PI / 3;
      lidGroup.add(loop);
    }
    const knotGeo = new THREE.SphereGeometry(0.11, 16, 16);
    disposableGeos.push(knotGeo);
    const knot = new THREE.Mesh(knotGeo, mats.gold);
    knot.position.y = 0.2;
    lidGroup.add(knot);

    // 6. Four orbiting floating festive ornaments around the gift
    const orbGeo = new THREE.SphereGeometry(0.16, 22, 22);
    const capGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.06, 12);
    disposableGeos.push(orbGeo, capGeo);
    const orbGroups: THREE.Group[] = [];
    for (let i = 0; i < 4; i++) {
      const og = new THREE.Group();
      const sphere = new THREE.Mesh(
        orbGeo,
        i % 2 === 0 ? mats.emeraldGloss : mats.gold,
      );
      sphere.castShadow = true;
      const cap = new THREE.Mesh(capGeo, mats.gold);
      cap.position.y = 0.17;
      og.add(sphere, cap);
      orbGroups.push(og);
      rootGroup.add(og);
    }

    const hitGeo = new THREE.BoxGeometry(1.85, 1.95, 1.85);
    disposableGeos.push(hitGeo);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    disposableMats.push(hitMat);
    const hitProxy = new THREE.Mesh(hitGeo, hitMat);
    hitProxy.position.y = 0.95;
    hitProxy.layers.set(1);
    rootGroup.add(hitProxy);

    return {
      rootGroup,
      hitProxy,
      update: (elapsed, delta, revealTarget) => {
        revealCurrent = THREE.MathUtils.damp(revealCurrent, revealTarget, 5.2, delta);

        // Lid lifts and tilts gracefully when tapped
        lidGroup.position.y = 1.06 + revealCurrent * 0.62 + Math.sin(elapsed * 2) * 0.015;
        lidGroup.rotation.z = -revealCurrent * 0.28;
        lidGroup.rotation.x = revealCurrent * 0.14;

        core.position.y = 0.92 + revealCurrent * 0.45;
        core.scale.setScalar(0.75 + revealCurrent * 0.55);
        coreMat.emissiveIntensity = 0.4 + revealCurrent * 2.4;
        innerLight.intensity = 0.4 + revealCurrent * 4.5;

        orbGroups.forEach((og, idx) => {
          const angle = elapsed * 0.55 + (idx * Math.PI) / 2;
          const radius = 1.38 + revealCurrent * 0.28;
          og.position.set(
            Math.cos(angle) * radius,
            0.78 + Math.sin(elapsed * 1.8 + idx) * 0.14 + revealCurrent * 0.22,
            Math.sin(angle) * radius,
          );
          og.rotation.y = elapsed * 0.8 + idx;
        });
      },
      dispose: () => {
        disposableGeos.forEach((g) => g.dispose());
        disposableMats.forEach((m) => m.dispose());
      },
    };
  }

  // Scene 3: 'snowglobe' — Cozy Snow Globe
  // 1. Turned walnut & brushed gold base
  const baseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(1.12, 0.0),
      new THREE.Vector2(1.06, 0.16),
      new THREE.Vector2(0.92, 0.28),
      new THREE.Vector2(0.88, 0.48),
      new THREE.Vector2(0.95, 0.56),
      new THREE.Vector2(0.01, 0.56),
    ],
    40,
  );
  disposableGeos.push(baseGeo);
  const baseMesh = new THREE.Mesh(baseGeo, mats.darkWalnut);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  rootGroup.add(baseMesh);

  // Gold bezel ring around rim
  const bezelGeo = new THREE.TorusGeometry(0.94, 0.045, 16, 48);
  bezelGeo.rotateX(Math.PI / 2);
  disposableGeos.push(bezelGeo);
  const bezel = new THREE.Mesh(bezelGeo, mats.gold);
  bezel.position.y = 0.56;
  rootGroup.add(bezel);

  // Lower gold trim band
  const footRingGeo = new THREE.TorusGeometry(1.09, 0.028, 12, 48);
  footRingGeo.rotateX(Math.PI / 2);
  disposableGeos.push(footRingGeo);
  const footRing = new THREE.Mesh(footRingGeo, mats.gold);
  footRing.position.y = 0.04;
  rootGroup.add(footRing);

  // 2. Interior snowy ground mound
  const moundGeo = new THREE.SphereGeometry(0.86, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42);
  disposableGeos.push(moundGeo);
  const mound = new THREE.Mesh(moundGeo, mats.snowMat);
  mound.position.y = 0.25;
  mound.receiveShadow = true;
  rootGroup.add(mound);

  // 3. Miniature cozy cottage inside globe
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(-0.18, 1.06, 0.05);
  rootGroup.add(cottageGroup);

  const wallGeo = new THREE.BoxGeometry(0.42, 0.3, 0.36);
  const roofGeo = new THREE.ConeGeometry(0.36, 0.26, 4);
  roofGeo.rotateY(Math.PI / 4);
  const winGeo = new THREE.PlaneGeometry(0.11, 0.11);
  const chimneyGeo = new THREE.BoxGeometry(0.08, 0.18, 0.08);
  disposableGeos.push(wallGeo, roofGeo, winGeo, chimneyGeo);

  const wall = new THREE.Mesh(wallGeo, mats.crimsonVelvet);
  const roof = new THREE.Mesh(roofGeo, mats.snowMat);
  roof.position.y = 0.26;
  const chimney = new THREE.Mesh(chimneyGeo, mats.darkWalnut);
  chimney.position.set(0.11, 0.28, -0.05);

  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb63b,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  disposableMats.push(winMat);
  const winFront = new THREE.Mesh(winGeo, winMat);
  winFront.position.set(0, 0.02, 0.184);
  const winSide = new THREE.Mesh(winGeo, winMat);
  winSide.rotation.y = Math.PI / 2;
  winSide.position.set(0.214, 0.02, 0);

  cottageGroup.add(wall, roof, chimney, winFront, winSide);

  const cottageLight = new THREE.PointLight(0xffbe55, 1.2, 2.2, 2);
  cottageLight.position.set(-0.1, 1.22, 0.22);
  rootGroup.add(cottageLight);

  // 4. Miniature pine tree beside cottage
  const miniTree1Geo = new THREE.ConeGeometry(0.22, 0.42, 18);
  const miniTree2Geo = new THREE.ConeGeometry(0.16, 0.32, 18);
  disposableGeos.push(miniTree1Geo, miniTree2Geo);
  const mt1 = new THREE.Mesh(miniTree1Geo, mats.pineNeedles);
  mt1.position.set(0.32, 1.18, -0.08);
  const mt2 = new THREE.Mesh(miniTree2Geo, mats.pineNeedles);
  mt2.position.set(0.32, 1.4, -0.08);
  rootGroup.add(mt1, mt2);

  // 5. Swirling internal snow inside the dome
  const innerFlakeCount = 140;
  const innerPos = new Float32Array(innerFlakeCount * 3);
  const innerAngles = new Float32Array(innerFlakeCount);
  const innerRadii = new Float32Array(innerFlakeCount);
  const innerHeights = new Float32Array(innerFlakeCount);
  for (let i = 0; i < innerFlakeCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.15 + Math.random() * 0.72;
    const y = 1.05 + Math.random() * 1.1;
    innerAngles[i] = a;
    innerRadii[i] = r;
    innerHeights[i] = y;
    innerPos[i * 3] = Math.cos(a) * r;
    innerPos[i * 3 + 1] = y;
    innerPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const innerSnowGeo = new THREE.BufferGeometry();
  innerSnowGeo.setAttribute('position', new THREE.BufferAttribute(innerPos, 3));
  disposableGeos.push(innerSnowGeo);

  const flakeTex = createSnowflakeTexture();
  const innerSnowMat = new THREE.PointsMaterial({
    size: 0.065,
    map: flakeTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    color: 0xfff8e7,
  });
  disposableMats.push(innerSnowMat);
  const innerSnow = new THREE.Points(innerSnowGeo, innerSnowMat);
  rootGroup.add(innerSnow);

  // 6. Crystal glass globe sphere
  const globeGeo = new THREE.SphereGeometry(1.02, 42, 42);
  disposableGeos.push(globeGeo);
  const globe = new THREE.Mesh(globeGeo, mats.glassDome);
  globe.position.y = 1.5;
  globe.renderOrder = 10;
  rootGroup.add(globe);

  // Hit proxy
  const hitGeo = new THREE.SphereGeometry(1.12, 16, 16);
  disposableGeos.push(hitGeo);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposableMats.push(hitMat);
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.y = 1.45;
  hitProxy.layers.set(1);
  rootGroup.add(hitProxy);

  return {
    rootGroup,
    hitProxy,
    update: (elapsed, delta, revealTarget) => {
      revealCurrent = THREE.MathUtils.damp(revealCurrent, revealTarget, 5.0, delta);

      const swirlSpeed = 0.65 + revealCurrent * 2.1;
      const posAttr = innerSnowGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < innerFlakeCount; i++) {
        innerAngles[i] += delta * swirlSpeed * (0.6 + (i % 5) * 0.15);
        innerHeights[i] -= delta * (0.18 + revealCurrent * 0.25);
        if (innerHeights[i] < 1.0) {
          innerHeights[i] = 2.22;
        }
        const maxR = Math.sqrt(Math.max(0.05, 0.88 - Math.pow(innerHeights[i] - 1.5, 2)));
        const r = Math.min(innerRadii[i], maxR * 0.9);
        posAttr.setXYZ(
          i,
          Math.cos(innerAngles[i]) * r,
          innerHeights[i],
          Math.sin(innerAngles[i]) * r,
        );
      }
      posAttr.needsUpdate = true;

      cottageLight.intensity = 1.1 + Math.sin(elapsed * 4.0) * 0.2 + revealCurrent * 2.0;
      winMat.emissiveIntensity = 1.8 + revealCurrent * 1.4;
      rootGroup.rotation.y = Math.sin(elapsed * 0.3) * 0.12 + revealCurrent * 0.4;
    },
    dispose: () => {
      flakeTex.dispose();
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
