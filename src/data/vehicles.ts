export type VehicleClass = 'auto' | 'hatch' | 'coupe' | 'sedan' | 'suv' | 'ev';
export type PowertrainType = 'fwd' | 'rwd' | 'awd' | 'ev';

export type TyreOptionId = 'touring' | 'wet' | 'performance' | 'allterrain';
export type SuspensionOptionId = 'comfort' | 'balanced' | 'sport' | 'high_clearance';
export type PowerOptionId = 'economy' | 'balanced' | 'performance';
export type AeroOptionId = 'stock' | 'lip_spoiler' | 'gt_wing';
export type RimFinishId = 'silver' | 'bronze' | 'graphite' | 'gold';

export interface VehicleTune {
  paintHex: string;
  rimFinish: RimFinishId;
  tyre: TyreOptionId;
  suspension: SuspensionOptionId;
  power: PowerOptionId;
  aero: AeroOptionId;
}

export interface VehicleSpec {
  id: string;
  displayName: string;
  tagline: string;
  vehicleClass: VehicleClass;
  powertrain: PowertrainType;
  massKg: number;
  lengthM: number;
  widthM: number;
  heightM: number;
  wheelbaseM: number;
  wheelRadiusM: number;
  groundClearanceM: number;
  maxSpeedKmh: number;
  engineForceN: number;
  brakeForceN: number;
  gripDry: number;
  gripWet: number;
  gripGravel: number;
  steeringMaxRad: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  aeroDrag: number;
  defaultPaint: string;
  priceCredits: number;
  unlockNote: string;
}

export interface UpgradeOption<T extends string> {
  id: T;
  label: string;
  tradeoff: string;
  cost: number;
  deltaGripDry: number;
  deltaGripWet: number;
  deltaGripGravel: number;
  deltaAccel: number;
  deltaTopSpeed: number;
  deltaComfort: number;
  deltaClearanceM: number;
  deltaDrag: number;
}

export const PAINT_SWATCHES = [
  { id: 'malabar-red', name: 'Malabar Red', hex: '#c84231' },
  { id: 'backwater-teal', name: 'Backwater Teal', hex: '#1d7a74' },
  { id: 'munnar-green', name: 'Munnar Estate', hex: '#266343' },
  { id: 'golden-sand', name: 'Kasavu Gold', hex: '#d4a348' },
  { id: 'coconut-cream', name: 'Ivory Mist', hex: '#e8e2d5' },
  { id: 'monsoon-slate', name: 'Monsoon Blue', hex: '#2f4e6f' },
  { id: 'laterite-copper', name: 'Laterite Copper', hex: '#a95134' },
  { id: 'obsidian', name: 'Midnight Ebony', hex: '#1f252b' },
] as const;

export const RIM_FINISHES: { id: RimFinishId; label: string; hex: string; metalness: number }[] = [
  { id: 'silver', label: 'Brushed Silver', hex: '#c9ced4', metalness: 0.88 },
  { id: 'graphite', label: 'Graphite', hex: '#434a52', metalness: 0.82 },
  { id: 'bronze', label: 'Warm Bronze', hex: '#8c6945', metalness: 0.85 },
  { id: 'gold', label: 'Champagne Gold', hex: '#c5a055', metalness: 0.9 },
];

export const TYRE_OPTIONS: UpgradeOption<TyreOptionId>[] = [
  {
    id: 'touring',
    label: 'Touring',
    tradeoff: 'Quiet ride & balanced life; softer cornering bite',
    cost: 0,
    deltaGripDry: 0,
    deltaGripWet: 0,
    deltaGripGravel: 0,
    deltaAccel: 0,
    deltaTopSpeed: 0,
    deltaComfort: 0.12,
    deltaClearanceM: 0,
    deltaDrag: -0.02,
  },
  {
    id: 'wet',
    label: 'Monsoon Wet',
    tradeoff: 'Deep channels boost rain grip; slightly lower dry peak',
    cost: 180,
    deltaGripDry: -0.05,
    deltaGripWet: 0.24,
    deltaGripGravel: 0.08,
    deltaAccel: -0.02,
    deltaTopSpeed: -0.02,
    deltaComfort: 0.05,
    deltaClearanceM: 0,
    deltaDrag: 0.02,
  },
  {
    id: 'performance',
    label: 'Apex Street',
    tradeoff: 'Sharp dry grip & turn-in; firmer ride, less wet margin',
    cost: 280,
    deltaGripDry: 0.2,
    deltaGripWet: -0.08,
    deltaGripGravel: -0.14,
    deltaAccel: 0.04,
    deltaTopSpeed: 0.02,
    deltaComfort: -0.18,
    deltaClearanceM: 0,
    deltaDrag: 0.01,
  },
  {
    id: 'allterrain',
    label: 'High-Range A/T',
    tradeoff: 'Excels on gravel & estate tracks; adds drag & road hum',
    cost: 240,
    deltaGripDry: -0.07,
    deltaGripWet: 0.06,
    deltaGripGravel: 0.3,
    deltaAccel: -0.04,
    deltaTopSpeed: -0.06,
    deltaComfort: 0.04,
    deltaClearanceM: 0.03,
    deltaDrag: 0.06,
  },
];

export const SUSPENSION_OPTIONS: UpgradeOption<SuspensionOptionId>[] = [
  {
    id: 'comfort',
    label: 'Comfort',
    tradeoff: 'Smooths humps & bunds; more body roll in hairpins',
    cost: 0,
    deltaGripDry: -0.04,
    deltaGripWet: 0.04,
    deltaGripGravel: 0.06,
    deltaAccel: 0,
    deltaTopSpeed: 0,
    deltaComfort: 0.22,
    deltaClearanceM: 0.02,
    deltaDrag: 0,
  },
  {
    id: 'balanced',
    label: 'Balanced',
    tradeoff: 'Factory calibration across town lanes and hills',
    cost: 0,
    deltaGripDry: 0,
    deltaGripWet: 0,
    deltaGripGravel: 0,
    deltaAccel: 0,
    deltaTopSpeed: 0,
    deltaComfort: 0.05,
    deltaClearanceM: 0,
    deltaDrag: 0,
  },
  {
    id: 'sport',
    label: 'Sport Lowered',
    tradeoff: 'Flat cornering & crisp feedback; stiffer over rough roads',
    cost: 260,
    deltaGripDry: 0.14,
    deltaGripWet: -0.02,
    deltaGripGravel: -0.1,
    deltaAccel: 0.02,
    deltaTopSpeed: 0.03,
    deltaComfort: -0.22,
    deltaClearanceM: -0.05,
    deltaDrag: -0.03,
  },
  {
    id: 'high_clearance',
    label: 'High Clearance',
    tradeoff: 'Lifts chassis for slopes & gravel; softer high-speed roll',
    cost: 300,
    deltaGripDry: -0.08,
    deltaGripWet: 0.02,
    deltaGripGravel: 0.18,
    deltaAccel: -0.02,
    deltaTopSpeed: -0.04,
    deltaComfort: 0.1,
    deltaClearanceM: 0.16,
    deltaDrag: 0.05,
  },
];

export const POWER_OPTIONS: UpgradeOption<PowerOptionId>[] = [
  {
    id: 'economy',
    label: 'Smooth Eco',
    tradeoff: 'Gentle throttle & top stability on slick monsoon lanes',
    cost: 0,
    deltaGripDry: 0.02,
    deltaGripWet: 0.06,
    deltaGripGravel: 0.04,
    deltaAccel: -0.14,
    deltaTopSpeed: -0.1,
    deltaComfort: 0.1,
    deltaClearanceM: 0,
    deltaDrag: 0,
  },
  {
    id: 'balanced',
    label: 'Factory Tune',
    tradeoff: 'Predictable pull for coastal cruising and ghat climbs',
    cost: 0,
    deltaGripDry: 0,
    deltaGripWet: 0,
    deltaGripGravel: 0,
    deltaAccel: 0,
    deltaTopSpeed: 0,
    deltaComfort: 0,
    deltaClearanceM: 0,
    deltaDrag: 0,
  },
  {
    id: 'performance',
    label: 'Stage 1 Map',
    tradeoff: 'Stronger mid-range pull; demands gentler wet throttle',
    cost: 350,
    deltaGripDry: -0.03,
    deltaGripWet: -0.08,
    deltaGripGravel: -0.05,
    deltaAccel: 0.24,
    deltaTopSpeed: 0.14,
    deltaComfort: -0.05,
    deltaClearanceM: 0,
    deltaDrag: 0,
  },
];

export const AERO_OPTIONS: UpgradeOption<AeroOptionId>[] = [
  {
    id: 'stock',
    label: 'Clean Stock',
    tradeoff: 'Lowest drag and classic uninterrupted silhouette',
    cost: 0,
    deltaGripDry: 0,
    deltaGripWet: 0,
    deltaGripGravel: 0,
    deltaAccel: 0,
    deltaTopSpeed: 0.02,
    deltaComfort: 0.02,
    deltaClearanceM: 0,
    deltaDrag: 0,
  },
  {
    id: 'lip_spoiler',
    label: 'Deck Lip',
    tradeoff: 'Subtle rear balance boost with minimal speed penalty',
    cost: 150,
    deltaGripDry: 0.06,
    deltaGripWet: 0.03,
    deltaGripGravel: 0,
    deltaAccel: 0,
    deltaTopSpeed: -0.01,
    deltaComfort: 0,
    deltaClearanceM: 0,
    deltaDrag: 0.02,
  },
  {
    id: 'gt_wing',
    label: 'Touring Wing',
    tradeoff: 'High-speed corner stability; slightly trims top speed',
    cost: 320,
    deltaGripDry: 0.14,
    deltaGripWet: 0.06,
    deltaGripGravel: -0.02,
    deltaAccel: -0.01,
    deltaTopSpeed: -0.04,
    deltaComfort: -0.02,
    deltaClearanceM: 0,
    deltaDrag: 0.07,
  },
];

export const VEHICLE_SPECS: VehicleSpec[] = [
  {
    id: 'vega-sprint',
    displayName: 'Vega Sprint',
    tagline: 'Nimble compact hatchback tuned for tight market lanes',
    vehicleClass: 'hatch',
    powertrain: 'fwd',
    massKg: 1080,
    lengthM: 3.88,
    widthM: 1.72,
    heightM: 1.46,
    wheelbaseM: 2.48,
    wheelRadiusM: 0.32,
    groundClearanceM: 0.24,
    maxSpeedKmh: 148,
    engineForceN: 7200,
    brakeForceN: 10800,
    gripDry: 1.0,
    gripWet: 0.72,
    gripGravel: 0.56,
    steeringMaxRad: 0.58,
    suspensionStiffness: 26,
    suspensionDamping: 5.5,
    aeroDrag: 0.34,
    defaultPaint: '#1d7a74',
    priceCredits: 0,
    unlockNote: 'Starter Garage',
  },
  {
    id: 'kaveri-rs',
    displayName: 'Kaveri RS',
    tagline: 'Balanced four-door sport sedan for sweeping state highways',
    vehicleClass: 'sedan',
    powertrain: 'awd',
    massKg: 1420,
    lengthM: 4.58,
    widthM: 1.84,
    heightM: 1.42,
    wheelbaseM: 2.74,
    wheelRadiusM: 0.34,
    groundClearanceM: 0.21,
    maxSpeedKmh: 192,
    engineForceN: 11200,
    brakeForceN: 14500,
    gripDry: 1.12,
    gripWet: 0.8,
    gripGravel: 0.58,
    steeringMaxRad: 0.52,
    suspensionStiffness: 32,
    suspensionDamping: 6.2,
    aeroDrag: 0.29,
    defaultPaint: '#2f4e6f',
    priceCredits: 0,
    unlockNote: 'Available in Fleet',
  },
  {
    id: 'aether-s1',
    displayName: 'Aether S1',
    tagline: 'Rear-drive sport coupe built for golden-hour coastal bends',
    vehicleClass: 'coupe',
    powertrain: 'rwd',
    massKg: 1310,
    lengthM: 4.44,
    widthM: 1.92,
    heightM: 1.28,
    wheelbaseM: 2.66,
    wheelRadiusM: 0.35,
    groundClearanceM: 0.17,
    maxSpeedKmh: 218,
    engineForceN: 13200,
    brakeForceN: 15800,
    gripDry: 1.22,
    gripWet: 0.66,
    gripGravel: 0.44,
    steeringMaxRad: 0.5,
    suspensionStiffness: 38,
    suspensionDamping: 7.0,
    aeroDrag: 0.27,
    defaultPaint: '#c84231',
    priceCredits: 0,
    unlockNote: 'Available in Fleet',
  },
  {
    id: 'highrange-4x',
    displayName: 'Highrange 4X',
    tagline: 'Rugged ladder-frame SUV ready for misty Munnar estates',
    vehicleClass: 'suv',
    powertrain: 'awd',
    massKg: 1860,
    lengthM: 4.42,
    widthM: 1.94,
    heightM: 1.88,
    wheelbaseM: 2.68,
    wheelRadiusM: 0.42,
    groundClearanceM: 0.36,
    maxSpeedKmh: 154,
    engineForceN: 13800,
    brakeForceN: 16200,
    gripDry: 0.94,
    gripWet: 0.78,
    gripGravel: 0.88,
    steeringMaxRad: 0.54,
    suspensionStiffness: 24,
    suspensionDamping: 5.2,
    aeroDrag: 0.42,
    defaultPaint: '#266343',
    priceCredits: 0,
    unlockNote: 'Available in Fleet',
  },
  {
    id: 'coastline-ev',
    displayName: 'Coastline EV',
    tagline: 'Whisper-quiet electric tourer with instant smooth torque',
    vehicleClass: 'ev',
    powertrain: 'ev',
    massKg: 1680,
    lengthM: 4.62,
    widthM: 1.88,
    heightM: 1.41,
    wheelbaseM: 2.8,
    wheelRadiusM: 0.35,
    groundClearanceM: 0.2,
    maxSpeedKmh: 204,
    engineForceN: 14600,
    brakeForceN: 16800,
    gripDry: 1.15,
    gripWet: 0.82,
    gripGravel: 0.52,
    steeringMaxRad: 0.52,
    suspensionStiffness: 34,
    suspensionDamping: 6.4,
    aeroDrag: 0.24,
    defaultPaint: '#e8e2d5',
    priceCredits: 0,
    unlockNote: 'Available in Fleet',
  },
  {
    id: 'kerala-auto',
    displayName: 'Nattu Auto 4S',
    tagline: 'Signature Kerala black & saffron autorickshaw — ultra-nimble hero ride',
    vehicleClass: 'auto',
    powertrain: 'rwd',
    massKg: 430,
    lengthM: 2.74,
    widthM: 1.48,
    heightM: 1.78,
    wheelbaseM: 1.98,
    wheelRadiusM: 0.24,
    groundClearanceM: 0.19,
    maxSpeedKmh: 92,
    engineForceN: 3450,
    brakeForceN: 5800,
    gripDry: 1.06,
    gripWet: 0.78,
    gripGravel: 0.68,
    steeringMaxRad: 0.68,
    suspensionStiffness: 22,
    suspensionDamping: 5.0,
    aeroDrag: 0.48,
    defaultPaint: '#1f262b',
    priceCredits: 0,
    unlockNote: 'Main Vehicle',
  },
];

export function createDefaultTune(spec: VehicleSpec): VehicleTune {
  return {
    paintHex: spec.defaultPaint,
    rimFinish: spec.vehicleClass === 'coupe' ? 'bronze' : spec.vehicleClass === 'suv' ? 'graphite' : 'silver',
    tyre: spec.vehicleClass === 'suv' ? 'allterrain' : 'touring',
    suspension: spec.vehicleClass === 'suv' ? 'high_clearance' : spec.vehicleClass === 'coupe' ? 'sport' : 'balanced',
    power: 'balanced',
    aero: spec.vehicleClass === 'coupe' ? 'lip_spoiler' : 'stock',
  };
}

export interface EffectiveVehicleStats {
  maxSpeedKmh: number;
  engineForceN: number;
  brakeForceN: number;
  gripDry: number;
  gripWet: number;
  gripGravel: number;
  groundClearanceM: number;
  aeroDrag: number;
  comfortScore: number; // 0..100 for UI comparison
  gripScore: number;
  wetScore: number;
  accelScore: number;
  speedScore: number;
}

export function computeEffectiveVehicleStats(spec: VehicleSpec, tune: VehicleTune): EffectiveVehicleStats {
  const tyre = TYRE_OPTIONS.find((o) => o.id === tune.tyre) ?? TYRE_OPTIONS[0];
  const susp = SUSPENSION_OPTIONS.find((o) => o.id === tune.suspension) ?? SUSPENSION_OPTIONS[1];
  const power = POWER_OPTIONS.find((o) => o.id === tune.power) ?? POWER_OPTIONS[1];
  const aero = AERO_OPTIONS.find((o) => o.id === tune.aero) ?? AERO_OPTIONS[0];

  const gripDry = Math.max(0.65, spec.gripDry + tyre.deltaGripDry + susp.deltaGripDry + power.deltaGripDry + aero.deltaGripDry);
  const gripWet = Math.max(0.45, spec.gripWet + tyre.deltaGripWet + susp.deltaGripWet + power.deltaGripWet + aero.deltaGripWet);
  const gripGravel = Math.max(0.35, spec.gripGravel + tyre.deltaGripGravel + susp.deltaGripGravel + power.deltaGripGravel + aero.deltaGripGravel);
  const accelMult = Math.max(0.7, 1 + tyre.deltaAccel + susp.deltaAccel + power.deltaAccel + aero.deltaAccel);
  const speedMult = Math.max(0.75, 1 + tyre.deltaTopSpeed + susp.deltaTopSpeed + power.deltaTopSpeed + aero.deltaTopSpeed);
  const comfortBase =
    spec.vehicleClass === 'suv'
      ? 0.72
      : spec.vehicleClass === 'coupe'
      ? 0.42
      : spec.vehicleClass === 'sedan'
      ? 0.76
      : spec.vehicleClass === 'auto'
      ? 0.66
      : 0.68;
  const comfort = Math.min(1, Math.max(0.15, comfortBase + tyre.deltaComfort + susp.deltaComfort + power.deltaComfort + aero.deltaComfort));
  const groundClearanceM = Math.max(0.12, Math.min(0.55, spec.groundClearanceM + tyre.deltaClearanceM + susp.deltaClearanceM));
  const aeroDrag = Math.max(0.2, spec.aeroDrag + tyre.deltaDrag + susp.deltaDrag + aero.deltaDrag);

  const engineForceN = spec.engineForceN * accelMult;
  const maxSpeedKmh = spec.maxSpeedKmh * speedMult;
  const powerToWeight = engineForceN / spec.massKg;

  return {
    maxSpeedKmh,
    engineForceN,
    brakeForceN: spec.brakeForceN,
    gripDry,
    gripWet,
    gripGravel,
    groundClearanceM,
    aeroDrag,
    comfortScore: Math.round(comfort * 100),
    gripScore: Math.min(100, Math.round((gripDry / 1.48) * 100)),
    wetScore: Math.min(100, Math.round((gripWet / 1.08) * 100)),
    accelScore: Math.min(100, Math.round((powerToWeight / 11.2) * 100)),
    speedScore: Math.min(100, Math.round((maxSpeedKmh / 245) * 100)),
  };
}

export function getVehicleSpec(id: string): VehicleSpec {
  return VEHICLE_SPECS.find((v) => v.id === id) ?? VEHICLE_SPECS[0];
}
