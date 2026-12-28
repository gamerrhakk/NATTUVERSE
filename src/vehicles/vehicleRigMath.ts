// Pure math & classification helpers for GLB vehicle normalization, wheel detection, rarity spawning, and lighting roles (zero Three.js / DOM deps).

export type VehicleCategory =
  | 'auto'
  | 'bike'
  | 'hatch'
  | 'sedan'
  | 'coupe'
  | 'suv'
  | 'van'
  | 'bus'
  | 'truck'
  | 'emergency'
  | 'ev'
  | 'race';

export type VehicleRarity = 'common' | 'uncommon' | 'rare' | 'exotic' | 'track_only';

export type VehicleSoundProfile =
  | 'f1_v10'
  | 'gt_v8'
  | 'muscle_v8'
  | 'turbo_coupe'
  | 'ev_hyper'
  | 'ev_quiet'
  | 'diesel_bus'
  | 'diesel_truck'
  | 'diesel_suv'
  | 'auto_3w'
  | 'motocross_2t'
  | 'vintage_i4'
  | 'commuter_i4'
  | 'police_v6';

export type TurnSignalMode = 'off' | 'left' | 'right' | 'hazard';

export interface GlbBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface NormalizedGlbTransform {
  scale: number;
  autoYawRad: number;
  totalYawRad: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  rawLength: number;
  rawWidth: number;
  rawHeight: number;
  scaledLength: number;
  scaledWidth: number;
  scaledHeight: number;
}

export interface CategoryDefaults {
  category: VehicleCategory;
  lengthM: number;
  wheelRadiusM: number;
  massKg: number;
  maxSpeedKmh: number;
  engineForceN: number;
  brakeForceN: number;
  rarity: VehicleRarity;
  roadAllowed: boolean;
  soundProfile: VehicleSoundProfile;
  isPolice: boolean;
}

export interface WheelMountSpec {
  x: number;
  y: number;
  z: number;
  radiusM: number;
  widthM: number;
  isFront: boolean;
}

export type LightRole =
  | 'none'
  | 'headlight'
  | 'brake'
  | 'tail'
  | 'reverse'
  | 'indicator_left'
  | 'indicator_right'
  | 'indicator_any'
  | 'emergency_red'
  | 'emergency_blue';

export function isGlbFilename(name: string): boolean {
  return name.trim().toLowerCase().endsWith('.glb');
}

export function formatVehicleDisplayName(fileName: string): string {
  const base = fileName
    .split(/[\\/]/)
    .pop()!
    .replace(/\.glb$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Custom Vehicle';
  return base
    .split(' ')
    .slice(0, 5)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function classifyVehicleFilename(fileName: string): CategoryDefaults {
  const n = fileName.toLowerCase();
  if (/formula|f1/.test(n)) {
    return {
      category: 'race',
      lengthM: 5.2,
      wheelRadiusM: 0.36,
      massKg: 798,
      maxSpeedKmh: 318,
      engineForceN: 16200,
      brakeForceN: 24500,
      rarity: 'track_only',
      roadAllowed: false,
      soundProfile: 'f1_v10',
      isPolice: false,
    };
  }
  if (/gt-race|track-only/.test(n)) {
    return {
      category: 'race',
      lengthM: 4.74,
      wheelRadiusM: 0.35,
      massKg: 1280,
      maxSpeedKmh: 294,
      engineForceN: 16800,
      brakeForceN: 22000,
      rarity: 'track_only',
      roadAllowed: false,
      soundProfile: 'gt_v8',
      isPolice: false,
    };
  }
  if (/ambulance|police|fire|rescue|patrol|emergency|mvd/.test(n)) {
    const isEv = /futuristic/.test(n);
    const isSuv = /suv/.test(n);
    return {
      category: 'emergency',
      lengthM: /fire/.test(n) ? 8.2 : /ambulance/.test(n) ? 5.6 : isSuv ? 4.95 : 4.8,
      wheelRadiusM: /fire/.test(n) ? 0.52 : isSuv ? 0.42 : 0.36,
      massKg: /fire/.test(n) ? 8500 : isSuv ? 2050 : 1720,
      maxSpeedKmh: /fire/.test(n) ? 105 : isEv ? 228 : 196,
      engineForceN: /fire/.test(n) ? 38000 : isEv ? 16800 : 14800,
      brakeForceN: /fire/.test(n) ? 56000 : 18500,
      rarity: isEv ? 'rare' : 'uncommon',
      roadAllowed: true,
      soundProfile: isEv ? 'ev_hyper' : 'police_v6',
      isPolice: /police|patrol/.test(n),
    };
  }
  if (/ksrtc|bus|coach|minibus|mini_bus|transit|shuttle/.test(n)) {
    const isSchool = /school/.test(n);
    return {
      category: 'bus',
      lengthM: isSchool ? 9.4 : 11.2,
      wheelRadiusM: isSchool ? 0.48 : 0.54,
      massKg: isSchool ? 7800 : 11200,
      maxSpeedKmh: isSchool ? 92 : 98,
      engineForceN: isSchool ? 32000 : 44000,
      brakeForceN: isSchool ? 48000 : 64000,
      rarity: 'common',
      roadAllowed: true,
      soundProfile: 'diesel_bus',
      isPolice: false,
    };
  }
  if (/semi-truck|trailer/.test(n)) {
    return {
      category: 'truck',
      lengthM: 13.8,
      wheelRadiusM: 0.54,
      massKg: 14500,
      maxSpeedKmh: 90,
      engineForceN: 48000,
      brakeForceN: 72000,
      rarity: 'uncommon',
      roadAllowed: true,
      soundProfile: 'diesel_truck',
      isPolice: false,
    };
  }
  if (/truck|lorry|tipper|cargo|dump|pickup|tanker|garbage|refrigerat|roll-off|tractor/.test(n)) {
    const isPickup = /pickup/.test(n);
    const isEv = /electric/.test(n);
    return {
      category: 'truck',
      lengthM: isPickup ? 5.35 : 8.2,
      wheelRadiusM: isPickup ? 0.42 : 0.52,
      massKg: isPickup ? 2400 : 9400,
      maxSpeedKmh: isPickup ? 168 : 92,
      engineForceN: isPickup ? 16400 : 38000,
      brakeForceN: isPickup ? 19500 : 54000,
      rarity: isPickup ? 'common' : 'uncommon',
      roadAllowed: true,
      soundProfile: isEv ? 'ev_quiet' : 'diesel_truck',
      isPolice: false,
    };
  }
  if (/auto|rickshaw|tuk|tuktuk|ape/.test(n)) {
    return {
      category: 'auto',
      lengthM: 2.75,
      wheelRadiusM: 0.24,
      massKg: 430,
      maxSpeedKmh: 92,
      engineForceN: 3450,
      brakeForceN: 5800,
      rarity: 'common',
      roadAllowed: true,
      soundProfile: 'auto_3w',
      isPolice: false,
    };
  }
  if (/bike|motor|scooter|vespa|bullet|enfield|activa|motorcycle|moped/.test(n)) {
    const isEv = /electric/.test(n);
    return {
      category: 'bike',
      lengthM: 2.14,
      wheelRadiusM: 0.31,
      massKg: 185,
      maxSpeedKmh: isEv ? 158 : 138,
      engineForceN: isEv ? 2700 : 2400,
      brakeForceN: 3400,
      rarity: 'common',
      roadAllowed: true,
      soundProfile: isEv ? 'ev_quiet' : 'motocross_2t',
      isPolice: false,
    };
  }
  if (/van|omni|tempo|traveller|mpv|minivan|taxi-van|delivery/.test(n)) {
    return {
      category: 'van',
      lengthM: 4.95,
      wheelRadiusM: 0.37,
      massKg: 1920,
      maxSpeedKmh: 146,
      engineForceN: 12600,
      brakeForceN: 16200,
      rarity: 'common',
      roadAllowed: true,
      soundProfile: /delivery/.test(n) ? 'diesel_suv' : 'commuter_i4',
      isPolice: false,
    };
  }
  if (/hypercar/.test(n)) {
    return {
      category: 'ev',
      lengthM: 4.65,
      wheelRadiusM: 0.36,
      massKg: 1580,
      maxSpeedKmh: 312,
      engineForceN: 19500,
      brakeForceN: 22000,
      rarity: 'exotic',
      roadAllowed: true,
      soundProfile: 'ev_hyper',
      isPolice: false,
    };
  }
  if (/1920s|1940s|vintage/.test(n)) {
    return {
      category: /roadster/.test(n) ? 'coupe' : 'sedan',
      lengthM: /roadster/.test(n) ? 4.1 : 4.75,
      wheelRadiusM: 0.36,
      massKg: 1320,
      maxSpeedKmh: 134,
      engineForceN: 8400,
      brakeForceN: 11200,
      rarity: 'rare',
      roadAllowed: true,
      soundProfile: 'vintage_i4',
      isPolice: false,
    };
  }
  if (/muscle|drag/.test(n)) {
    return {
      category: 'coupe',
      lengthM: 4.8,
      wheelRadiusM: 0.36,
      massKg: 1620,
      maxSpeedKmh: 248,
      engineForceN: 17500,
      brakeForceN: 18500,
      rarity: 'rare',
      roadAllowed: true,
      soundProfile: 'muscle_v8',
      isPolice: false,
    };
  }
  if (/cyberpunk/.test(n)) {
    return {
      category: 'coupe',
      lengthM: 4.6,
      wheelRadiusM: 0.35,
      massKg: 1440,
      maxSpeedKmh: 274,
      engineForceN: 16800,
      brakeForceN: 19200,
      rarity: 'exotic',
      roadAllowed: true,
      soundProfile: 'turbo_coupe',
      isPolice: false,
    };
  }
  if (/suv|jeep|thar|4x4|armored|wagon/.test(n)) {
    const isEv = /electric/.test(n);
    const isArmored = /armored/.test(n);
    return {
      category: isEv ? 'ev' : 'suv',
      lengthM: isArmored ? 5.15 : 4.78,
      wheelRadiusM: 0.42,
      massKg: isArmored ? 3200 : 1960,
      maxSpeedKmh: isArmored ? 168 : 178,
      engineForceN: isArmored ? 19200 : 14600,
      brakeForceN: isArmored ? 24500 : 17200,
      rarity: isArmored ? 'rare' : 'common',
      roadAllowed: true,
      soundProfile: isEv ? 'ev_quiet' : 'diesel_suv',
      isPolice: false,
    };
  }
  if (/golf-cart/.test(n)) {
    return {
      category: 'ev',
      lengthM: 2.9,
      wheelRadiusM: 0.25,
      massKg: 480,
      maxSpeedKmh: 48,
      engineForceN: 2600,
      brakeForceN: 4200,
      rarity: 'uncommon',
      roadAllowed: true,
      soundProfile: 'ev_quiet',
      isPolice: false,
    };
  }
  if (/hatch/.test(n)) {
    return {
      category: 'hatch',
      lengthM: 3.92,
      wheelRadiusM: 0.32,
      massKg: 1120,
      maxSpeedKmh: 158,
      engineForceN: 8200,
      brakeForceN: 11600,
      rarity: 'common',
      roadAllowed: true,
      soundProfile: 'commuter_i4',
      isPolice: false,
    };
  }
  if (/coupe|tuner|sport/.test(n)) {
    return {
      category: 'coupe',
      lengthM: 4.5,
      wheelRadiusM: 0.35,
      massKg: 1360,
      maxSpeedKmh: 224,
      engineForceN: 14200,
      brakeForceN: 16800,
      rarity: 'uncommon',
      roadAllowed: true,
      soundProfile: 'turbo_coupe',
      isPolice: false,
    };
  }
  if (/electric|robotaxi|self-driving/.test(n)) {
    return {
      category: 'ev',
      lengthM: /robotaxi/.test(n) ? 3.85 : 4.5,
      wheelRadiusM: 0.35,
      massKg: 1650,
      maxSpeedKmh: 192,
      engineForceN: 14200,
      brakeForceN: 16800,
      rarity: 'common',
      roadAllowed: true,
      soundProfile: 'ev_quiet',
      isPolice: false,
    };
  }
  return {
    category: 'sedan',
    lengthM: 4.55,
    wheelRadiusM: 0.34,
    massKg: 1420,
    maxSpeedKmh: 186,
    engineForceN: 11400,
    brakeForceN: 14600,
    rarity: 'common',
    roadAllowed: true,
    soundProfile: 'commuter_i4',
    isPolice: false,
  };
}

/** Rarity weight for open-world road spawning (strictly 0 for track_only). */
export function getRarityWeight(rarity: VehicleRarity): number {
  switch (rarity) {
    case 'common':
      return 10;
    case 'uncommon':
      return 4;
    case 'rare':
      return 1.6;
    case 'exotic':
      return 0.5;
    case 'track_only':
      return 0;
  }
}

/** Deterministically selects road-legal vehicles weighted by rarity (never picks formula/track-only). */
export function pickTrafficVehiclesByRarity<T extends { rarity: VehicleRarity; roadAllowed: boolean }>(
  pool: T[],
  count: number,
  seed = 1337
): T[] {
  const legal = pool.filter((m) => m.roadAllowed && getRarityWeight(m.rarity) > 0);
  if (legal.length === 0 || count <= 0) return [];
  const totalWeight = legal.reduce((sum, m) => sum + getRarityWeight(m.rarity), 0);

  let rng = seed >>> 0;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 0xffffffff;
  };

  const out: T[] = [];
  for (let i = 0; i < count; i++) {
    let pick = rand() * totalWeight;
    let chosen = legal[legal.length - 1];
    for (const item of legal) {
      pick -= getRarityWeight(item.rarity);
      if (pick <= 0) {
        chosen = item;
        break;
      }
    }
    out.push(chosen);
  }
  return out;
}

/**
 * Computes axle-aligned rolling wheel mounts for single-mesh baked GLBs (whl=0)
 * so every car, bus, truck, auto-rickshaw, bike, and formula car has rolling tires & steering front wheels.
 */
export function detectWheelMountPositions(
  widthM: number,
  lengthM: number,
  category: VehicleCategory
): WheelMountSpec[] {
  const hw = widthM * 0.5;
  const hl = lengthM * 0.5;

  if (category === 'bike') {
    const r = 0.3;
    return [
      { x: 0, y: r, z: -hl * 0.64, radiusM: r, widthM: 0.14, isFront: true },
      { x: 0, y: r, z: hl * 0.66, radiusM: r, widthM: 0.16, isFront: false },
    ];
  }

  if (category === 'auto') {
    const r = 0.24;
    return [
      { x: 0, y: r, z: -hl * 0.68, radiusM: r, widthM: 0.16, isFront: true },
      { x: -hw * 0.84, y: r, z: hl * 0.56, radiusM: r, widthM: 0.16, isFront: false },
      { x: hw * 0.84, y: r, z: hl * 0.56, radiusM: r, widthM: 0.16, isFront: false },
    ];
  }

  if (category === 'bus') {
    const r = 0.52;
    const tx = hw * 0.88;
    return [
      { x: -tx, y: r, z: -hl * 0.58, radiusM: r, widthM: 0.3, isFront: true },
      { x: tx, y: r, z: -hl * 0.58, radiusM: r, widthM: 0.3, isFront: true },
      { x: -tx, y: r, z: hl * 0.42, radiusM: r, widthM: 0.3, isFront: false },
      { x: tx, y: r, z: hl * 0.42, radiusM: r, widthM: 0.3, isFront: false },
      { x: -tx, y: r, z: hl * 0.68, radiusM: r, widthM: 0.3, isFront: false },
      { x: tx, y: r, z: hl * 0.68, radiusM: r, widthM: 0.3, isFront: false },
    ];
  }

  if (category === 'truck' && lengthM > 6.5) {
    const r = 0.5;
    const tx = hw * 0.88;
    return [
      { x: -tx, y: r, z: -hl * 0.68, radiusM: r, widthM: 0.3, isFront: true },
      { x: tx, y: r, z: -hl * 0.68, radiusM: r, widthM: 0.3, isFront: true },
      { x: -tx, y: r, z: -hl * 0.12, radiusM: r, widthM: 0.3, isFront: false },
      { x: tx, y: r, z: -hl * 0.12, radiusM: r, widthM: 0.3, isFront: false },
      { x: -tx, y: r, z: hl * 0.64, radiusM: r, widthM: 0.3, isFront: false },
      { x: tx, y: r, z: hl * 0.64, radiusM: r, widthM: 0.3, isFront: false },
    ];
  }

  const r = category === 'suv' || category === 'truck' ? 0.4 : category === 'race' ? 0.35 : 0.33;
  const tx = hw * (category === 'race' ? 0.9 : 0.88);
  const fz = -hl * (category === 'race' ? 0.62 : 0.59);
  const rz = hl * (category === 'race' ? 0.58 : 0.59);
  const wM = category === 'race' ? 0.28 : 0.23;

  return [
    { x: -tx, y: r, z: fz, radiusM: r, widthM: wM, isFront: true },
    { x: tx, y: r, z: fz, radiusM: r, widthM: wM, isFront: true },
    { x: -tx, y: r, z: rz, radiusM: r, widthM: wM, isFront: false },
    { x: tx, y: r, z: rz, radiusM: r, widthM: wM, isFront: false },
  ];
}

/** Smooth jam-free headway controller for flowing AI traffic. */
export function computeSafeHeadwaySpeed(
  cruiseSpeedMps: number,
  distToAheadM: number,
  minGapM: number,
  aheadSpeedMps: number
): { targetSpeedMps: number; braking: boolean } {
  if (distToAheadM <= minGapM) {
    return { targetSpeedMps: Math.max(0, Math.min(aheadSpeedMps * 0.8, 0)), braking: true };
  }
  const slowZoneM = minGapM * 2.6;
  if (distToAheadM < slowZoneM) {
    const t = (distToAheadM - minGapM) / (slowZoneM - minGapM);
    const target = aheadSpeedMps + (cruiseSpeedMps - aheadSpeedMps) * t;
    return { targetSpeedMps: Math.max(0, Math.min(cruiseSpeedMps, target)), braking: target < cruiseSpeedMps * 0.85 };
  }
  return { targetSpeedMps: cruiseSpeedMps, braking: false };
}

/**
 * Normalizes any arbitrary GLB bounding box to face forward along -Z (with optional yaw override),
 * uniformly scaled to targetLengthM, centered on X/Z, and grounded flush at Y = 0.
 */
export function computeGlbNormalizeTransform(
  b: GlbBounds,
  targetLengthM = 4.55,
  userYawOffsetDeg = 180
): NormalizedGlbTransform {
  const dx = Math.max(0.001, b.maxX - b.minX);
  const dy = Math.max(0.001, b.maxY - b.minY);
  const dz = Math.max(0.001, b.maxZ - b.minZ);

  const sideways = dx > dz * 1.15;
  const autoYawRad = sideways ? Math.PI / 2 : 0;
  const userYawRad = (userYawOffsetDeg * Math.PI) / 180;
  const totalYawRad = autoYawRad + userYawRad;

  const rawLength = sideways ? dx : dz;
  const rawWidth = sideways ? dz : dx;
  const scale = Math.max(0.0005, Math.min(500, targetLengthM / rawLength));

  const cx = (b.minX + b.maxX) * 0.5;
  const cz = (b.minZ + b.maxZ) * 0.5;

  return {
    scale,
    autoYawRad,
    totalYawRad,
    offsetX: -cx || 0,
    offsetY: -b.minY || 0,
    offsetZ: -cz || 0,
    rawLength,
    rawWidth,
    rawHeight: dy,
    scaledLength: rawLength * scale,
    scaledWidth: rawWidth * scale,
    scaledHeight: dy * scale,
  };
}

/** Matches actual rolling wheel/tyre nodes while skipping spare wheels & steering wheels. */
export function classifyWheelNodeName(name: string): boolean {
  const n = name.trim().toLowerCase();
  if (!n) return false;
  if (/spare|steer|steering|flywheel|wheelwell|wheel_well|arch|fender|mudguard|bumper|body|chassis/.test(n)) {
    return false;
  }
  return /(^|[^a-z])(wheel|wheels|tyre|tyres|tire|tires|rim|rims|hub|wh_fl|wh_fr|wh_rl|wh_rr)([^a-z]|$)|wheel_?[0-9a-z]|tire_?[0-9a-z]|tyre_?[0-9a-z]|frontleftwheel|frontrightwheel|rearleftwheel|rearrightwheel/.test(
    n
  );
}

/** Identifies front-axle wheels given normalized vehicle-space Z (where front is -Z). */
export function isFrontWheelByZ(wheelZ: number, minZ: number, maxZ: number): boolean {
  const span = Math.max(0.1, maxZ - minZ);
  return wheelZ < minZ + span * 0.42;
}

/** Classifies GLB mesh/material names so native vehicle lenses illuminate realistically. */
export function classifyLightNodeName(name: string, xOffset = 0): LightRole {
  const n = name.trim().toLowerCase();
  if (!n) return 'none';

  if (/siren|beacon|lightbar|strobe|police_light|flasher/.test(n)) {
    if (/blue|blu|_b\b/.test(n)) return 'emergency_blue';
    if (/red|_r\b/.test(n)) return 'emergency_red';
    return xOffset < 0 ? 'emergency_red' : 'emergency_blue';
  }
  if (/reverse|backup|rev_light|reversing/.test(n)) return 'reverse';
  if (/indicator|blinker|turn|signal|hazard|winker/.test(n)) {
    if (/left|_l\b|_fl\b|_rl\b|\bl\b/.test(n)) return 'indicator_left';
    if (/right|_r\b|_fr\b|_rr\b|\br\b/.test(n)) return 'indicator_right';
    if (Math.abs(xOffset) > 0.15) return xOffset < 0 ? 'indicator_left' : 'indicator_right';
    return 'indicator_any';
  }
  if (/brake|stop_light|stoplight|chmsl/.test(n)) return 'brake';
  if (/tail|taillight|rear_light|rearlight|rear_lamp/.test(n)) return 'tail';
  if (/headlight|head_light|headlamp|front_light|frontlight|highbeam|lowbeam|drl|foglight|fog_light|foglamp/.test(n)) {
    return 'headlight';
  }
  return 'none';
}

/** Deterministic blinker square wave (~1.6 Hz) for left/right/hazard indicators. */
export function computeTurnSignalActive(
  mode: TurnSignalMode,
  elapsedSec: number
): { left: boolean; right: boolean } {
  if (mode === 'off') return { left: false, right: false };
  const phase = Math.floor(Math.max(0, elapsedSec) * 3.2) % 2 === 0;
  if (!phase) return { left: false, right: false };
  return {
    left: mode === 'left' || mode === 'hazard',
    right: mode === 'right' || mode === 'hazard',
  };
}

/** Alternating emergency roof strobe phase (~4 Hz). */
export function computeEmergencyStrobePhase(elapsedSec: number): { red: boolean; blue: boolean } {
  const tick = Math.floor(Math.max(0, elapsedSec) * 8) % 2;
  return { red: tick === 0, blue: tick === 1 };
}
