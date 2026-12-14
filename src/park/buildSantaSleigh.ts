import * as THREE from 'three';
import type { ProceduralTextures } from './materials';
import type { ColliderCircle, SantaFlightPhase } from './types';
import { CASTLE_LANDING_SPOT } from './buildWinterCastle';

export interface SantaSleighHandle {
  group: THREE.Group;
  getWorldPosition: (out: THREE.Vector3) => THREE.Vector3;
  getPhase: () => SantaFlightPhase;
  triggerLandingSequence: () => boolean;
  update: (elapsed: number, delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function buildReindeer(
  furMat: THREE.Material,
  antlerMat: THREE.Material,
  harnessMat: THREE.Material,
  noseMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const deer = new THREE.Group();

  const bodyGeo = new THREE.CapsuleGeometry(0.18, 0.56, 6, 10);
  bodyGeo.rotateX(Math.PI / 2);
  const neckGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.36, 8);
  const headGeo = new THREE.BoxGeometry(0.16, 0.15, 0.28);
  const legGeo = new THREE.CylinderGeometry(0.038, 0.03, 0.38, 6);
  const antlerGeo = new THREE.CylinderGeometry(0.015, 0.022, 0.28, 6);
  const noseGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const harnessGeo = new THREE.TorusGeometry(0.19, 0.025, 6, 12);
  geometries.push(bodyGeo, neckGeo, headGeo, legGeo, antlerGeo, noseGeo, harnessGeo);

  const body = new THREE.Mesh(bodyGeo, furMat);
  const neck = new THREE.Mesh(neckGeo, furMat);
  neck.position.set(0, 0.2, 0.3);
  neck.rotation.x = 0.45;

  const head = new THREE.Mesh(headGeo, furMat);
  head.position.set(0, 0.36, 0.44);

  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.35, 0.6);

  const harness = new THREE.Mesh(harnessGeo, harnessMat);
  harness.position.set(0, 0.02, 0.15);

  const antL = new THREE.Mesh(antlerGeo, antlerMat);
  antL.position.set(-0.08, 0.54, 0.38);
  antL.rotation.set(-0.2, 0, 0.35);
  const antR = new THREE.Mesh(antlerGeo, antlerMat);
  antR.position.set(0.08, 0.54, 0.38);
  antR.rotation.set(-0.2, 0, -0.35);

  const legOffsets: [number, number, number][] = [
    [-0.1, -0.22, 0.22],
    [0.1, -0.22, 0.22],
    [-0.1, -0.22, -0.22],
    [0.1, -0.22, -0.22],
  ];
  legOffsets.forEach(([lx, ly, lz], idx) => {
    const leg = new THREE.Mesh(legGeo, furMat);
    leg.position.set(lx, ly, lz);
    leg.rotation.x = idx < 2 ? -0.45 : 0.45;
    deer.add(leg);
  });

  deer.add(body, neck, head, nose, harness, antL, antR);
  return deer;
}

export function buildSantaSleigh(
  scene: THREE.Scene,
  textures: ProceduralTextures,
  colliders?: ColliderCircle[],
): SantaSleighHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const rootGroup = new THREE.Group();

  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.28,
    metalness: 0.35,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.18,
    metalness: 0.92,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfdba74,
    roughness: 0.65,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.25,
  });
  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.88,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a28,
    roughness: 0.82,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xd6bfa2,
    roughness: 0.7,
  });
  const leadNoseMat = new THREE.MeshBasicMaterial({ color: 0xff3b3f });
  const darkNoseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  materials.push(
    crimsonMat,
    goldMat,
    whiteTrimMat,
    skinMat,
    bootMat,
    sackMat,
    furMat,
    antlerMat,
    leadNoseMat,
    darkNoseMat,
  );

  // Sleigh Hull & Curved Gold Runners
  const sleighMesh = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(1.35, 0.68, 2.25);
  const railGeo = new THREE.BoxGeometry(1.42, 0.14, 2.32);
  const dashGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.8, 12, 1, false, 0, Math.PI);
  dashGeo.rotateZ(Math.PI / 2);
  const seatGeo = new THREE.BoxGeometry(1.16, 0.24, 0.52);

  const runnerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -1.35),
    new THREE.Vector3(0, 0, 1.05),
    new THREE.Vector3(0, 0.24, 1.48),
    new THREE.Vector3(0, 0.58, 1.65),
  ]);
  const runnerGeo = new THREE.TubeGeometry(runnerCurve, 24, 0.055, 8, false);
  const sackGeo = new THREE.DodecahedronGeometry(0.56, 1);
  const giftGeo = new THREE.BoxGeometry(0.36, 0.34, 0.36);
  geometries.push(hullGeo, railGeo, dashGeo, seatGeo, runnerGeo, sackGeo, giftGeo);

  const hull = new THREE.Mesh(hullGeo, crimsonMat);
  hull.position.y = 0.56;
  const rail = new THREE.Mesh(railGeo, goldMat);
  rail.position.y = 0.92;
  const dash = new THREE.Mesh(dashGeo, crimsonMat);
  dash.position.set(0, 0.56, 1.12);
  const seat = new THREE.Mesh(seatGeo, bootMat);
  seat.position.set(0, 0.72, 0.12);

  for (const rx of [-0.62, 0.62]) {
    const runner = new THREE.Mesh(runnerGeo, goldMat);
    runner.position.set(rx, 0, 0);
    sleighMesh.add(runner);
  }

  const toySack = new THREE.Mesh(sackGeo, sackMat);
  toySack.position.set(-0.18, 1.08, -0.64);
  const sleighGift = new THREE.Mesh(giftGeo, goldMat);
  sleighGift.position.set(0.32, 1.04, -0.58);
  sleighGift.rotation.y = 0.4;

  // Santa Claus Figure
  const santa = new THREE.Group();
  const torsoGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.72, 12);
  const beltGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.1, 12);
  const collarGeo = new THREE.TorusGeometry(0.24, 0.075, 8, 14);
  const headGeo = new THREE.SphereGeometry(0.2, 12, 12);
  const beardGeo = new THREE.ConeGeometry(0.18, 0.32, 10);
  const capGeo = new THREE.ConeGeometry(0.2, 0.38, 10);
  const pomGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const armGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.48, 8);
  geometries.push(torsoGeo, beltGeo, collarGeo, headGeo, beardGeo, capGeo, pomGeo, armGeo);

  const torso = new THREE.Mesh(torsoGeo, crimsonMat);
  torso.position.y = 1.12;
  const belt = new THREE.Mesh(beltGeo, bootMat);
  belt.position.y = 0.98;
  const collar = new THREE.Mesh(collarGeo, whiteTrimMat);
  collar.position.y = 1.46;
  collar.rotation.x = Math.PI / 2;
  const sHead = new THREE.Mesh(headGeo, skinMat);
  sHead.position.y = 1.66;
  const beard = new THREE.Mesh(beardGeo, whiteTrimMat);
  beard.position.set(0, 1.5, 0.13);
  beard.rotation.x = Math.PI - 0.15;
  const cap = new THREE.Mesh(capGeo, crimsonMat);
  cap.position.set(0, 1.9, -0.05);
  cap.rotation.x = -0.25;
  const pom = new THREE.Mesh(pomGeo, whiteTrimMat);
  pom.position.set(0, 2.08, -0.14);

  const armL = new THREE.Mesh(armGeo, crimsonMat);
  armL.position.set(-0.3, 1.24, 0.22);
  armL.rotation.x = Math.PI * 0.35;
  const armR = new THREE.Mesh(armGeo, crimsonMat);
  armR.position.set(0.3, 1.24, 0.22);
  armR.rotation.x = Math.PI * 0.35;

  santa.add(torso, belt, collar, sHead, beard, cap, pom, armL, armR);
  santa.position.set(0, 0.05, 0.15);

  sleighMesh.add(hull, rail, dash, seat, toySack, sleighGift, santa);
  rootGroup.add(sleighMesh);

  // 4 Reindeer in Two Pairs + Harness Reins
  const reindeerPairs: THREE.Group[] = [];
  const reindeerConfigs: [number, number, number, boolean][] = [
    [-0.55, 0.35, 3.1, false],
    [0.55, 0.35, 3.1, false],
    [-0.55, 0.5, 4.9, true],
    [0.55, 0.5, 4.9, true],
  ];
  reindeerConfigs.forEach(([rx, ry, rz, isLead]) => {
    const deer = buildReindeer(
      furMat,
      antlerMat,
      goldMat,
      isLead ? leadNoseMat : darkNoseMat,
      geometries,
    );
    deer.position.set(rx, ry, rz);
    rootGroup.add(deer);
    reindeerPairs.push(deer);
  });

  // Harness Reins connecting Sleigh to Reindeer
  const reinPts = [
    new THREE.Vector3(-0.35, 1.15, 1.0),
    new THREE.Vector3(-0.55, 0.55, 3.1),
    new THREE.Vector3(-0.55, 0.7, 4.9),
  ];
  const reinPtsR = [
    new THREE.Vector3(0.35, 1.15, 1.0),
    new THREE.Vector3(0.55, 0.55, 3.1),
    new THREE.Vector3(0.55, 0.7, 4.9),
  ];
  const reinLGeo = new THREE.BufferGeometry().setFromPoints(reinPts);
  const reinRGeo = new THREE.BufferGeometry().setFromPoints(reinPtsR);
  const reinMat = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
  geometries.push(reinLGeo, reinRGeo);
  materials.push(reinMat);
  rootGroup.add(new THREE.Line(reinLGeo, reinMat), new THREE.Line(reinRGeo, reinMat));

  // Warm Beacon Light on Sleigh so it gleams clearly against the midnight sky & on ground
  const sleighLight = new THREE.PointLight(0xfbbf24, 38, 28, 1.6);
  sleighLight.position.set(0, 1.6, 0.5);
  rootGroup.add(sleighLight);

  scene.add(rootGroup);

  // Dynamic ground collider active only while Santa is descending near ground or landed
  const groundCollider: ColliderCircle = { x: 999, z: 999, radius: 1.9 };
  if (colliders) {
    colliders.push(groundCollider);
  }

  // Shimmering Golden Stardust Trail behind Santa's Sleigh
  const trailCount = 72;
  const trailPos = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMat = new THREE.PointsMaterial({
    size: 0.45,
    color: 0xfef08a,
    map: textures.snowflakeSprite,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  geometries.push(trailGeo);
  materials.push(trailMat);
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  trailPoints.frustumCulled = false;
  scene.add(trailPoints);

  // =========================================================================
  // Circling Overhead -> Smooth Descent -> Castle Courtyard Landing -> Takeoff
  // =========================================================================
  let phase: SantaFlightPhase = 'circling';
  let phaseTimer = 0;
  let orbitAngle = 0;

  const CIRCLE_DURATION = 16.0;
  const DESCEND_DURATION = 7.5;
  const LANDED_DURATION = 12.5;
  const TAKEOFF_DURATION = 6.5;

  const LAND_POS = new THREE.Vector3(
    CASTLE_LANDING_SPOT.x,
    CASTLE_LANDING_SPOT.y,
    CASTLE_LANDING_SPOT.z,
  );
  // Face South-West toward the Giant Castle Tree & Gatehouse once landed
  const LAND_DIR = new THREE.Vector3(-0.74, 0, 0.67).normalize();
  const LAND_TANGENT = LAND_DIR.clone().multiplyScalar(14);

  const hermiteP0 = new THREE.Vector3();
  const hermiteM0 = new THREE.Vector3();
  const hermiteP1 = new THREE.Vector3();
  const hermiteM1 = new THREE.Vector3();

  // Pre-allocated math helpers (zero GC in loop)
  const _pos = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _ahead = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _lookMatrix = new THREE.Matrix4();
  let trailWriteTimer = 0;

  function computeOrbitPoint(angle: number, outPos: THREE.Vector3, outTan?: THREE.Vector3) {
    // Wide oval sky loop spanning BOTH the main park and the Winter Castle
    const rx = 21.5;
    const rz = 23.0;
    const centerZ = -13.5;
    outPos.set(
      Math.cos(angle) * rx,
      19.0 + Math.sin(angle * 2) * 2.2,
      centerZ + Math.sin(angle) * rz + Math.sin(angle * 2) * 2.5,
    );
    if (outTan) {
      outTan.set(
        -Math.sin(angle) * rx,
        Math.cos(angle * 2) * 4.4,
        Math.cos(angle) * rz + Math.cos(angle * 2) * 5.0,
      );
    }
  }

  function evalHermite(
    p0: THREE.Vector3,
    m0: THREE.Vector3,
    p1: THREE.Vector3,
    m1: THREE.Vector3,
    u: number,
    outPos: THREE.Vector3,
    outTan: THREE.Vector3,
  ) {
    const u2 = u * u;
    const u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = u3 - 2 * u2 + u;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = u3 - u2;
    outPos
      .set(0, 0, 0)
      .addScaledVector(p0, h00)
      .addScaledVector(m0, h10)
      .addScaledVector(p1, h01)
      .addScaledVector(m1, h11);

    const dh00 = 6 * u2 - 6 * u;
    const dh10 = 3 * u2 - 4 * u + 1;
    const dh01 = -6 * u2 + 6 * u;
    const dh11 = 3 * u2 - 2 * u;
    outTan
      .set(0, 0, 0)
      .addScaledVector(p0, dh00)
      .addScaledVector(m0, dh10)
      .addScaledVector(p1, dh01)
      .addScaledVector(m1, dh11);
  }

  function startDescent() {
    phase = 'descending';
    phaseTimer = 0;
    hermiteP0.copy(_pos);
    // Use current forward direction scaled nicely for graceful gliding descent
    hermiteM0.copy(_tan);
    if (hermiteM0.lengthSq() < 0.001) {
      hermiteM0.set(0, 0, -1);
    }
    hermiteM0.normalize().multiplyScalar(22);
    hermiteP1.copy(LAND_POS);
    hermiteM1.copy(LAND_TANGENT);
  }

  function startTakeoff() {
    phase = 'takeoff';
    phaseTimer = 0;
    hermiteP0.copy(LAND_POS);
    hermiteM0.copy(LAND_DIR).multiplyScalar(16);
    orbitAngle += 1.45;
    computeOrbitPoint(orbitAngle, hermiteP1, _tan);
    hermiteM1.copy(_tan).normalize().multiplyScalar(24);
  }

  function triggerLandingSequence(): boolean {
    if (phase === 'landed') {
      phaseTimer = Math.min(phaseTimer, 2.0);
      return false;
    }
    if (phase === 'descending') {
      return true;
    }
    // From circling or takeoff, transition seamlessly into descending approach
    startDescent();
    return true;
  }

  function update(elapsed: number, delta: number, reducedMotion: boolean) {
    const dt = Math.min(delta, 0.05);
    const orbitSpeed = reducedMotion ? 0.09 : 0.25;
    phaseTimer += dt;

    if (phase === 'circling') {
      orbitAngle += orbitSpeed * dt;
      computeOrbitPoint(orbitAngle, _pos, _tan);
      if (phaseTimer >= CIRCLE_DURATION) {
        startDescent();
      }
    } else if (phase === 'descending') {
      const u = Math.min(1, phaseTimer / DESCEND_DURATION);
      // Smooth ease-in-out slightly while keeping continuous end tangent
      evalHermite(hermiteP0, hermiteM0, hermiteP1, hermiteM1, u, _pos, _tan);
      if (u >= 1) {
        phase = 'landed';
        phaseTimer = 0;
        _pos.copy(LAND_POS);
        _tan.copy(LAND_DIR);
      }
    } else if (phase === 'landed') {
      _pos.copy(LAND_POS);
      _tan.copy(LAND_DIR);
      if (phaseTimer >= LANDED_DURATION) {
        startTakeoff();
      }
    } else {
      const u = Math.min(1, phaseTimer / TAKEOFF_DURATION);
      evalHermite(hermiteP0, hermiteM0, hermiteP1, hermiteM1, u, _pos, _tan);
      if (u >= 1) {
        phase = 'circling';
        phaseTimer = 0;
        computeOrbitPoint(orbitAngle, _pos, _tan);
      }
    }

    rootGroup.position.copy(_pos);
    if (_tan.lengthSq() < 0.0001) {
      _tan.copy(LAND_DIR);
    }
    _ahead.copy(_pos).add(_tan);
    _lookMatrix.lookAt(_ahead, _pos, _up);
    rootGroup.quaternion.setFromRotationMatrix(_lookMatrix);

    // Activate ground collider only while sleigh is near ground level in the courtyard
    if (_pos.y < 2.8) {
      groundCollider.x = _pos.x + LAND_DIR.x * 1.4;
      groundCollider.z = _pos.z + LAND_DIR.z * 1.4;
    } else {
      groundCollider.x = 999;
      groundCollider.z = 999;
    }

    // Reindeer gallop while airborne vs. gentle rest nod while landed
    if (!reducedMotion) {
      const isGround = phase === 'landed';
      reindeerPairs.forEach((deer, idx) => {
        const baseY = idx >= 2 ? 0.5 : 0.35;
        if (isGround) {
          deer.position.y = baseY - 0.14 + Math.sin(elapsed * 2.2 + idx * 0.8) * 0.025;
          deer.rotation.x = Math.sin(elapsed * 1.6 + idx) * 0.05;
        } else {
          deer.position.y = baseY + Math.sin(elapsed * 6.5 + idx * 0.9) * 0.1;
          deer.rotation.x = Math.cos(elapsed * 6.5 + idx * 0.9) * 0.08;
        }
      });
    }

    // Shift stardust trail samples when airborne; softly settle when landed
    trailWriteTimer += delta;
    if (trailWriteTimer >= (reducedMotion ? 0.14 : 0.045)) {
      trailWriteTimer = 0;
      const attr = trailGeo.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = trailCount - 1; i > 0; i--) {
        arr[i * 3] = arr[(i - 1) * 3];
        arr[i * 3 + 1] = arr[(i - 1) * 3 + 1] - 0.018;
        arr[i * 3 + 2] = arr[(i - 1) * 3 + 2];
      }
      arr[0] = _pos.x + (Math.random() - 0.5) * 0.35;
      arr[1] = _pos.y + 0.55 + (Math.random() - 0.5) * 0.25;
      arr[2] = _pos.z + (Math.random() - 0.5) * 0.35;
      attr.needsUpdate = true;
    }
    trailMat.opacity = THREE.MathUtils.damp(
      trailMat.opacity,
      phase === 'landed' ? 0.28 : 0.85,
      3.5,
      dt,
    );
  }

  // Initialize trail points cleanly at start
  computeOrbitPoint(0, _pos, _tan);
  for (let i = 0; i < trailCount; i++) {
    trailPos[i * 3] = _pos.x;
    trailPos[i * 3 + 1] = _pos.y + 0.4;
    trailPos[i * 3 + 2] = _pos.z;
  }

  function getWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(rootGroup.position);
  }

  function getPhase(): SantaFlightPhase {
    return phase;
  }

  function dispose() {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  }

  return {
    group: rootGroup,
    getWorldPosition,
    getPhase,
    triggerLandingSequence,
    update,
    dispose,
  };
}
