export type PersonaId = 'winter-ranger' | 'snowflake-scout' | 'holiday-keeper' | 'custom';

export type SkyAmbience = 'starry' | 'aurora';

export type ParkAmbiencePreset = 'cozy' | 'festive' | 'quiet';

export interface CharacterPersona {
  id: PersonaId;
  roleTitle: string;
  displayName: string;
  description: string;
  eyeHeight: number;
  walkSpeed: number;
  lanternColor: string;
  accentHex: number;
}

export const CHARACTER_PRESETS: CharacterPersona[] = [
  {
    id: 'winter-ranger',
    roleTitle: 'Winter Ranger',
    displayName: 'Winter Ranger',
    description: 'Balanced eye level and steady lantern stride across snowy park avenues.',
    eyeHeight: 1.72,
    walkSpeed: 4.6,
    lanternColor: '#ff5a5f',
    accentHex: 0xff5a5f,
  },
  {
    id: 'snowflake-scout',
    roleTitle: 'Snowflake Scout',
    displayName: 'Snowflake Scout',
    description: 'Crisp ice-blue lantern glow with a lighter, nimble pace for exploring fast.',
    eyeHeight: 1.56,
    walkSpeed: 5.5,
    lanternColor: '#7dd3fc',
    accentHex: 0x7dd3fc,
  },
  {
    id: 'holiday-keeper',
    roleTitle: 'Holiday Keeper',
    displayName: 'Holiday Keeper',
    description: 'Warm golden fairy-light lantern and unhurried stroll beneath the pines.',
    eyeHeight: 1.66,
    walkSpeed: 3.9,
    lanternColor: '#fbbf24',
    accentHex: 0xfbbf24,
  },
];

export interface TeleportSpot {
  id: string;
  label: string;
  shortLabel: string;
  x: number;
  z: number;
  lookX: number;
  lookZ: number;
  accentColor: string;
}

export const TELEPORT_SPOTS: TeleportSpot[] = [
  {
    id: 'tree-plaza',
    label: 'Tree Plaza',
    shortLabel: 'Tree',
    x: 0,
    z: 14.5,
    lookX: 0,
    lookZ: 0,
    accentColor: '#fbbf24',
  },
  {
    id: 'campfire',
    label: 'Campfire & Snowman',
    shortLabel: 'Campfire',
    x: -6.3,
    z: -3.6,
    lookX: -9.5,
    lookZ: -5.5,
    accentColor: '#ff5a5f',
  },
  {
    id: 'pond-bridge',
    label: 'Ice Pond Bridge',
    shortLabel: 'Bridge',
    x: -11.3,
    z: 5.5,
    lookX: -14.5,
    lookZ: 5.5,
    accentColor: '#7dd3fc',
  },
  {
    id: 'cocoa-stall',
    label: 'Cocoa & Ferris',
    shortLabel: 'Cocoa',
    x: 11.8,
    z: -5.4,
    lookX: 15.6,
    lookZ: -5.4,
    accentColor: '#fbbf24',
  },
  {
    id: 'carol-arch',
    label: 'Carol Corner',
    shortLabel: 'Carol',
    x: -5.6,
    z: 12.6,
    lookX: -9.2,
    lookZ: 15.2,
    accentColor: '#34d399',
  },
  {
    id: 'castle-courtyard',
    label: 'Winter Castle',
    shortLabel: 'Castle',
    x: 0,
    z: -24.2,
    lookX: 0,
    lookZ: -35.2,
    accentColor: '#7dd3fc',
  },
];

export type SantaFlightPhase = 'circling' | 'descending' | 'landed' | 'takeoff';

export const SANTA_WORD = ['S', 'A', 'N', 'T', 'A'] as const;

export interface LetterSlotState {
  index: number;
  letter: string;
  collected: boolean;
}

export interface RadarLetterMarker {
  id: string;
  letter: string;
  x: number;
  z: number;
  landed: boolean;
}

export interface RadarGiftMarker {
  id: string;
  x: number;
  z: number;
  collected: boolean;
}

export interface ParkRadarSnapshot {
  playerX: number;
  playerZ: number;
  headingDeg: number;
  gifts: RadarGiftMarker[];
  letterDrops: RadarLetterMarker[];
  secretDoorUnlocked: boolean;
  inGiftRoom: boolean;
  santaDrop: {
    active: boolean;
    x: number;
    z: number;
  };
  santa: {
    x: number;
    z: number;
    phase: SantaFlightPhase;
  };
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
}

export interface WalkInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
}

export interface ParkTelemetry {
  headingDeg: number;
  distanceFromTree: number;
  santaVisibleOverhead: boolean;
  santaPhase: SantaFlightPhase;
  inGiftRoom: boolean;
  nearSecretDoor: boolean;
  secretDoorOpen: boolean;
  nearGiantGift: boolean;
  giantGiftOpened: boolean;
}

export interface ActivityToast {
  id: number;
  message: string;
}

export interface ParkGreeting {
  recipient: string;
  sender: string;
  note?: string;
}

export interface ParkWish {
  id: string;
  text: string;
  createdAt: number;
}
