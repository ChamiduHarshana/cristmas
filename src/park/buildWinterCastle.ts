import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ColliderCircle, SantaFlightPhase } from './types';

export const CASTLE_LANDING_SPOT = {
  x: 6.8,
  y: 0.16,
  z: -31.6,
};

export interface WinterCastleHandle {
  update: (
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    celebrating: boolean,
    santaPhase: SantaFlightPhase,
  ) => void;
  clampPlayerPosition: (pos: THREE.Vector3) => void;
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

function buildCastleTurret(
  radius: number,
  bodyHeight: number,
  roofHeight: number,
  stoneMat: THREE.Material,
  roofMat: THREE.Material,
  snowMat: THREE.Material,
  goldMat: THREE.Material,
  windowGlowMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();

  const plinthGeo = new THREE.CylinderGeometry(radius * 1.12, radius * 1.18, 0.75, 16);
  const shaftGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 1.03, bodyHeight, 16);
  const corbelGeo = new THREE.CylinderGeometry(radius * 1.14, radius * 0.98, 0.65, 16);
  const roofGeo = new THREE.ConeGeometry(radius * 1.24, roofHeight, 16);
  const snowCapGeo = new THREE.ConeGeometry(radius * 1.27, roofHeight * 0.42, 16);
  const goldRingGeo = new THREE.TorusGeometry(radius * 1.06, 0.08, 8, 20);
  goldRingGeo.rotateX(Math.PI / 2);
  const spireRodGeo = new THREE.CylinderGeometry(0.04, 0.08, 1.35, 8);
  const spireOrbGeo = new THREE.SphereGeometry(0.22, 10, 10);
  const winGeo = new THREE.BoxGeometry(radius * 0.36, 0.92, 0.14);
  const winArchGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.14, 10);
  winArchGeo.rotateX(Math.PI / 2);

  geometries.push(
    plinthGeo,
    shaftGeo,
    corbelGeo,
    roofGeo,
    snowCapGeo,
    goldRingGeo,
    spireRodGeo,
    spireOrbGeo,
    winGeo,
    winArchGeo,
  );

  const plinth = new THREE.Mesh(plinthGeo, stoneMat);
  plinth.position.y = 0.375;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const shaft = new THREE.Mesh(shaftGeo, stoneMat);
  shaft.position.y = bodyHeight * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const corbel = new THREE.Mesh(corbelGeo, snowMat);
  corbel.position.y = bodyHeight + 0.32;

  const goldRing = new THREE.Mesh(goldRingGeo, goldMat);
  goldRing.position.y = bodyHeight + 0.04;

  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = bodyHeight + 0.65 + roofHeight * 0.5;
  roof.castShadow = true;

  const snowCap = new THREE.Mesh(snowCapGeo, snowMat);
  snowCap.position.y = bodyHeight + 0.65 + roofHeight * 0.81;

  const rod = new THREE.Mesh(spireRodGeo, goldMat);
  rod.position.y = bodyHeight + 0.65 + roofHeight + 0.55;

  const orb = new THREE.Mesh(spireOrbGeo, goldMat);
  orb.position.y = bodyHeight + 0.65 + roofHeight + 1.25;

  group.add(plinth, shaft, corbel, goldRing, roof, snowCap, rod, orb);

  // Warm glowing arched windows at two levels around the turret
  const winLevels = [bodyHeight * 0.44, bodyHeight * 0.78];
  for (const wy of winLevels) {
    for (let w = 0; w < 4; w++) {
      const ang = (w / 4) * Math.PI * 2;
      const dist = radius * 0.99;
      const wx = Math.sin(ang) * dist;
      const wz = Math.cos(ang) * dist;

      const winPane = new THREE.Mesh(winGeo, windowGlowMat);
      winPane.position.set(wx, wy, wz);
      winPane.rotation.y = ang;

      const winTop = new THREE.Mesh(winArchGeo, windowGlowMat);
      winTop.position.set(wx, wy + 0.46, wz);
      winTop.rotation.y = ang;

      group.add(winPane, winTop);
    }
  }

  return group;
}

export function buildWinterCastle(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
  spawnSparkleBurst: (pos: THREE.Vector3, colorHex: number) => void,
): WinterCastleHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // =========================================================================
  // Shared PBR Materials
  // =========================================================================
  const castleStoneMat = new THREE.MeshStandardMaterial({
    map: textures.castleStoneAlbedo,
    color: 0xd8e8fa,
    roughness: 0.72,
    metalness: 0.08,
  });
  const royalRoofMat = new THREE.MeshStandardMaterial({
    color: 0x1a3a6c,
    roughness: 0.34,
    metalness: 0.32,
  });
  const iceRoofMat = new THREE.MeshStandardMaterial({
    color: 0x255a96,
    roughness: 0.28,
    metalness: 0.38,
  });
  const snowTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeaf4ff,
    roughness: 0.84,
    metalness: 0.03,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
  });
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const garlandPineMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.82,
    metalness: 0.04,
  });
  const garlandTipMat = new THREE.MeshStandardMaterial({
    color: 0x166d52,
    roughness: 0.78,
    metalness: 0.05,
  });
  const crimsonRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.38,
    metalness: 0.16,
  });
  const walkwayMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleAlbedo,
    color: 0x99b3d4,
    roughness: 0.74,
    metalness: 0.1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const iceBulbMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });

  materials.push(
    castleStoneMat,
    royalRoofMat,
    iceRoofMat,
    snowTrimMat,
    goldTrimMat,
    windowGlowMat,
    garlandPineMat,
    garlandTipMat,
    crimsonRibbonMat,
    walkwayMat,
    warmBulbMat,
    iceBulbMat,
  );

  // =========================================================================
  // 1. Scenic Lantern-Lit Pathway from North Arch (z=-16.5) to Castle Gate (z=-26.5)
  // =========================================================================
  const castleGroup = new THREE.Group();

  const pathSurfaceGeo = new THREE.PlaneGeometry(5.4, 11.4);
  pathSurfaceGeo.rotateX(-Math.PI / 2);
  const pathBorderGeo = new THREE.BoxGeometry(0.42, 0.14, 10.6);
  const pathGoldStripGeo = new THREE.BoxGeometry(0.14, 0.06, 10.6);
  geometries.push(pathSurfaceGeo, pathBorderGeo, pathGoldStripGeo);

  const scenicPath = new THREE.Mesh(pathSurfaceGeo, walkwayMat);
  scenicPath.position.set(0, 0.029, -21.5);
  scenicPath.receiveShadow = true;
  castleGroup.add(scenicPath);

  for (const bx of [-2.85, 2.85]) {
    const curb = new THREE.Mesh(pathBorderGeo, snowTrimMat);
    curb.position.set(bx, 0.07, -21.5);
    curb.receiveShadow = true;
    const goldEdge = new THREE.Mesh(pathGoldStripGeo, goldTrimMat);
    goldEdge.position.set(bx * 0.91, 0.04, -21.5);
    castleGroup.add(curb, goldEdge);
  }

  // Lantern & Candy-Cane Guide Posts lining the Scenic Castle Pathway
  const candyMat = new THREE.MeshStandardMaterial({
    map: textures.candyStripeAlbedo,
    roughness: 0.25,
    metalness: 0.1,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.36,
    metalness: 0.82,
  });
  materials.push(candyMat, ironMat);

  const postPoleGeo = new THREE.CylinderGeometry(0.065, 0.095, 3.0, 10);
  const postBaseGeo = new THREE.CylinderGeometry(0.18, 0.26, 0.45, 10);
  const postHeadGeo = new THREE.CylinderGeometry(0.2, 0.14, 0.4, 6);
  const postCapGeo = new THREE.ConeGeometry(0.25, 0.24, 6);
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 1.2, 0),
    new THREE.Vector3(0.06, 1.48, 0),
    new THREE.Vector3(0.22, 1.56, 0),
    new THREE.Vector3(0.36, 1.44, 0),
    new THREE.Vector3(0.38, 1.24, 0),
  ]);
  const caneGeo = new THREE.TubeGeometry(caneCurve, 22, 0.075, 8, false);
  const caneTipGeo = new THREE.SphereGeometry(0.095, 8, 8);
  const wreathGeo = new THREE.TorusGeometry(0.18, 0.045, 6, 14);
  geometries.push(
    postPoleGeo,
    postBaseGeo,
    postHeadGeo,
    postCapGeo,
    caneGeo,
    caneTipGeo,
    wreathGeo,
  );

  const pathLampZ = [-18.8, -21.8, -24.8];
  for (const pz of pathLampZ) {
    for (const side of [-1, 1]) {
      const lx = side * 3.35;
      const lamp = new THREE.Group();
      lamp.position.set(lx, 0, pz);

      const base = new THREE.Mesh(postBaseGeo, ironMat);
      base.position.y = 0.225;
      const pole = new THREE.Mesh(postPoleGeo, ironMat);
      pole.position.y = 1.75;
      pole.castShadow = true;
      const head = new THREE.Mesh(postHeadGeo, warmBulbMat);
      head.position.y = 3.42;
      const cap = new THREE.Mesh(postCapGeo, ironMat);
      cap.position.y = 3.74;
      const wreath = new THREE.Mesh(wreathGeo, garlandPineMat);
      wreath.position.set(0, 2.35, 0.09);

      lamp.add(base, pole, head, cap, wreath);
      castleGroup.add(lamp);
      colliders.push({ x: lx, z: pz, radius: 0.45 });
    }
  }

  for (const cz of [-17.5, -20.3, -23.3]) {
    for (const side of [-1, 1]) {
      const cx = side * 2.95;
      const caneGrp = new THREE.Group();
      caneGrp.position.set(cx, 0, cz);
      caneGrp.rotation.y = side === -1 ? 0 : Math.PI;
      const cane = new THREE.Mesh(caneGeo, candyMat);
      cane.castShadow = true;
      const tip = new THREE.Mesh(caneTipGeo, warmBulbMat);
      tip.position.set(0.38, 1.2, 0);
      caneGrp.add(cane, tip);
      castleGroup.add(caneGrp);
      colliders.push({ x: cx, z: cz, radius: 0.35 });
    }
  }

  // Draped festive garlands connecting the castle pathway lamp posts
  for (const side of [-1, 1]) {
    const sx = side * 3.35;
    for (let i = 0; i < pathLampZ.length - 1; i++) {
      const zA = pathLampZ[i];
      const zB = pathLampZ[i + 1];
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 2.7, zA),
        new THREE.Vector3(sx, 2.22, (zA + zB) * 0.5),
        new THREE.Vector3(sx, 2.7, zB),
      ]);
      const gGeo = new THREE.TubeGeometry(curve, 16, 0.1, 6, false);
      geometries.push(gGeo);
      castleGroup.add(new THREE.Mesh(gGeo, garlandPineMat));
    }
  }

  // =========================================================================
  // 2. Grand Fairy-Tale Winter Castle Grounds, Gatehouse, Walls & Keep
  //    Courtyard interior: X in [-11.5, 11.5], Z in [-26.5, -43.8]
  // =========================================================================
  const courtyardGeo = new THREE.PlaneGeometry(24.2, 18.4);
  courtyardGeo.rotateX(-Math.PI / 2);
  geometries.push(courtyardGeo);
  const courtyardFloor = new THREE.Mesh(courtyardGeo, walkwayMat);
  courtyardFloor.position.set(0, 0.031, -35.2);
  courtyardFloor.receiveShadow = true;
  castleGroup.add(courtyardFloor);

  // Decorative Golden Star Inlay Ring around the Courtyard Center
  const courtyardRingGeo = new THREE.RingGeometry(5.6, 5.95, 48);
  courtyardRingGeo.rotateX(-Math.PI / 2);
  geometries.push(courtyardRingGeo);
  const courtyardRing = new THREE.Mesh(courtyardRingGeo, goldTrimMat);
  courtyardRing.position.set(0, 0.036, -34.7);
  castleGroup.add(courtyardRing);

  // 2A. Front Gatehouse Twin Towers (x = ±4.6, z = -26.5) + Open Walkable Archway
  for (const side of [-1, 1]) {
    const tower = buildCastleTurret(
      1.65,
      10.8,
      6.4,
      castleStoneMat,
      royalRoofMat,
      snowTrimMat,
      goldTrimMat,
      windowGlowMat,
      geometries,
    );
    tower.position.set(side * 4.6, 0, -26.5);
    castleGroup.add(tower);
    colliders.push({ x: side * 4.6, z: -26.5, radius: 1.75 });
  }

  // Arched Gatehouse Header & Holiday Arch Garland above open gate (x in [-3.1, 3.1])
  const gateShape = new THREE.Shape();
  gateShape.moveTo(-3.4, 5.2);
  gateShape.lineTo(3.4, 5.2);
  gateShape.lineTo(3.4, 9.2);
  gateShape.lineTo(-3.4, 9.2);
  gateShape.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-2.85, 5.2);
  archHole.lineTo(-2.85, 5.35);
  archHole.absarc(0, 5.35, 2.85, Math.PI, 0, true);
  archHole.lineTo(2.85, 5.2);
  archHole.closePath();
  gateShape.holes.push(archHole);

  const gateHeaderGeo = new THREE.ExtrudeGeometry(gateShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2,
  });
  gateHeaderGeo.translate(0, 0, -0.7);
  geometries.push(gateHeaderGeo);
  const gateHeader = new THREE.Mesh(gateHeaderGeo, castleStoneMat);
  gateHeader.position.set(0, 0, -26.5);
  gateHeader.castShadow = true;
  gateHeader.receiveShadow = true;
  castleGroup.add(gateHeader);

  // Gatehouse Roof Crest + Golden Star Crest + Battlement Merlons
  const gateCrestRoofGeo = new THREE.ConeGeometry(2.7, 4.2, 4);
  gateCrestRoofGeo.rotateY(Math.PI / 4);
  const gateCrestSnowGeo = new THREE.ConeGeometry(2.74, 1.85, 4);
  gateCrestSnowGeo.rotateY(Math.PI / 4);
  const crestStarGeo = new THREE.ExtrudeGeometry(createStarShape(0.68, 0.28), {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
  });
  crestStarGeo.center();
  const gateGarlandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.0, 5.3, -25.65),
    new THREE.Vector3(-2.1, 7.2, -25.65),
    new THREE.Vector3(0, 8.2, -25.65),
    new THREE.Vector3(2.1, 7.2, -25.65),
    new THREE.Vector3(3.0, 5.3, -25.65),
  ]);
  const gateGarlandGeo = new THREE.TubeGeometry(gateGarlandCurve, 28, 0.22, 8, false);
  const smallBulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  const bowGeo = new THREE.BoxGeometry(0.46, 0.34, 0.24);
  geometries.push(
    gateCrestRoofGeo,
    gateCrestSnowGeo,
    crestStarGeo,
    gateGarlandGeo,
    smallBulbGeo,
    bowGeo,
  );

  const gateRoof = new THREE.Mesh(gateCrestRoofGeo, iceRoofMat);
  gateRoof.position.set(0, 11.3, -26.5);
  const gateRoofSnow = new THREE.Mesh(gateCrestSnowGeo, snowTrimMat);
  gateRoofSnow.position.set(0, 12.48, -26.5);
  const crestStar = new THREE.Mesh(crestStarGeo, goldTrimMat);
  crestStar.position.set(0, 14.0, -26.5);
  const gateGarland = new THREE.Mesh(gateGarlandGeo, garlandPineMat);
  const gateBowL = new THREE.Mesh(bowGeo, crimsonRibbonMat);
  gateBowL.position.set(-2.95, 5.3, -25.55);
  const gateBowR = new THREE.Mesh(bowGeo, crimsonRibbonMat);
  gateBowR.position.set(2.95, 5.3, -25.55);
  castleGroup.add(gateRoof, gateRoofSnow, crestStar, gateGarland, gateBowL, gateBowR);

  for (let i = 0; i <= 10; i++) {
    const pt = gateGarlandCurve.getPoint(i / 10);
    const b = new THREE.Mesh(smallBulbGeo, i % 2 === 0 ? warmBulbMat : iceBulbMat);
    b.position.set(pt.x, pt.y - 0.16, pt.z + 0.18);
    castleGroup.add(b);
  }

  // Front Curtain Wall Wings (connecting Gatehouse Towers to Front Corner Turrets)
  const frontWingGeo = new THREE.BoxGeometry(6.4, 5.4, 1.3);
  const frontWingSnowGeo = new THREE.BoxGeometry(6.5, 0.25, 1.44);
  const merlonGeo = new THREE.BoxGeometry(0.85, 0.72, 1.38);
  const wallGarlandGeo = new THREE.CylinderGeometry(0.18, 0.18, 5.8, 8);
  wallGarlandGeo.rotateZ(Math.PI / 2);
  geometries.push(frontWingGeo, frontWingSnowGeo, merlonGeo, wallGarlandGeo);

  for (const side of [-1, 1]) {
    const wx = side * 8.6;
    const wing = new THREE.Mesh(frontWingGeo, castleStoneMat);
    wing.position.set(wx, 2.7, -26.5);
    wing.castShadow = true;
    wing.receiveShadow = true;

    const wingSnow = new THREE.Mesh(frontWingSnowGeo, snowTrimMat);
    wingSnow.position.set(wx, 5.5, -26.5);

    const wingGarland = new THREE.Mesh(wallGarlandGeo, garlandPineMat);
    wingGarland.position.set(wx, 4.75, -25.78);

    castleGroup.add(wing, wingSnow, wingGarland);

    for (let m = -2; m <= 2; m++) {
      const merlon = new THREE.Mesh(merlonGeo, castleStoneMat);
      merlon.position.set(wx + m * 1.28, 5.85, -26.5);
      castleGroup.add(merlon);
    }

    // Wall colliders blocking front curtain walls while keeping gatehouse open
    colliders.push({ x: side * 6.8, z: -26.5, radius: 1.15 });
    colliders.push({ x: side * 9.4, z: -26.5, radius: 1.15 });
  }

  // 2B. Four Tall Corner Turrets (Front & Rear Corners of the Castle)
  const cornerPositions: [number, number][] = [
    [-12.1, -26.5],
    [12.1, -26.5],
    [-12.1, -44.1],
    [12.1, -44.1],
  ];
  for (const [cx, cz] of cornerPositions) {
    const turret = buildCastleTurret(
      1.85,
      12.6,
      7.2,
      castleStoneMat,
      royalRoofMat,
      snowTrimMat,
      goldTrimMat,
      windowGlowMat,
      geometries,
    );
    turret.position.set(cx, 0, cz);
    castleGroup.add(turret);
    colliders.push({ x: cx, z: cz, radius: 2.0 });
  }

  // 2C. Left & Right Side Curtain Walls (x = ±12.1, z from -26.5 to -44.1)
  const sideWallGeo = new THREE.BoxGeometry(1.3, 5.8, 17.6);
  const sideSnowGeo = new THREE.BoxGeometry(1.45, 0.26, 17.7);
  const sideMerlonGeo = new THREE.BoxGeometry(1.38, 0.72, 0.9);
  const sconceWinGeo = new THREE.BoxGeometry(0.16, 1.35, 0.65);
  geometries.push(sideWallGeo, sideSnowGeo, sideMerlonGeo, sconceWinGeo);

  for (const side of [-1, 1]) {
    const sx = side * 12.1;
    const sWall = new THREE.Mesh(sideWallGeo, castleStoneMat);
    sWall.position.set(sx, 2.9, -35.3);
    sWall.castShadow = true;
    sWall.receiveShadow = true;

    const sSnow = new THREE.Mesh(sideSnowGeo, snowTrimMat);
    sSnow.position.set(sx, 5.9, -35.3);
    castleGroup.add(sWall, sSnow);

    for (let z = -28.4; z >= -42.2; z -= 1.85) {
      const m = new THREE.Mesh(sideMerlonGeo, castleStoneMat);
      m.position.set(sx, 6.26, z);
      castleGroup.add(m);
    }
    for (const wz of [-30.8, -35.3, -39.8]) {
      const glowWin = new THREE.Mesh(sconceWinGeo, windowGlowMat);
      glowWin.position.set(sx - side * 0.64, 3.1, wz);
      castleGroup.add(glowWin);
    }
  }

  // 2D. Majestic Rear Fairy-Tale Palace Keep & Tall Central Spire (z = -45.4)
  // Built as twin keep wings + upper portal bridge so the Secret Door archway opens cleanly into the Gift Room!
  const keepWingGeo = new THREE.BoxGeometry(9.3, 10.6, 5.4);
  const keepDoorHeaderGeo = new THREE.BoxGeometry(3.8, 6.0, 5.4);
  const keepUpperGeo = new THREE.BoxGeometry(11.8, 5.4, 4.4);
  const keepSnowLedgeGeo = new THREE.BoxGeometry(22.8, 0.35, 5.8);
  const keepUpperRoofGeo = new THREE.ConeGeometry(4.2, 6.2, 4);
  keepUpperRoofGeo.rotateY(Math.PI / 4);
  const centralTowerGeo = new THREE.CylinderGeometry(2.35, 2.65, 19.2, 16);
  const centralRoofGeo = new THREE.ConeGeometry(2.95, 8.2, 16);
  const centralSnowGeo = new THREE.ConeGeometry(2.99, 3.3, 16);
  const centralSpireGeo = new THREE.CylinderGeometry(0.05, 0.12, 2.0, 8);
  const grandArchWinGeo = new THREE.BoxGeometry(1.45, 3.4, 0.22);
  const grandWinTopGeo = new THREE.CylinderGeometry(0.725, 0.725, 0.22, 14);
  grandWinTopGeo.rotateX(Math.PI / 2);

  geometries.push(
    keepWingGeo,
    keepDoorHeaderGeo,
    keepUpperGeo,
    keepSnowLedgeGeo,
    keepUpperRoofGeo,
    centralTowerGeo,
    centralRoofGeo,
    centralSnowGeo,
    centralSpireGeo,
    grandArchWinGeo,
    grandWinTopGeo,
  );

  const keepWingLeft = new THREE.Mesh(keepWingGeo, castleStoneMat);
  keepWingLeft.position.set(-6.55, 5.3, -45.4);
  keepWingLeft.castShadow = true;
  keepWingLeft.receiveShadow = true;

  const keepWingRight = new THREE.Mesh(keepWingGeo, castleStoneMat);
  keepWingRight.position.set(6.55, 5.3, -45.4);
  keepWingRight.castShadow = true;
  keepWingRight.receiveShadow = true;

  const keepDoorHeader = new THREE.Mesh(keepDoorHeaderGeo, castleStoneMat);
  keepDoorHeader.position.set(0, 7.6, -45.4);
  keepDoorHeader.castShadow = true;

  const keepSnowLedge = new THREE.Mesh(keepSnowLedgeGeo, snowTrimMat);
  keepSnowLedge.position.set(0, 10.72, -45.4);

  const keepUpper = new THREE.Mesh(keepUpperGeo, castleStoneMat);
  keepUpper.position.set(0, 13.3, -45.5);
  keepUpper.castShadow = true;

  const centralTower = new THREE.Mesh(centralTowerGeo, castleStoneMat);
  centralTower.position.set(0, 9.6, -45.8);
  centralTower.castShadow = true;

  const centralRoof = new THREE.Mesh(centralRoofGeo, iceRoofMat);
  centralRoof.position.set(0, 23.2, -45.8);

  const centralSnow = new THREE.Mesh(centralSnowGeo, snowTrimMat);
  centralSnow.position.set(0, 25.65, -45.8);

  const centralSpire = new THREE.Mesh(centralSpireGeo, goldTrimMat);
  centralSpire.position.set(0, 28.0, -45.8);

  const centralStar = new THREE.Mesh(crestStarGeo, goldTrimMat);
  centralStar.position.set(0, 29.15, -45.8);
  centralStar.scale.setScalar(1.35);

  castleGroup.add(
    keepWingLeft,
    keepWingRight,
    keepDoorHeader,
    keepSnowLedge,
    keepUpper,
    centralTower,
    centralRoof,
    centralSnow,
    centralSpire,
    centralStar,
  );

  // Flanking Fairy-Tale Minarets rising from the Palace Keep roof
  for (const [mx, mz, hBody, hRoof] of [
    [-5.2, -45.0, 15.8, 6.2],
    [5.2, -45.0, 15.8, 6.2],
    [-8.8, -44.4, 13.2, 5.2],
    [8.8, -44.4, 13.2, 5.2],
  ]) {
    const minaret = buildCastleTurret(
      1.25,
      hBody,
      hRoof,
      castleStoneMat,
      royalRoofMat,
      snowTrimMat,
      goldTrimMat,
      windowGlowMat,
      geometries,
    );
    minaret.position.set(mx, 0, mz);
    castleGroup.add(minaret);
  }

  // Grand Glowing Palace Windows facing into the Castle Courtyard
  for (const wx of [-7.0, -3.5, 3.5, 7.0]) {
    const wBody = new THREE.Mesh(grandArchWinGeo, windowGlowMat);
    wBody.position.set(wx, 5.4, -42.65);
    const wArch = new THREE.Mesh(grandWinTopGeo, windowGlowMat);
    wArch.position.set(wx, 7.1, -42.65);
    castleGroup.add(wBody, wArch);
  }
  const upperBalconyWin = new THREE.Mesh(grandArchWinGeo, windowGlowMat);
  upperBalconyWin.position.set(0, 13.4, -43.25);
  const upperBalconyArch = new THREE.Mesh(grandWinTopGeo, windowGlowMat);
  upperBalconyArch.position.set(0, 15.1, -43.25);
  castleGroup.add(upperBalconyWin, upperBalconyArch);

  // Courtyard Warm Illumination Lights
  const gateLight = new THREE.PointLight(0xfbbf24, 34, 24, 1.6);
  gateLight.position.set(0, 7.4, -26.2);
  const courtyardKeepLight = new THREE.PointLight(0xfbbf24, 38, 28, 1.5);
  courtyardKeepLight.position.set(0, 10.2, -40.5);
  castleGroup.add(gateLight, courtyardKeepLight);

  // =========================================================================
  // 3. Biggest 19.8m Royal Centerpiece Christmas Tree (Heart of Courtyard)
  // =========================================================================
  const castleTreePos = new THREE.Vector3(0, 0, -34.7);
  const castleTreeGroup = new THREE.Group();
  castleTreeGroup.position.copy(castleTreePos);

  const plinthStoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.16,
  });
  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkAlbedo,
    color: 0x5c3c28,
    roughness: 0.9,
  });
  const castleStarMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.92,
  });
  materials.push(plinthStoneMat, barkMat, castleStarMat);

  const bigShadowGeo = new THREE.PlaneGeometry(13.5, 13.5);
  bigShadowGeo.rotateX(-Math.PI / 2);
  const bigShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const bigPlinthGeo = new THREE.CylinderGeometry(4.05, 4.35, 0.85, 8);
  const bigPlinthRimGeo = new THREE.TorusGeometry(4.1, 0.16, 10, 28);
  bigPlinthRimGeo.rotateX(Math.PI / 2);
  const bigTrunkGeo = new THREE.CylinderGeometry(0.6, 1.05, 4.4, 12);
  geometries.push(bigShadowGeo, bigPlinthGeo, bigPlinthRimGeo, bigTrunkGeo);
  materials.push(bigShadowMat);

  const bigShadow = new THREE.Mesh(bigShadowGeo, bigShadowMat);
  bigShadow.position.y = 0.038;
  const bigPlinth = new THREE.Mesh(bigPlinthGeo, plinthStoneMat);
  bigPlinth.position.y = 0.425;
  bigPlinth.castShadow = true;
  bigPlinth.receiveShadow = true;
  const bigPlinthRim = new THREE.Mesh(bigPlinthRimGeo, goldTrimMat);
  bigPlinthRim.position.y = 0.85;
  const bigTrunk = new THREE.Mesh(bigTrunkGeo, barkMat);
  bigTrunk.position.y = 2.4;
  bigTrunk.castShadow = true;
  castleTreeGroup.add(bigShadow, bigPlinth, bigPlinthRim, bigTrunk);

  // 7 Towering Snowy Evergreen Tiers up to 17.5m
  const castleTiers = [
    { y: 2.5, h: 4.1, r: 5.45 },
    { y: 4.8, h: 3.8, r: 4.75 },
    { y: 7.0, h: 3.5, r: 4.0 },
    { y: 9.1, h: 3.2, r: 3.25 },
    { y: 11.1, h: 2.9, r: 2.52 },
    { y: 13.0, h: 2.6, r: 1.82 },
    { y: 14.8, h: 2.5, r: 1.15 },
  ];
  castleTiers.forEach((tier, idx) => {
    const coneGeo = new THREE.ConeGeometry(tier.r, tier.h, 16, 2);
    const snowRingGeo = new THREE.TorusGeometry(tier.r * 0.93, 0.09, 6, 20);
    snowRingGeo.rotateX(Math.PI / 2);
    geometries.push(coneGeo, snowRingGeo);

    const cone = new THREE.Mesh(coneGeo, idx % 2 === 0 ? garlandPineMat : garlandTipMat);
    cone.position.y = tier.y + tier.h * 0.5;
    cone.rotation.y = idx * 0.28;
    cone.castShadow = true;
    cone.receiveShadow = true;

    const snowRing = new THREE.Mesh(snowRingGeo, snowTrimMat);
    snowRing.position.y = tier.y + 0.16;
    castleTreeGroup.add(cone, snowRing);
  });

  // Spiral Golden Garland
  const cSpiralPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 110; i++) {
    const p = i / 110;
    const ang = p * Math.PI * 2 * 6.4;
    const y = 2.7 + p * 13.8;
    const r = THREE.MathUtils.lerp(5.32, 0.62, p);
    cSpiralPts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
  }
  const cGarlandGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cSpiralPts), 140, 0.095, 8, false);
  geometries.push(cGarlandGeo);
  castleTreeGroup.add(new THREE.Mesh(cGarlandGeo, goldTrimMat));

  // Grand Castle Star Topper (~19.8m peak!)
  const castleTopStarGeo = new THREE.ExtrudeGeometry(createStarShape(1.18, 0.48), {
    depth: 0.28,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  castleTopStarGeo.center();
  geometries.push(castleTopStarGeo);
  const castleTopStar = new THREE.Mesh(castleTopStarGeo, castleStarMat);
  castleTopStar.position.y = 18.45;
  castleTreeGroup.add(castleTopStar);

  const castleTreeStarLight = new THREE.PointLight(0xfbbf24, 58, 42, 1.55);
  castleTreeStarLight.position.set(0, 18.6, 0);
  castleTreeGroup.add(castleTreeStarLight);

  // 190 Instanced Fairy Lights
  const cBulbCount = 190;
  const cBulbGeo = new THREE.SphereGeometry(0.13, 8, 8);
  const cBulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  geometries.push(cBulbGeo);
  materials.push(cBulbMat);

  const cBulbInst = new THREE.InstancedMesh(cBulbGeo, cBulbMat, cBulbCount);
  const cDummy = new THREE.Object3D();
  const cPalette = [0xfbbf24, 0xff5a5f, 0x7dd3fc, 0x34d399, 0xfef08a];
  const cBaseColors: THREE.Color[] = [];
  for (let i = 0; i < cBulbCount; i++) {
    const p = i / cBulbCount;
    const ang = p * Math.PI * 2 * 7.8 + (i % 4) * 0.35;
    const y = 2.6 + p * 14.1;
    const r = THREE.MathUtils.lerp(5.32, 0.64, p) + 0.08;
    cDummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    cDummy.scale.setScalar(0.85 + (i % 4) * 0.16);
    cDummy.updateMatrix();
    cBulbInst.setMatrixAt(i, cDummy.matrix);
    const col = new THREE.Color(cPalette[i % cPalette.length]);
    cBaseColors.push(col);
    cBulbInst.setColorAt(i, col);
  }
  cBulbInst.instanceMatrix.needsUpdate = true;
  if (cBulbInst.instanceColor) cBulbInst.instanceColor.needsUpdate = true;
  cBulbInst.computeBoundingSphere();
  castleTreeGroup.add(cBulbInst);

  // 110 Instanced Metallic Ornaments
  const cOrnCount = 110;
  const cOrnGeo = new THREE.SphereGeometry(0.22, 10, 10);
  const cOrnMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.88,
  });
  geometries.push(cOrnGeo);
  materials.push(cOrnMat);

  const cOrnInst = new THREE.InstancedMesh(cOrnGeo, cOrnMat, cOrnCount);
  const cTmpCol = new THREE.Color();
  for (let i = 0; i < cOrnCount; i++) {
    const p = (i + 0.4) / cOrnCount;
    const ang = i * 2.39996;
    const y = 2.7 + p * 13.7;
    const r = THREE.MathUtils.lerp(5.18, 0.72, p);
    cDummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    cDummy.scale.setScalar(0.85 + (i % 3) * 0.22);
    cDummy.updateMatrix();
    cOrnInst.setMatrixAt(i, cDummy.matrix);
    cTmpCol.setHex(cPalette[i % cPalette.length]);
    cOrnInst.setColorAt(i, cTmpCol);
  }
  cOrnInst.instanceMatrix.needsUpdate = true;
  if (cOrnInst.instanceColor) cOrnInst.instanceColor.needsUpdate = true;
  cOrnInst.computeBoundingSphere();
  castleTreeGroup.add(cOrnInst);

  // Interactive Royal Hanging Bells around lower castle tree boughs
  const cBellGeo = new THREE.ConeGeometry(0.26, 0.38, 12, 1, true);
  geometries.push(cBellGeo);
  const castleBells: { group: THREE.Group; timer: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const bellGrp = new THREE.Group();
    bellGrp.position.set(Math.cos(ang) * 5.05, 2.85, Math.sin(ang) * 5.05);
    const bellMesh = new THREE.Mesh(cBellGeo, goldTrimMat);
    bellMesh.userData = {
      interactiveType: 'music-chime',
      bellIndex: i % 6,
      chimeLabel: 'Royal Castle Tree bell chimed!',
    };
    interactiveObjects.push(bellMesh);
    bellGrp.add(bellMesh);
    castleTreeGroup.add(bellGrp);
    castleBells.push({ group: bellGrp, timer: 0 });
  }

  // Royal Wrapped Gifts stacked around the Giant Castle Tree Plinth
  const giftBoxGeo = new THREE.BoxGeometry(0.72, 0.56, 0.72);
  const giftRibGeoA = new THREE.BoxGeometry(0.76, 0.58, 0.14);
  const giftRibGeoB = new THREE.BoxGeometry(0.14, 0.58, 0.76);
  const giftMatRed = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
  const giftMatTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  const giftMatBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
  geometries.push(giftBoxGeo, giftRibGeoA, giftRibGeoB);
  materials.push(giftMatRed, giftMatTeal, giftMatBlue);

  const giftMats = [giftMatRed, giftMatTeal, giftMatBlue];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + (i % 2) * 0.14;
    const dist = i % 2 === 0 ? 3.2 : 4.15;
    const sc = 0.78 + (i % 4) * 0.16;
    const g = new THREE.Group();
    const box = new THREE.Mesh(giftBoxGeo, giftMats[i % giftMats.length]);
    const rA = new THREE.Mesh(giftRibGeoA, goldTrimMat);
    const rB = new THREE.Mesh(giftRibGeoB, goldTrimMat);
    g.add(box, rA, rB);
    g.scale.setScalar(sc);
    g.position.set(Math.cos(a) * dist, (i % 2 === 0 ? 0.85 : 0.03) + 0.28 * sc, Math.sin(a) * dist);
    g.rotation.y = a + 0.35;
    castleTreeGroup.add(g);
  }

  castleGroup.add(castleTreeGroup);
  colliders.push({ x: castleTreePos.x, z: castleTreePos.z, radius: 4.75 });

  // =========================================================================
  // 4. Designated Santa Sleigh Landing Pad inside Castle Courtyard (6.8, -31.6)
  // =========================================================================
  const landingPadGeo = new THREE.CircleGeometry(3.1, 36);
  landingPadGeo.rotateX(-Math.PI / 2);
  const landingPadMat = new THREE.MeshBasicMaterial({
    map: textures.landingPadAlbedo,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const landingRingGeo = new THREE.RingGeometry(2.92, 3.16, 40);
  landingRingGeo.rotateX(-Math.PI / 2);
  const landingRingMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const bollardGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.65, 8);
  const bollardOrbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  geometries.push(landingPadGeo, landingRingGeo, bollardGeo, bollardOrbGeo);
  materials.push(landingPadMat, landingRingMat);

  const landingGroup = new THREE.Group();
  landingGroup.position.set(CASTLE_LANDING_SPOT.x, 0, CASTLE_LANDING_SPOT.z);

  const padDisc = new THREE.Mesh(landingPadGeo, landingPadMat);
  padDisc.position.y = 0.04;
  const padPulseRing = new THREE.Mesh(landingRingGeo, landingRingMat);
  padPulseRing.position.y = 0.045;
  landingGroup.add(padDisc, padPulseRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * 3.15;
    const bz = Math.sin(a) * 3.15;
    const bollard = new THREE.Mesh(bollardGeo, ironMat);
    bollard.position.set(bx, 0.325, bz);
    const bOrb = new THREE.Mesh(bollardOrbGeo, warmBulbMat);
    bOrb.position.set(bx, 0.72, bz);
    landingGroup.add(bollard, bOrb);
  }

  const landingLight = new THREE.PointLight(0xfbbf24, 16, 12, 1.7);
  landingLight.position.set(0, 1.6, 0);
  landingGroup.add(landingLight);

  castleGroup.add(landingGroup);
  scene.add(castleGroup);

  // =========================================================================
  // Update & Walkable Castle Bounds Clamp
  // =========================================================================
  const _cAnim = new THREE.Color();
  const _sparkPos = new THREE.Vector3();
  let prevSantaPhase: SantaFlightPhase = 'circling';

  function update(
    elapsed: number,
    delta: number,
    reducedMotion: boolean,
    celebrating: boolean,
    santaPhase: SantaFlightPhase,
  ) {
    const dt = Math.min(delta, 0.05);

    // Sparkle celebration burst on touchdown
    if (santaPhase === 'landed' && prevSantaPhase !== 'landed') {
      _sparkPos.set(CASTLE_LANDING_SPOT.x, 1.25, CASTLE_LANDING_SPOT.z);
      spawnSparkleBurst(_sparkPos, 0xfbbf24);
    }
    prevSantaPhase = santaPhase;

    // Twinkle Giant Castle Tree lights
    const twinkleFreq = reducedMotion ? 0.4 : celebrating ? 6.2 : 2.1;
    for (let i = 0; i < cBulbCount; i++) {
      const wave = 0.6 + 0.4 * Math.sin(elapsed * twinkleFreq + i * 0.65);
      _cAnim.copy(cBaseColors[i]).multiplyScalar(celebrating ? 0.8 + wave * 0.7 : wave);
      cBulbInst.setColorAt(i, _cAnim);
    }
    if (cBulbInst.instanceColor) cBulbInst.instanceColor.needsUpdate = true;

    if (!reducedMotion) {
      castleTopStar.rotation.y = celebrating ? elapsed * 2.0 : Math.sin(elapsed * 0.55) * 0.35;
      crestStar.rotation.y = Math.sin(elapsed * 0.6) * 0.25;
      centralStar.rotation.y = elapsed * 0.45;
    }

    // Highlight Santa Landing Pad during approach & ground celebration
    const isArriving = santaPhase === 'descending' || santaPhase === 'landed';
    const targetPadOpacity = isArriving ? 0.96 : 0.48;
    landingRingMat.opacity = THREE.MathUtils.damp(landingRingMat.opacity, targetPadOpacity, 4, dt);
    landingLight.intensity = THREE.MathUtils.damp(
      landingLight.intensity,
      isArriving ? 28 : 12,
      4,
      dt,
    );
    if (!reducedMotion && isArriving) {
      padPulseRing.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.06);
    } else {
      padPulseRing.scale.setScalar(1);
    }

    for (const b of castleBells) {
      if (b.timer > 0) {
        b.timer = Math.max(0, b.timer - dt);
        b.group.rotation.z = Math.sin(elapsed * 13) * 0.22;
      } else {
        b.group.rotation.z = THREE.MathUtils.damp(b.group.rotation.z, 0, 8, dt);
      }
    }
  }

  /**
   * Keeps the player smoothly inside the union of:
   * 1) Main Circular Park (r <= 26.5)
   * 2) Scenic Castle Pathway (|x| <= 2.45, -27.6 <= z <= -16.0)
   * 3) Grand Castle Courtyard (|x| <= 10.6, -41.9 <= z <= -26.8)
   */
  function clampPlayerPosition(pos: THREE.Vector3) {
    // Region 3: Castle Courtyard interior
    if (pos.z < -26.6) {
      pos.x = THREE.MathUtils.clamp(pos.x, -10.55, 10.55);
      pos.z = THREE.MathUtils.clamp(pos.z, -42.15, -26.6);
      return;
    }

    // Region 2: Scenic Castle Promenade & Gatehouse Passage
    if (pos.z <= -16.0 && Math.abs(pos.x) <= 2.55) {
      pos.x = THREE.MathUtils.clamp(pos.x, -2.4, 2.4);
      return;
    }

    // Region 1: Main Circular Park boundary (smoothly allowing transition into the pathway mouth)
    const rad = Math.hypot(pos.x, pos.z);
    if (rad > 26.5) {
      if (pos.z < -16.0 && Math.abs(pos.x) < 3.6) {
        pos.x = THREE.MathUtils.clamp(pos.x, -2.4, 2.4);
      } else {
        const scale = 26.5 / rad;
        pos.x *= scale;
        pos.z *= scale;
      }
    }
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    update,
    clampPlayerPosition,
    dispose,
  };
}
