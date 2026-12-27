import { STATION_Z } from '../world/coordinates';

// Deterministic 6-stage simulated construction site progression (fictional world-life layer)

export type ConstructionStageId = 0 | 1 | 2 | 3 | 4 | 5;

export interface ConstructionStageInfo {
  stage: ConstructionStageId;
  code: string;
  label: string;
  description: string;
}

export const CONSTRUCTION_STAGES: ConstructionStageInfo[] = [
  { stage: 0, code: 'SITE_PREP', label: 'Plot Clearing', description: 'Perimeter markers, stacked laterite bricks & parked excavator.' },
  { stage: 1, code: 'FOUNDATION', label: 'Foundation', description: 'Stepped trenching, rebar starter rods & bamboo props.' },
  { stage: 2, code: 'SLAB', label: 'Ground Slab', description: 'Concrete formwork deck and mixing station.' },
  { stage: 3, code: 'FRAME', label: 'Multi-Story Frame', description: 'Unplastered brick walls wrapped in green safety netting.' },
  { stage: 4, code: 'FINISH', label: 'Plastering & Roof', description: 'Primer coat, exterior scaffolding & stacked Mangalore tiles.' },
  { stage: 5, code: 'COMPLETE', label: 'Completed Villa', description: 'Painted facade, compound gate & warm dusk porch lamps.' },
];

export function getConstructionStageForDay(worldDay: number): ConstructionStageInfo {
  const clamped = Math.max(0, Math.floor(worldDay));
  const idx = Math.min(5, clamped) as ConstructionStageId;
  return CONSTRUCTION_STAGES[idx];
}

// Railway level crossing state machine (safety-first, deterministic schedule)
export type CrossingPhase = 'OPEN' | 'WARNING' | 'CLOSING' | 'TRAIN_PASSING' | 'OPENING';

export interface CrossingState {
  phase: CrossingPhase;
  cycleTime: number; // seconds inside 68s loop
  gateAngle: number; // 0 = open (vertical), 1 = closed (horizontal)
  trainZ: number; // world Z position along RAIL_X
  warningActive: boolean;
  trainVisible: boolean;
  stationStopped: boolean;
  doorsOpen: boolean;
  doorOpenAmount: number; // 0..1 sliding doors
  stopProgress: number; // 0..1 progress through station dwell for passenger animations
}

export const CROSSING_CYCLE_SECONDS = 68;

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) * (1 - c) * (1 - c);
}

function easeInCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * c;
}

export function evaluateCrossingSchedule(simTimeSeconds: number): CrossingState {
  const cycleTime = ((simTimeSeconds % CROSSING_CYCLE_SECONDS) + CROSSING_CYCLE_SECONDS) % CROSSING_CYCLE_SECONDS;
  // 0..32: OPEN
  // 32..36: WARNING (bells & red beacons blink)
  // 36..39: CLOSING (boom lowers 0 -> 1)
  // 39..44: ARRIVING (decelerates smoothly from z = -155 to STATION_Z = 44)
  // 44..53: STOPPED AT STATION (doors slide open, passengers board & alight!)
  // 53..62: DEPARTING (accelerates smoothly from STATION_Z = 44 to +185)
  // 62..66: OPENING (boom raises 1 -> 0)
  // 66..68: OPEN

  let phase: CrossingPhase = 'OPEN';
  let gateAngle = 0;
  let trainZ = -180;
  let warningActive = false;
  let trainVisible = false;
  let stationStopped = false;
  let doorsOpen = false;
  let doorOpenAmount = 0;
  let stopProgress = 0;

  if (cycleTime >= 32 && cycleTime < 36) {
    phase = 'WARNING';
    warningActive = true;
    gateAngle = 0;
  } else if (cycleTime >= 36 && cycleTime < 39) {
    phase = 'CLOSING';
    warningActive = true;
    gateAngle = (cycleTime - 36) / 3;
  } else if (cycleTime >= 39 && cycleTime < 44) {
    phase = 'TRAIN_PASSING';
    warningActive = true;
    gateAngle = 1;
    trainVisible = true;
    const p = (cycleTime - 39) / 5;
    trainZ = -155 + easeOutCubic(p) * (STATION_Z + 155);
  } else if (cycleTime >= 44 && cycleTime < 53) {
    phase = 'TRAIN_PASSING';
    warningActive = true;
    gateAngle = 1;
    trainVisible = true;
    trainZ = STATION_Z;
    stationStopped = true;
    stopProgress = (cycleTime - 44) / 9;
    doorsOpen = stopProgress > 0.06 && stopProgress < 0.94;
    if (stopProgress < 0.14) {
      doorOpenAmount = Math.max(0, Math.min(1, (stopProgress - 0.04) / 0.1));
    } else if (stopProgress > 0.86) {
      doorOpenAmount = Math.max(0, Math.min(1, (0.96 - stopProgress) / 0.1));
    } else {
      doorOpenAmount = 1;
    }
  } else if (cycleTime >= 53 && cycleTime < 62) {
    phase = 'TRAIN_PASSING';
    warningActive = true;
    gateAngle = 1;
    trainVisible = true;
    const p = (cycleTime - 53) / 9;
    trainZ = STATION_Z + easeInCubic(p) * (185 - STATION_Z);
  } else if (cycleTime >= 62 && cycleTime < 66) {
    phase = 'OPENING';
    gateAngle = 1 - (cycleTime - 62) / 4;
  }

  return {
    phase,
    cycleTime,
    gateAngle,
    trainZ,
    warningActive,
    trainVisible,
    stationStopped,
    doorsOpen,
    doorOpenAmount,
    stopProgress,
  };
}
