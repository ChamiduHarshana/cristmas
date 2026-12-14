import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ColliderCircle } from './types';

export interface LivelyAttractionsHandle {
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

interface VisitorOutfit {
  coatColor: number;
  scarfColor: number;
  hatColor: number;
  skinColor: number;
  hasLantern?: boolean;
  hasCocoaMug?: boolean;
}

function buildFestiveVisitor(
  outfit: VisitorOutfit,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  headGroup: THREE.Group;
} {
  const group = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    color: outfit.coatColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: outfit.scarfColor,
    roughness: 0.68,
    metalness: 0.05,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: outfit.hatColor,
    roughness: 0.62,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: outfit.skinColor,
    roughness: 0.65,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.2,
  });
  const pomMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });
  materials.push(coatMat, scarfMat, hatMat, skinMat, bootMat, pomMat);

  const legGeo = new THREE.CylinderGeometry(0.065, 0.058, 0.58, 8);
  const bootGeo = new THREE.BoxGeometry(0.14, 0.1, 0.22);
  const torsoGeo = new THREE.CylinderGeometry(0.2, 0.27, 0.72, 10);
  const armGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.52, 8);
  const scarfGeo = new THREE.TorusGeometry(0.18, 0.055, 8, 16);
  const scarfTailGeo = new THREE.BoxGeometry(0.1, 0.34, 0.05);
  const headGeo = new THREE.SphereGeometry(0.16, 12, 12);
  const beanieGeo = new THREE.ConeGeometry(0.17, 0.28, 10);
  const brimGeo = new THREE.TorusGeometry(0.165, 0.038, 6, 14);
  const pomGeo = new THREE.SphereGeometry(0.055, 8, 8);
  geometries.push(
    legGeo,
    bootGeo,
    torsoGeo,
    armGeo,
    scarfGeo,
    scarfTailGeo,
    headGeo,
    beanieGeo,
    brimGeo,
    pomGeo,
  );

  // Legs with boots (pivoted cleanly around hip)
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.09, 0.32, 0);
  leftLeg.castShadow = true;
  const bootL = new THREE.Mesh(bootGeo, bootMat);
  bootL.position.set(0, -0.26, 0.04);
  leftLeg.add(bootL);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.09, 0.32, 0);
  rightLeg.castShadow = true;
  const bootR = new THREE.Mesh(bootGeo, bootMat);
  bootR.position.set(0, -0.26, 0.04);
  rightLeg.add(bootR);

  // Coat torso & scarf
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 0.92;
  torso.castShadow = true;

  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.position.y = 1.26;
  scarf.rotation.x = Math.PI / 2;

  const scarfTail = new THREE.Mesh(scarfTailGeo, scarfMat);
  scarfTail.position.set(0.1, 1.09, 0.16);
  scarfTail.rotation.set(0.18, 0, -0.14);

  // Arms
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(-0.26, 0.95, 0);
  leftArm.rotation.z = 0.14;
  leftArm.castShadow = true;

  const rightArm = new THREE.Mesh(armGeo, coatMat);
  rightArm.position.set(0.26, 0.95, 0);
  rightArm.rotation.z = -0.14;
  rightArm.castShadow = true;

  if (outfit.hasLantern) {
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const lGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.14, 6);
    materials.push(glowMat);
    geometries.push(lGeo);
    const lantern = new THREE.Mesh(lGeo, glowMat);
    lantern.position.set(0, -0.32, 0.08);
    rightArm.add(lantern);
  }

  if (outfit.hasCocoaMug) {
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const mugGeo = new THREE.CylinderGeometry(0.05, 0.045, 0.11, 10);
    materials.push(mugMat);
    geometries.push(mugGeo);
    const mug = new THREE.Mesh(mugGeo, mugMat);
    mug.position.set(0, -0.25, 0.14);
    rightArm.rotation.x = -0.75;
    rightArm.add(mug);
  }

  // Head + knit hat
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.44;
  const head = new THREE.Mesh(headGeo, skinMat);
  head.castShadow = true;
  const brim = new THREE.Mesh(brimGeo, pomMat);
  brim.position.y = 0.08;
  brim.rotation.x = Math.PI / 2;
  const beanie = new THREE.Mesh(beanieGeo, hatMat);
  beanie.position.set(0, 0.22, -0.02);
  beanie.rotation.x = -0.15;
  const pom = new THREE.Mesh(pomGeo, pomMat);
  pom.position.set(0, 0.36, -0.05);
  headGroup.add(head, brim, beanie, pom);

  group.add(leftLeg, rightLeg, torso, scarf, scarfTail, leftArm, rightArm, headGroup);
  return { group, leftLeg, rightLeg, leftArm, rightArm, headGroup };
}

function buildCompanionReindeer(
  scale: number,
  bellIndex: number,
  geometries: THREE.BufferGeometry[],
  materials: THREE.Material[],
  interactiveObjects: THREE.Object3D[],
): {
  group: THREE.Group;
  neckPivot: THREE.Group;
  tailMesh: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const furMat = new THREE.MeshStandardMaterial({ color: 0x855231, roughness: 0.82 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.85 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.68 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const bellMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x92400e,
    emissiveIntensity: 0.3,
  });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
  materials.push(furMat, bellyMat, antlerMat, collarMat, bellMat, noseMat);

  const bodyGeo = new THREE.CapsuleGeometry(0.24, 0.7, 6, 12);
  bodyGeo.rotateX(Math.PI / 2);
  const legGeo = new THREE.CylinderGeometry(0.048, 0.036, 0.56, 8);
  const neckGeo = new THREE.CylinderGeometry(0.11, 0.16, 0.44, 8);
  const headGeo = new THREE.BoxGeometry(0.22, 0.2, 0.36);
  const earGeo = new THREE.ConeGeometry(0.055, 0.14, 6);
  const noseGeo = new THREE.SphereGeometry(0.048, 8, 8);
  const antlerMainGeo = new THREE.CylinderGeometry(0.02, 0.028, 0.38, 6);
  const antlerBranchGeo = new THREE.CylinderGeometry(0.014, 0.02, 0.18, 6);
  const collarGeo = new THREE.TorusGeometry(0.17, 0.035, 8, 16);
  const bellGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const tailGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
  geometries.push(
    bodyGeo,
    legGeo,
    neckGeo,
    headGeo,
    earGeo,
    noseGeo,
    antlerMainGeo,
    antlerBranchGeo,
    collarGeo,
    bellGeo,
    tailGeo,
  );

  const body = new THREE.Mesh(bodyGeo, furMat);
  body.position.y = 0.72;
  body.castShadow = true;

  for (const [lx, lz] of [
    [-0.14, 0.28],
    [0.14, 0.28],
    [-0.14, -0.28],
    [0.14, -0.28],
  ]) {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, 0.3, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  const tailMesh = new THREE.Mesh(tailGeo, bellyMat);
  tailMesh.position.set(0, 0.8, -0.52);
  tailMesh.rotation.x = -Math.PI * 0.38;
  group.add(tailMesh);

  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.82, 0.36);

  const neck = new THREE.Mesh(neckGeo, furMat);
  neck.position.set(0, 0.16, 0.1);
  neck.rotation.x = 0.42;
  neck.castShadow = true;

  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.set(0, 0.06, 0.08);
  collar.rotation.x = Math.PI * 0.42;

  const collarBell = new THREE.Mesh(bellGeo, bellMat);
  collarBell.position.set(0, -0.02, 0.25);
  collarBell.userData = {
    interactiveType: 'music-chime',
    bellIndex,
    chimeLabel: 'Companion Reindeer jingled its bell!',
  };
  interactiveObjects.push(collarBell);

  const head = new THREE.Mesh(headGeo, furMat);
  head.position.set(0, 0.38, 0.24);
  head.userData = {
    interactiveType: 'music-chime',
    bellIndex,
    chimeLabel: 'Companion Reindeer jingled its bell!',
  };
  interactiveObjects.push(head);

  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.37, 0.44);

  const earL = new THREE.Mesh(earGeo, bellyMat);
  earL.position.set(-0.14, 0.48, 0.16);
  earL.rotation.z = 0.7;
  const earR = new THREE.Mesh(earGeo, bellyMat);
  earR.position.set(0.14, 0.48, 0.16);
  earR.rotation.z = -0.7;

  const antL = new THREE.Mesh(antlerMainGeo, antlerMat);
  antL.position.set(-0.1, 0.62, 0.16);
  antL.rotation.set(-0.15, 0, 0.34);
  const antLBranch = new THREE.Mesh(antlerBranchGeo, antlerMat);
  antLBranch.position.set(-0.17, 0.68, 0.22);
  antLBranch.rotation.set(0.45, 0, 0.55);

  const antR = new THREE.Mesh(antlerMainGeo, antlerMat);
  antR.position.set(0.1, 0.62, 0.16);
  antR.rotation.set(-0.15, 0, -0.34);
  const antRBranch = new THREE.Mesh(antlerBranchGeo, antlerMat);
  antRBranch.position.set(0.17, 0.68, 0.22);
  antRBranch.rotation.set(0.45, 0, -0.55);

  neckPivot.add(
    neck,
    collar,
    collarBell,
    head,
    nose,
    earL,
    earR,
    antL,
    antLBranch,
    antR,
    antRBranch,
  );
  group.add(body, neckPivot);

  return { group, neckPivot, tailMesh };
}

export function buildLivelyAttractions(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders: ColliderCircle[],
  interactiveObjects: THREE.Object3D[],
): LivelyAttractionsHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // =========================================================================
  // 1. Miniature Festive Toy Train & Circular Track around Centerpiece Tree
  // =========================================================================
  const trainTrackRadius = 6.35;
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4c2b18, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.88,
  });
  const trainRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.3,
    metalness: 0.35,
  });
  const trainGreenMat = new THREE.MeshStandardMaterial({
    color: 0x0f513d,
    roughness: 0.42,
    metalness: 0.25,
  });
  const trainBrassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.9,
  });
  const trainDarkMat = new THREE.MeshStandardMaterial({
    color: 0x162138,
    roughness: 0.42,
    metalness: 0.72,
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  materials.push(
    sleeperMat,
    railMat,
    trainRedMat,
    trainGreenMat,
    trainBrassMat,
    trainDarkMat,
    headlightMat,
    warmWindowMat,
  );

  // Track rails & Instanced sleepers
  const innerRailGeo = new THREE.TorusGeometry(trainTrackRadius - 0.2, 0.025, 6, 72);
  innerRailGeo.rotateX(Math.PI / 2);
  const outerRailGeo = new THREE.TorusGeometry(trainTrackRadius + 0.2, 0.025, 6, 72);
  outerRailGeo.rotateX(Math.PI / 2);
  const tieGeo = new THREE.BoxGeometry(0.62, 0.036, 0.14);
  geometries.push(innerRailGeo, outerRailGeo, tieGeo);

  const innerRail = new THREE.Mesh(innerRailGeo, railMat);
  innerRail.position.y = 0.068;
  const outerRail = new THREE.Mesh(outerRailGeo, railMat);
  outerRail.position.y = 0.068;
  scene.add(innerRail, outerRail);

  const tieCount = 64;
  const tiesInst = new THREE.InstancedMesh(tieGeo, sleeperMat, tieCount);
  const tieDummy = new THREE.Object3D();
  for (let i = 0; i < tieCount; i++) {
    const a = (i / tieCount) * Math.PI * 2;
    tieDummy.position.set(
      Math.cos(a) * trainTrackRadius,
      0.038,
      Math.sin(a) * trainTrackRadius,
    );
    tieDummy.rotation.set(0, -a, 0);
    tieDummy.updateMatrix();
    tiesInst.setMatrixAt(i, tieDummy.matrix);
  }
  tiesInst.instanceMatrix.needsUpdate = true;
  tiesInst.computeBoundingSphere();
  scene.add(tiesInst);

  // Locomotive (primary, secondary & accent parts)
  const locoGroup = new THREE.Group();
  const chassisGeo = new THREE.BoxGeometry(0.56, 0.14, 1.24);
  const boilerGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.72, 14);
  boilerGeo.rotateX(Math.PI / 2);
  const cabGeo = new THREE.BoxGeometry(0.54, 0.56, 0.48);
  const cabRoofGeo = new THREE.BoxGeometry(0.62, 0.07, 0.56);
  const stackGeo = new THREE.CylinderGeometry(0.08, 0.055, 0.28, 10);
  const domeGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const plowGeo = new THREE.ConeGeometry(0.26, 0.28, 4);
  plowGeo.rotateX(Math.PI / 2);
  const lampConeGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.12, 10);
  lampConeGeo.rotateX(Math.PI / 2);
  const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  geometries.push(
    chassisGeo,
    boilerGeo,
    cabGeo,
    cabRoofGeo,
    stackGeo,
    domeGeo,
    plowGeo,
    lampConeGeo,
    wheelGeo,
  );

  const locoChassis = new THREE.Mesh(chassisGeo, trainDarkMat);
  locoChassis.position.y = 0.2;
  locoChassis.castShadow = true;

  const boiler = new THREE.Mesh(boilerGeo, trainRedMat);
  boiler.position.set(0, 0.44, 0.16);
  boiler.castShadow = true;

  const cab = new THREE.Mesh(cabGeo, trainGreenMat);
  cab.position.set(0, 0.52, -0.34);
  cab.castShadow = true;

  const cabRoof = new THREE.Mesh(cabRoofGeo, trainBrassMat);
  cabRoof.position.set(0, 0.83, -0.34);

  const stack = new THREE.Mesh(stackGeo, trainDarkMat);
  stack.position.set(0, 0.72, 0.38);

  const brassDome = new THREE.Mesh(domeGeo, trainBrassMat);
  brassDome.position.set(0, 0.64, 0.12);

  const plow = new THREE.Mesh(plowGeo, trainBrassMat);
  plow.position.set(0, 0.16, 0.72);
  plow.rotation.z = Math.PI / 4;

  const headlight = new THREE.Mesh(lampConeGeo, headlightMat);
  headlight.position.set(0, 0.48, 0.56);

  const trainBeam = new THREE.PointLight(0xfef08a, 14, 10, 1.8);
  trainBeam.position.set(0, 0.54, 0.88);

  const trainWheels: THREE.Mesh[] = [];
  for (const wx of [-0.26, 0.26]) {
    for (const wz of [-0.36, 0.02, 0.36]) {
      const w = new THREE.Mesh(wheelGeo, trainBrassMat);
      w.position.set(wx, 0.12, wz);
      locoGroup.add(w);
      trainWheels.push(w);
    }
  }

  locoGroup.add(
    locoChassis,
    boiler,
    cab,
    cabRoof,
    stack,
    brassDome,
    plow,
    headlight,
    trainBeam,
  );
  scene.add(locoGroup);

  // Car 1: Festive Gift Flatcar
  const car1Group = new THREE.Group();
  const carBaseGeo = new THREE.BoxGeometry(0.54, 0.14, 1.05);
  const giftBoxGeo = new THREE.BoxGeometry(0.34, 0.28, 0.34);
  const carRoofPostGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.46, 6);
  const carTrimGeo = new THREE.BoxGeometry(0.56, 0.06, 1.08);
  geometries.push(carBaseGeo, giftBoxGeo, carRoofPostGeo, carTrimGeo);

  const car1Base = new THREE.Mesh(carBaseGeo, trainGreenMat);
  car1Base.position.y = 0.2;
  car1Base.castShadow = true;
  const cargoGiftA = new THREE.Mesh(giftBoxGeo, trainBrassMat);
  cargoGiftA.position.set(0, 0.4, 0.2);
  const cargoGiftB = new THREE.Mesh(giftBoxGeo, trainRedMat);
  cargoGiftB.position.set(0, 0.38, -0.22);
  cargoGiftB.scale.set(0.85, 0.85, 0.85);
  for (const wx of [-0.25, 0.25]) {
    for (const wz of [-0.3, 0.3]) {
      const w = new THREE.Mesh(wheelGeo, trainDarkMat);
      w.position.set(wx, 0.12, wz);
      car1Group.add(w);
      trainWheels.push(w);
    }
  }
  car1Group.add(car1Base, cargoGiftA, cargoGiftB);
  scene.add(car1Group);

  // Car 2: Cozy Glowing Caboose
  const car2Group = new THREE.Group();
  const cabooseBodyGeo = new THREE.BoxGeometry(0.52, 0.48, 0.96);
  const cupolaGeo = new THREE.BoxGeometry(0.34, 0.22, 0.36);
  const winGlowGeo = new THREE.BoxGeometry(0.54, 0.16, 0.26);
  geometries.push(cabooseBodyGeo, cupolaGeo, winGlowGeo);

  const car2Base = new THREE.Mesh(carBaseGeo, trainDarkMat);
  car2Base.position.y = 0.2;
  const cabooseBody = new THREE.Mesh(cabooseBodyGeo, trainRedMat);
  cabooseBody.position.y = 0.48;
  cabooseBody.castShadow = true;
  const cabooseRoof = new THREE.Mesh(carTrimGeo, trainBrassMat);
  cabooseRoof.position.y = 0.74;
  const cupola = new THREE.Mesh(cupolaGeo, trainGreenMat);
  cupola.position.y = 0.86;
  const cabooseWins = new THREE.Mesh(winGlowGeo, warmWindowMat);
  cabooseWins.position.y = 0.5;
  for (const wx of [-0.25, 0.25]) {
    for (const wz of [-0.28, 0.28]) {
      const w = new THREE.Mesh(wheelGeo, trainDarkMat);
      w.position.set(wx, 0.12, wz);
      car2Group.add(w);
      trainWheels.push(w);
    }
  }
  car2Group.add(car2Base, cabooseBody, cabooseRoof, cupola, cabooseWins);
  scene.add(car2Group);

  // Smokestack Puff Particles
  const puffCount = 24;
  const puffPos = new Float32Array(puffCount * 3);
  const puffAge = new Float32Array(puffCount);
  for (let i = 0; i < puffCount; i++) {
    puffAge[i] = i / puffCount;
  }
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const puffMat = new THREE.PointsMaterial({
    size: 0.34,
    color: 0xe0f2fe,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  geometries.push(puffGeo);
  materials.push(puffMat);
  const puffPoints = new THREE.Points(puffGeo, puffMat);
  puffPoints.frustumCulled = false;
  scene.add(puffPoints);

  // Dynamic colliders for the 3 moving train cars
  const locoCol: ColliderCircle = { x: trainTrackRadius, z: 0, radius: 0.78 };
  const car1Col: ColliderCircle = { x: trainTrackRadius, z: 0, radius: 0.72 };
  const car2Col: ColliderCircle = { x: trainTrackRadius, z: 0, radius: 0.72 };
  colliders.push(locoCol, car1Col, car2Col);

  // =========================================================================
  // 2. Rotating Christmas Ferris Wheel (Background / Midground NE Sector)
  // =========================================================================
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(14.2, 0, -17.2);
  ferrisGroup.rotation.y = -Math.PI * 0.22;

  const ferrisSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.35,
    metalness: 0.78,
  });
  const ferrisGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.88,
    emissive: 0x78350f,
    emissiveIntensity: 0.3,
  });
  const gondolaRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
  const gondolaGreenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.42 });
  const ferrisBulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  materials.push(ferrisSteelMat, ferrisGoldMat, gondolaRedMat, gondolaGreenMat, ferrisBulbMat);

  const wheelRadius = 5.4;
  const hubHeight = 6.7;
  const legGeo = new THREE.CylinderGeometry(0.16, 0.24, 7.6, 10);
  const baseDeckGeo = new THREE.BoxGeometry(5.6, 0.32, 3.2);
  const rimGeo = new THREE.TorusGeometry(wheelRadius, 0.11, 10, 48);
  const spokeGeo = new THREE.CylinderGeometry(0.05, 0.05, wheelRadius * 2, 6);
  const hubGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.5, 16);
  hubGeo.rotateX(Math.PI / 2);
  const starHubGeo = new THREE.OctahedronGeometry(0.72, 0);
  const hangerGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6);
  const cabinGeo = new THREE.BoxGeometry(0.92, 0.78, 0.86);
  const cabinRoofGeo = new THREE.ConeGeometry(0.68, 0.36, 4);
  cabinRoofGeo.rotateY(Math.PI / 4);
  const cabinGlowGeo = new THREE.BoxGeometry(0.95, 0.24, 0.52);
  const fBulbGeo = new THREE.SphereGeometry(0.11, 8, 8);
  geometries.push(
    legGeo,
    baseDeckGeo,
    rimGeo,
    spokeGeo,
    hubGeo,
    starHubGeo,
    hangerGeo,
    cabinGeo,
    cabinRoofGeo,
    cabinGlowGeo,
    fBulbGeo,
  );

  const fBase = new THREE.Mesh(baseDeckGeo, ferrisSteelMat);
  fBase.position.y = 0.16;
  fBase.receiveShadow = true;
  ferrisGroup.add(fBase);

  for (const sz of [-0.92, 0.92]) {
    for (const [lx, rotZ] of [
      [-1.7, -0.26],
      [1.7, 0.26],
    ]) {
      const leg = new THREE.Mesh(legGeo, ferrisSteelMat);
      leg.position.set(lx, 3.55, sz);
      leg.rotation.z = rotZ;
      leg.castShadow = true;
      ferrisGroup.add(leg);
    }
  }

  const wheelRotor = new THREE.Group();
  wheelRotor.position.y = hubHeight;

  const frontRim = new THREE.Mesh(rimGeo, ferrisGoldMat);
  frontRim.position.z = 0.58;
  const backRim = new THREE.Mesh(rimGeo, ferrisGoldMat);
  backRim.position.z = -0.58;
  const hub = new THREE.Mesh(hubGeo, ferrisGoldMat);
  const hubGem = new THREE.Mesh(starHubGeo, warmWindowMat);
  hubGem.position.z = 0.82;
  wheelRotor.add(frontRim, backRim, hub, hubGem);

  // 10 radial spoke pairs & 10 upright swinging gondolas
  const spokeCount = 10;
  const gondolas: THREE.Group[] = [];
  for (let i = 0; i < spokeCount; i++) {
    const ang = (i / spokeCount) * Math.PI * 2;
    if (i < spokeCount / 2) {
      for (const sz of [-0.58, 0.58]) {
        const spoke = new THREE.Mesh(spokeGeo, ferrisSteelMat);
        spoke.position.z = sz;
        spoke.rotation.z = ang;
        wheelRotor.add(spoke);
      }
    }

    const gondolaPivot = new THREE.Group();
    gondolaPivot.position.set(Math.cos(ang) * wheelRadius, Math.sin(ang) * wheelRadius, 0);

    const hanger = new THREE.Mesh(hangerGeo, ferrisSteelMat);
    hanger.position.y = -0.35;
    const cabin = new THREE.Mesh(cabinGeo, i % 2 === 0 ? gondolaRedMat : gondolaGreenMat);
    cabin.position.y = -0.92;
    cabin.castShadow = true;
    const roof = new THREE.Mesh(cabinRoofGeo, ferrisGoldMat);
    roof.position.y = -0.45;
    const cabinGlow = new THREE.Mesh(cabinGlowGeo, warmWindowMat);
    cabinGlow.position.y = -0.86;

    gondolaPivot.add(hanger, cabin, roof, cabinGlow);
    wheelRotor.add(gondolaPivot);
    gondolas.push(gondolaPivot);
  }

  // 30 Twinkling Rim Bulbs via InstancedMesh
  const ferrisBulbCount = 30;
  const ferrisBulbs = new THREE.InstancedMesh(fBulbGeo, ferrisBulbMat, ferrisBulbCount);
  const fPalette = [0xfbbf24, 0xff5a5f, 0x7dd3fc, 0x34d399];
  const fBaseColors: THREE.Color[] = [];
  const fDummy = new THREE.Object3D();
  for (let i = 0; i < ferrisBulbCount; i++) {
    const a = (i / ferrisBulbCount) * Math.PI * 2;
    fDummy.position.set(Math.cos(a) * (wheelRadius + 0.16), Math.sin(a) * (wheelRadius + 0.16), 0.62);
    fDummy.updateMatrix();
    ferrisBulbs.setMatrixAt(i, fDummy.matrix);
    const col = new THREE.Color(fPalette[i % fPalette.length]);
    fBaseColors.push(col);
    ferrisBulbs.setColorAt(i, col);
  }
  ferrisBulbs.instanceMatrix.needsUpdate = true;
  if (ferrisBulbs.instanceColor) ferrisBulbs.instanceColor.needsUpdate = true;
  ferrisBulbs.computeBoundingSphere();
  wheelRotor.add(ferrisBulbs);

  const ferrisLight = new THREE.PointLight(0xfbbf24, 24, 22, 1.6);
  ferrisLight.position.set(0, hubHeight, 1.8);
  ferrisGroup.add(wheelRotor, ferrisLight);
  scene.add(ferrisGroup);
  colliders.push({ x: 14.2, z: -17.2, radius: 3.1 });

  // =========================================================================
  // 3. Carol & Music Corner (-9.2, 0, 15.2) with Garland Arch, Gramophone & Notes
  // =========================================================================
  const carolPos = { x: -9.2, z: 15.2 };
  const carolGroup = new THREE.Group();
  carolGroup.position.set(carolPos.x, 0, carolPos.z);
  carolGroup.rotation.y = Math.PI * 0.24;

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.78 });
  const stageTrimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.75 });
  const carolSignMat = new THREE.MeshStandardMaterial({
    map: textures.carolSignAlbedo,
    roughness: 0.35,
  });
  const pineGarlandMat = new THREE.MeshStandardMaterial({ color: 0x0f513d, roughness: 0.82 });
  const musicGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.9,
  });
  const musicIceMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  materials.push(deckMat, stageTrimMat, carolSignMat, pineGarlandMat, musicGoldMat, musicIceMat);

  const stageGeo = new THREE.CylinderGeometry(2.35, 2.55, 0.24, 20);
  const stagePostGeo = new THREE.CylinderGeometry(0.11, 0.13, 3.1, 10);
  const carolArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.85, 2.95, -0.4),
    new THREE.Vector3(-0.95, 3.55, -0.4),
    new THREE.Vector3(0, 3.78, -0.4),
    new THREE.Vector3(0.95, 3.55, -0.4),
    new THREE.Vector3(1.85, 2.95, -0.4),
  ]);
  const carolBeamGeo = new THREE.TubeGeometry(carolArchCurve, 24, 0.11, 8, false);
  const carolSignGeo = new THREE.BoxGeometry(2.25, 0.66, 0.1);
  const gramBoxGeo = new THREE.BoxGeometry(0.56, 0.45, 0.56);
  const hornGeo = new THREE.ConeGeometry(0.32, 0.56, 14, 1, true);
  const chimeBarGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.78, 8);
  const chimeFrameGeo = new THREE.BoxGeometry(1.1, 0.07, 0.07);
  geometries.push(
    stageGeo,
    stagePostGeo,
    carolBeamGeo,
    carolSignGeo,
    gramBoxGeo,
    hornGeo,
    chimeBarGeo,
    chimeFrameGeo,
  );

  const stageDeck = new THREE.Mesh(stageGeo, deckMat);
  stageDeck.position.y = 0.12;
  stageDeck.receiveShadow = true;
  carolGroup.add(stageDeck);

  for (const sx of [-1.85, 1.85]) {
    const post = new THREE.Mesh(stagePostGeo, deckMat);
    post.position.set(sx, 1.55, -0.4);
    post.castShadow = true;
    carolGroup.add(post);
  }
  const cArch = new THREE.Mesh(carolBeamGeo, pineGarlandMat);
  const cSign = new THREE.Mesh(carolSignGeo, carolSignMat);
  cSign.position.set(0, 3.28, -0.28);
  carolGroup.add(cArch, cSign);

  // Vintage Gramophone + Interactive Chime Rack
  const gramBase = new THREE.Mesh(gramBoxGeo, deckMat);
  gramBase.position.set(-0.65, 0.92, 0.15);
  const gramPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.52, 10), deckMat);
  geometries.push(gramPedestal.geometry);
  gramPedestal.position.set(-0.65, 0.48, 0.15);
  const gramHorn = new THREE.Mesh(hornGeo, musicGoldMat);
  gramHorn.position.set(-0.65, 1.38, 0.28);
  gramHorn.rotation.x = Math.PI * 0.36;
  gramHorn.userData = {
    interactiveType: 'music-chime',
    bellIndex: 2,
    chimeLabel: 'Carol Corner gramophone chimed!',
  };
  interactiveObjects.push(gramHorn);

  const chimeStandL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.45, 8), stageTrimMat);
  const chimeStandR = new THREE.Mesh(chimeStandL.geometry, stageTrimMat);
  geometries.push(chimeStandL.geometry);
  chimeStandL.position.set(0.25, 0.95, 0.25);
  chimeStandR.position.set(1.25, 0.95, 0.25);
  const chimeTopBar = new THREE.Mesh(chimeFrameGeo, stageTrimMat);
  chimeTopBar.position.set(0.75, 1.66, 0.25);
  carolGroup.add(gramBase, gramPedestal, gramHorn, chimeStandL, chimeStandR, chimeTopBar);

  const carolChimeBars: THREE.Mesh[] = [];
  for (let b = 0; b < 5; b++) {
    const bar = new THREE.Mesh(chimeBarGeo, b % 2 === 0 ? musicGoldMat : railMat);
    bar.position.set(0.38 + b * 0.185, 1.25 - b * 0.04, 0.25);
    bar.scale.y = 1 - b * 0.12;
    bar.userData = {
      interactiveType: 'music-chime',
      bellIndex: b,
      chimeLabel: 'Carol Corner chimes played a winter note!',
    };
    interactiveObjects.push(bar);
    carolGroup.add(bar);
    carolChimeBars.push(bar);
  }

  // Animated Floating Musical Light Motes above Carol Corner
  const noteGroup = new THREE.Group();
  const noteHeadGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const noteStemGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.32, 6);
  const noteFlagGeo = new THREE.BoxGeometry(0.14, 0.06, 0.025);
  geometries.push(noteHeadGeo, noteStemGeo, noteFlagGeo);
  const floatingNotes: { mesh: THREE.Group; phase: number; baseX: number; baseZ: number }[] = [];
  for (let n = 0; n < 6; n++) {
    const nGrp = new THREE.Group();
    const head = new THREE.Mesh(noteHeadGeo, n % 2 === 0 ? warmWindowMat : musicIceMat);
    const stem = new THREE.Mesh(noteStemGeo, n % 2 === 0 ? warmWindowMat : musicIceMat);
    stem.position.set(0.08, 0.16, 0);
    const flag = new THREE.Mesh(noteFlagGeo, n % 2 === 0 ? warmWindowMat : musicIceMat);
    flag.position.set(0.15, 0.3, 0);
    nGrp.add(head, stem, flag);
    const bx = (n - 2.5) * 0.55;
    const bz = ((n % 3) - 1) * 0.45;
    nGrp.position.set(bx, 2.2 + (n % 2) * 0.4, bz);
    noteGroup.add(nGrp);
    floatingNotes.push({ mesh: nGrp, phase: n * 1.15, baseX: bx, baseZ: bz });
  }
  const carolLight = new THREE.PointLight(0x7dd3fc, 16, 12, 1.7);
  carolLight.position.set(0, 2.8, 0.5);
  carolGroup.add(noteGroup, carolLight);
  scene.add(carolGroup);
  colliders.push({ x: carolPos.x, z: carolPos.z, radius: 2.55 });

  // =========================================================================
  // 4. Companion Reindeer Snowy Pen / Clearing (12.5, 0, 11.5)
  // =========================================================================
  const penCenter = { x: 12.5, z: 11.5 };
  const penGroup = new THREE.Group();
  penGroup.position.set(penCenter.x, 0, penCenter.z);
  penGroup.rotation.y = -Math.PI * 0.72;

  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.82 });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xe2eefc, roughness: 0.86 });
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 });
  materials.push(fenceWoodMat, snowCapMat, hayMat);

  const postGeo = new THREE.CylinderGeometry(0.08, 0.095, 1.05, 8);
  const railBarGeo = new THREE.BoxGeometry(2.15, 0.08, 0.08);
  const hayGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const carrotTreatGeo = new THREE.ConeGeometry(0.045, 0.24, 6);
  geometries.push(postGeo, railBarGeo, hayGeo, carrotTreatGeo);

  const postPositions: [number, number][] = [
    [-2.1, -1.6],
    [0, -1.6],
    [2.1, -1.6],
    [-2.1, 0.6],
    [2.1, 0.6],
  ];
  postPositions.forEach(([px, pz], idx) => {
    const p = new THREE.Mesh(postGeo, fenceWoodMat);
    p.position.set(px, 0.525, pz);
    p.castShadow = true;
    penGroup.add(p);
    if (idx === 3 || idx === 4) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), warmWindowMat);
      geometries.push(lantern.geometry);
      lantern.position.set(px, 1.12, pz);
      penGroup.add(lantern);
    }
  });

  // Back & side split-rail fences (leaving front toward promenade open for clear view)
  for (const ry of [0.38, 0.78]) {
    for (const rx of [-1.05, 1.05]) {
      const rBack = new THREE.Mesh(railBarGeo, fenceWoodMat);
      rBack.position.set(rx, ry, -1.6);
      penGroup.add(rBack);
    }
    for (const sx of [-2.1, 2.1]) {
      const rSide = new THREE.Mesh(railBarGeo, fenceWoodMat);
      rSide.position.set(sx, ry, -0.5);
      rSide.rotation.y = Math.PI / 2;
      penGroup.add(rSide);
    }
  }

  const hayBale = new THREE.Mesh(hayGeo, hayMat);
  hayBale.position.set(-0.95, 0.28, -0.65);
  hayBale.scale.set(1.25, 0.75, 1.1);
  penGroup.add(hayBale);

  const adultDeer = buildCompanionReindeer(1.08, 4, geometries, materials, interactiveObjects);
  adultDeer.group.position.set(0.55, 0, -0.35);
  adultDeer.group.rotation.y = 0.25;

  const fawnDeer = buildCompanionReindeer(0.76, 5, geometries, materials, interactiveObjects);
  fawnDeer.group.position.set(-0.65, 0, 0.25);
  fawnDeer.group.rotation.y = -0.35;

  const penLight = new THREE.PointLight(0xfbbf24, 12, 9, 1.8);
  penLight.position.set(0, 1.5, 0.4);
  penGroup.add(adultDeer.group, fawnDeer.group, penLight);
  scene.add(penGroup);
  colliders.push({ x: penCenter.x, z: penCenter.z, radius: 2.35 });

  // =========================================================================
  // 5. Friendly Park Visitors (4 Strolling Path Walkers + 3 Cozy Hangout Visitors)
  // =========================================================================
  interface StrollingWalker {
    rig: ReturnType<typeof buildFestiveVisitor>;
    radius: number;
    angle: number;
    speed: number;
    collider: ColliderCircle;
  }
  const walkers: StrollingWalker[] = [];

  const walkerConfigs: { outfit: VisitorOutfit; radius: number; angle: number; speed: number }[] = [
    {
      outfit: { coatColor: 0xbe123c, scarfColor: 0xfef08a, hatColor: 0x0f172a, skinColor: 0xfdba74, hasLantern: true },
      radius: 11.4,
      angle: 0.4,
      speed: 0.11,
    },
    {
      outfit: { coatColor: 0x0369a1, scarfColor: 0xff5a5f, hatColor: 0x0f766e, skinColor: 0xfed7aa },
      radius: 12.1,
      angle: 2.1,
      speed: -0.095,
    },
    {
      outfit: { coatColor: 0x0f766e, scarfColor: 0xfbbf24, hatColor: 0xdc2626, skinColor: 0xe2a878, hasLantern: true },
      radius: 11.6,
      angle: 3.9,
      speed: 0.1,
    },
    {
      outfit: { coatColor: 0x6d28d9, scarfColor: 0x7dd3fc, hatColor: 0xfbbf24, skinColor: 0xfdba74 },
      radius: 11.9,
      angle: 5.3,
      speed: -0.105,
    },
  ];

  walkerConfigs.forEach((cfg) => {
    const rig = buildFestiveVisitor(cfg.outfit, geometries, materials);
    const x = Math.cos(cfg.angle) * cfg.radius;
    const z = Math.sin(cfg.angle) * cfg.radius;
    rig.group.position.set(x, 0, z);
    scene.add(rig.group);
    const col: ColliderCircle = { x, z, radius: 0.56 };
    colliders.push(col);
    walkers.push({ rig, radius: cfg.radius, angle: cfg.angle, speed: cfg.speed, collider: col });
  });

  // 3 Stationary Cozy Hangout Visitors (Campfire, Hot Cocoa Patio, Carol Corner)
  interface StandingVisitor {
    rig: ReturnType<typeof buildFestiveVisitor>;
    phase: number;
    baseRotY: number;
  }
  const standingVisitors: StandingVisitor[] = [];
  const standingSpecs: { outfit: VisitorOutfit; x: number; z: number; lookX: number; lookZ: number; phase: number }[] = [
    {
      // Warming near Campfire (-9.5, -5.5)
      outfit: { coatColor: 0xb45309, scarfColor: 0x7dd3fc, hatColor: 0x991b1b, skinColor: 0xfdba74 },
      x: -7.9,
      z: -4.8,
      lookX: -9.5,
      lookZ: -5.5,
      phase: 0.3,
    },
    {
      // Holding mug at Hot Cocoa & Treats patio
      outfit: { coatColor: 0x1d4ed8, scarfColor: 0xfef08a, hatColor: 0xdc2626, skinColor: 0xe2a878, hasCocoaMug: true },
      x: 13.7,
      z: -3.4,
      lookX: 15.8,
      lookZ: -5.0,
      phase: 1.7,
    },
    {
      // Enjoying music at Carol & Music Corner (-9.2, 15.2)
      outfit: { coatColor: 0x047857, scarfColor: 0xff5a5f, hatColor: 0x1e293b, skinColor: 0xfed7aa },
      x: -6.9,
      z: 13.6,
      lookX: -9.2,
      lookZ: 15.2,
      phase: 2.8,
    },
  ];

  standingSpecs.forEach((sp) => {
    const rig = buildFestiveVisitor(sp.outfit, geometries, materials);
    rig.group.position.set(sp.x, 0, sp.z);
    rig.group.lookAt(sp.lookX, 0, sp.lookZ);
    scene.add(rig.group);
    colliders.push({ x: sp.x, z: sp.z, radius: 0.56 });
    standingVisitors.push({ rig, phase: sp.phase, baseRotY: rig.group.rotation.y });
  });

  // =========================================================================
  // 6. Swaying Festive Promenade Banners & Ambient Drifting Sparkle Motes
  // =========================================================================
  const bannerPoleMat = new THREE.MeshStandardMaterial({ color: 0x162138, roughness: 0.35, metalness: 0.85 });
  const bannerClothRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const bannerClothGreenMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  materials.push(bannerPoleMat, bannerClothRedMat, bannerClothGreenMat);

  const bPoleGeo = new THREE.CylinderGeometry(0.055, 0.075, 3.6, 8);
  const bArmGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6);
  bArmGeo.rotateZ(Math.PI / 2);
  const bClothGeo = new THREE.PlaneGeometry(0.72, 1.35, 2, 4);
  geometries.push(bPoleGeo, bArmGeo, bClothGeo);

  const swayingBanners: { cloth: THREE.Mesh; phase: number }[] = [];
  const bannerSpots: [number, number, number][] = [
    [-2.15, 11.4, 0],
    [2.15, 11.4, Math.PI],
    [-2.15, -11.4, 0],
    [2.15, -11.4, Math.PI],
  ];
  bannerSpots.forEach(([bx, bz, rotY], idx) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, 0, bz);
    bGrp.rotation.y = rotY;
    const pole = new THREE.Mesh(bPoleGeo, bannerPoleMat);
    pole.position.y = 1.8;
    const arm = new THREE.Mesh(bArmGeo, trainBrassMat);
    arm.position.set(0.42, 3.42, 0);
    const cloth = new THREE.Mesh(bClothGeo, idx % 2 === 0 ? bannerClothRedMat : bannerClothGreenMat);
    cloth.position.set(0.45, 2.72, 0);
    bGrp.add(pole, arm, cloth);
    scene.add(bGrp);
    colliders.push({ x: bx, z: bz, radius: 0.35 });
    swayingBanners.push({ cloth, phase: idx * 1.3 });
  });

  // Low-altitude drifting golden park sparkle motes
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 4.5 + Math.random() * 19.5;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = 0.7 + Math.random() * 4.5;
    motePos[i * 3 + 2] = Math.sin(a) * r;
    motePhase[i] = Math.random() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.2,
    color: 0xfef08a,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(moteGeo);
  materials.push(moteMat);
  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.frustumCulled = false;
  scene.add(motePoints);

  // =========================================================================
  // Update Loop (Zero GC)
  // =========================================================================
  const _tPos = new THREE.Vector3();
  const _tAhead = new THREE.Vector3();
  const _colorTmp = new THREE.Color();

  function positionTrainUnit(
    group: THREE.Group,
    col: ColliderCircle,
    theta: number,
  ) {
    const x = Math.cos(theta) * trainTrackRadius;
    const z = Math.sin(theta) * trainTrackRadius;
    const ax = Math.cos(theta + 0.06) * trainTrackRadius;
    const az = Math.sin(theta + 0.06) * trainTrackRadius;
    _tPos.set(x, 0.09, z);
    _tAhead.set(ax, 0.09, az);
    group.position.copy(_tPos);
    group.lookAt(_tAhead);
    col.x = x;
    col.z = z;
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean) {
    const dt = Math.min(delta, 0.05);

    // 1. Toy Train around tree
    const trainTheta = elapsed * (reducedMotion ? 0.14 : 0.42);
    positionTrainUnit(locoGroup, locoCol, trainTheta);
    positionTrainUnit(car1Group, car1Col, trainTheta - 0.23);
    positionTrainUnit(car2Group, car2Col, trainTheta - 0.44);

    if (!reducedMotion) {
      for (const w of trainWheels) {
        w.rotation.x += dt * 7.2;
      }
      // Smokestack puffs rising above locomotive stack
      const stackWorldX = locoGroup.position.x + Math.sin(locoGroup.rotation.y) * 0.38;
      const stackWorldZ = locoGroup.position.z + Math.cos(locoGroup.rotation.y) * 0.38;
      const pAttr = puffGeo.attributes.position as THREE.BufferAttribute;
      const pArr = pAttr.array as Float32Array;
      for (let i = 0; i < puffCount; i++) {
        puffAge[i] += dt * 0.55;
        if (puffAge[i] >= 1) {
          puffAge[i] = 0;
          pArr[i * 3] = stackWorldX;
          pArr[i * 3 + 1] = 0.92;
          pArr[i * 3 + 2] = stackWorldZ;
        } else {
          pArr[i * 3 + 1] += dt * 1.45;
          pArr[i * 3] += Math.sin(elapsed * 2 + i) * dt * 0.25;
          pArr[i * 3 + 2] += Math.cos(elapsed * 2 + i) * dt * 0.25;
        }
      }
      pAttr.needsUpdate = true;
    }

    // 2. Ferris Wheel slow rotation + upright gondolas + twinkling lights
    const wheelAngle = elapsed * (reducedMotion ? 0.06 : 0.22);
    wheelRotor.rotation.z = wheelAngle;
    for (const g of gondolas) {
      g.rotation.z = -wheelAngle;
    }
    for (let i = 0; i < ferrisBulbCount; i++) {
      const tw = 0.55 + 0.45 * Math.sin(elapsed * (reducedMotion ? 0.6 : 3.2) + i * 0.65);
      _colorTmp.copy(fBaseColors[i]).multiplyScalar(tw);
      ferrisBulbs.setColorAt(i, _colorTmp);
    }
    if (ferrisBulbs.instanceColor) ferrisBulbs.instanceColor.needsUpdate = true;

    // 3. Strolling Path Visitors + dynamic colliders
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      w.angle += w.speed * dt * (reducedMotion ? 0.35 : 1.0);
      const wx = Math.cos(w.angle) * w.radius;
      const wz = Math.sin(w.angle) * w.radius;
      const dirSign = w.speed >= 0 ? 1 : -1;
      const ax = Math.cos(w.angle + dirSign * 0.05) * w.radius;
      const az = Math.sin(w.angle + dirSign * 0.05) * w.radius;

      w.rig.group.position.set(wx, reducedMotion ? 0 : Math.abs(Math.sin(elapsed * 4.8 + i)) * 0.035, wz);
      w.rig.group.lookAt(ax, w.rig.group.position.y, az);
      w.collider.x = wx;
      w.collider.z = wz;

      if (!reducedMotion) {
        const stride = Math.sin(elapsed * 4.8 + i * 1.4) * 0.36;
        w.rig.leftLeg.rotation.x = stride;
        w.rig.rightLeg.rotation.x = -stride;
        w.rig.leftArm.rotation.x = -stride * 0.7;
        w.rig.rightArm.rotation.x = stride * 0.5;
      }
    }

    // 4. Cozy Standing Visitors subtle idle sway
    if (!reducedMotion) {
      for (const sv of standingVisitors) {
        sv.rig.headGroup.rotation.y = Math.sin(elapsed * 0.9 + sv.phase) * 0.24;
        sv.rig.group.rotation.y = sv.baseRotY + Math.sin(elapsed * 0.6 + sv.phase) * 0.05;
      }
    }

    // 5. Companion Reindeer subtle grazing/nodding & tail wag
    if (!reducedMotion) {
      adultDeer.neckPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.14;
      adultDeer.neckPivot.rotation.y = Math.cos(elapsed * 0.75) * 0.16;
      adultDeer.tailMesh.rotation.z = Math.sin(elapsed * 6.0) * 0.18;

      fawnDeer.neckPivot.rotation.x = Math.cos(elapsed * 1.45) * 0.16;
      fawnDeer.neckPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.2;
      fawnDeer.tailMesh.rotation.z = Math.cos(elapsed * 7.2) * 0.22;
    }

    // 6. Carol Corner floating musical notes & subtle banner sway
    if (!reducedMotion) {
      for (const note of floatingNotes) {
        note.mesh.position.y = 2.15 + Math.sin(elapsed * 1.8 + note.phase) * 0.35;
        note.mesh.position.x = note.baseX + Math.cos(elapsed * 1.1 + note.phase) * 0.12;
        note.mesh.rotation.y = elapsed * 0.9 + note.phase;
      }
      for (const b of swayingBanners) {
        b.cloth.rotation.x = Math.sin(elapsed * 1.65 + b.phase) * 0.09;
      }
      const mAttr = moteGeo.attributes.position as THREE.BufferAttribute;
      const mArr = mAttr.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        mArr[i * 3 + 1] += Math.sin(elapsed * 1.4 + motePhase[i]) * dt * 0.32;
      }
      mAttr.needsUpdate = true;
    }
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    update,
    dispose,
  };
}
