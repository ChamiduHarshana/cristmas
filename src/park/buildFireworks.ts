import * as THREE from 'three';

const BURST_PALETTE = [
  0xff5a5f, // Holly Red
  0xfbbf24, // Fairy Gold
  0x7dd3fc, // Ice Blue
  0x34d399, // Pine Evergreen
  0xf8fafc, // Snow White
];

const PARTICLES_PER_BURST = 72;
const MAX_BURSTS = 5;

interface BurstSlot {
  active: boolean;
  age: number;
  lifetime: number;
  origin: THREE.Vector3;
  velocities: Float32Array;
  baseColor: THREE.Color;
  geometry: THREE.BufferGeometry;
  material: THREE.PointsMaterial;
  points: THREE.Points;
}

export interface FireworksHandle {
  launchSalvo: (count?: number) => void;
  update: (delta: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function buildFireworksSystem(
  scene: THREE.Scene,
  spriteTexture: THREE.CanvasTexture,
): FireworksHandle {
  const slots: BurstSlot[] = [];

  for (let s = 0; s < MAX_BURSTS; s++) {
    const positions = new Float32Array(PARTICLES_PER_BURST * 3);
    const velocities = new Float32Array(PARTICLES_PER_BURST * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      size: 0.58,
      map: spriteTexture,
      color: BURST_PALETTE[s % BURST_PALETTE.length],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    const points = new THREE.Points(geometry, material);
    points.visible = false;
    points.frustumCulled = false;
    scene.add(points);

    slots.push({
      active: false,
      age: 0,
      lifetime: 2.1,
      origin: new THREE.Vector3(),
      velocities,
      baseColor: new THREE.Color(BURST_PALETTE[s % BURST_PALETTE.length]),
      geometry,
      material,
      points,
    });
  }

  let nextSlot = 0;

  function spawnOne(angleOffset: number) {
    const slot = slots[nextSlot];
    nextSlot = (nextSlot + 1) % MAX_BURSTS;

    const dist = 6 + Math.random() * 11;
    const height = 18 + Math.random() * 8.5;
    slot.origin.set(Math.cos(angleOffset) * dist, height, Math.sin(angleOffset) * dist);
    slot.age = 0;
    slot.lifetime = 1.9 + Math.random() * 0.5;
    slot.active = true;
    slot.points.visible = true;

    const colHex = BURST_PALETTE[Math.floor(Math.random() * BURST_PALETTE.length)];
    slot.baseColor.setHex(colHex);
    slot.material.color.copy(slot.baseColor);
    slot.material.opacity = 1;

    const posAttr = slot.geometry.attributes.position as THREE.BufferAttribute;
    const posArr = posAttr.array as Float32Array;
    for (let i = 0; i < PARTICLES_PER_BURST; i++) {
      posArr[i * 3] = slot.origin.x;
      posArr[i * 3 + 1] = slot.origin.y;
      posArr[i * 3 + 2] = slot.origin.z;

      const u = Math.random();
      const v = Math.random();
      const theta = u * 2 * Math.PI;
      const phi = Math.acos(2 * v - 1);
      const speed = 4.2 + Math.random() * 4.4;

      slot.velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      slot.velocities[i * 3 + 1] = Math.cos(phi) * speed + 1.2;
      slot.velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    posAttr.needsUpdate = true;
  }

  function launchSalvo(count = 2) {
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < Math.min(count, MAX_BURSTS); i++) {
      spawnOne(baseAngle + (i * Math.PI * 2) / Math.max(1, count));
    }
  }

  function update(delta: number, reducedMotion: boolean) {
    const dt = Math.min(delta, 0.05);
    const drag = reducedMotion ? 0.94 : 0.965;
    const gravity = reducedMotion ? 1.2 : 3.2;

    for (const slot of slots) {
      if (!slot.active) continue;
      slot.age += dt;
      const t = slot.age / slot.lifetime;
      if (t >= 1) {
        slot.active = false;
        slot.points.visible = false;
        continue;
      }

      const posAttr = slot.geometry.attributes.position as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;
      for (let i = 0; i < PARTICLES_PER_BURST; i++) {
        const idx = i * 3;
        slot.velocities[idx] *= drag;
        slot.velocities[idx + 1] = slot.velocities[idx + 1] * drag - gravity * dt;
        slot.velocities[idx + 2] *= drag;

        posArr[idx] += slot.velocities[idx] * dt;
        posArr[idx + 1] += slot.velocities[idx + 1] * dt;
        posArr[idx + 2] += slot.velocities[idx + 2] * dt;
      }
      posAttr.needsUpdate = true;

      slot.material.opacity = Math.max(0, 1 - t * t);
    }
  }

  function dispose() {
    for (const slot of slots) {
      slot.geometry.dispose();
      slot.material.dispose();
    }
  }

  return {
    launchSalvo,
    update,
    dispose,
  };
}
