// Pure Race & Checkpoint Validator for NATTUVERSE (no skipping checkpoints, fixed fair rewards)

export interface RaceCheckpoint {
  x: number;
  z: number;
  radiusM: number;
}

export interface RaceTrackDef {
  id: string;
  name: string;
  laps: number;
  rewardCredits: number;
  checkpoints: RaceCheckpoint[];
}

export interface RaceState {
  trackId: string;
  active: boolean;
  finished: boolean;
  lap: number;
  nextCheckpointIndex: number;
  elapsedSec: number;
  bestTimeSec: number | null;
}

export const NATTUVERSE_RACES: RaceTrackDef[] = [
  {
    id: 'race-perunila-ring',
    name: 'Perunila Grand Ring Circuit',
    laps: 2,
    rewardCredits: 350,
    checkpoints: [
      { x: -340, z: -20, radiusM: 36 },
      { x: -340, z: -360, radiusM: 36 },
      { x: 0, z: -360, radiusM: 36 },
      { x: 340, z: -360, radiusM: 36 },
      { x: 340, z: -20, radiusM: 36 },
      { x: 340, z: 320, radiusM: 36 },
      { x: 0, z: 320, radiusM: 36 },
      { x: -340, z: 320, radiusM: 36 },
    ],
  },
];

export function createRaceState(trackId: string, bestTimeSec: number | null = null): RaceState {
  return {
    trackId,
    active: true,
    finished: false,
    lap: 1,
    nextCheckpointIndex: 0,
    elapsedSec: 0,
    bestTimeSec,
  };
}

/** Validates ordered checkpoint hits. Out-of-order checkpoints are ignored (anti-skip). */
export function tickRaceState(
  state: RaceState,
  track: RaceTrackDef,
  px: number,
  pz: number,
  dt: number
): { hitCheckpoint: boolean; finishedNow: boolean } {
  if (!state.active || state.finished) return { hitCheckpoint: false, finishedNow: false };
  state.elapsedSec += Math.max(0, Math.min(0.1, dt));
  const cp = track.checkpoints[state.nextCheckpointIndex];
  if (!cp) return { hitCheckpoint: false, finishedNow: false };

  if (Math.hypot(px - cp.x, pz - cp.z) > cp.radiusM) {
    return { hitCheckpoint: false, finishedNow: false };
  }

  state.nextCheckpointIndex += 1;
  if (state.nextCheckpointIndex >= track.checkpoints.length) {
    state.nextCheckpointIndex = 0;
    if (state.lap >= track.laps) {
      state.active = false;
      state.finished = true;
      if (state.bestTimeSec === null || state.elapsedSec < state.bestTimeSec) {
        state.bestTimeSec = state.elapsedSec;
      }
      return { hitCheckpoint: true, finishedNow: true };
    }
    state.lap += 1;
  }
  return { hitCheckpoint: true, finishedNow: false };
}
