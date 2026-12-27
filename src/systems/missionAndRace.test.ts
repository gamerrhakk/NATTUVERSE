import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  NATTUVERSE_MISSIONS,
  abandonActiveMission,
  acceptMission,
  createInitialMissionStore,
  tickActiveMission,
} from './missionEngine';
import {
  NATTUVERSE_CHARACTERS,
  canSwitchCharacter,
  getCharacterById,
} from './characterSystem';
import {
  NATTUVERSE_RACES,
  createRaceState,
  tickRaceState,
} from './raceEngine';

describe('Mission Engine', () => {
  it('enforces prerequisites and unlocks chapter 2 after chapter 1 completes', () => {
    const store = createInitialMissionStore();
    assert.equal(store.states['story_ch02_long_connection'].status, 'LOCKED');
    assert.equal(acceptMission(store, 'story_ch02_long_connection'), false);

    assert.equal(acceptMission(store, 'story_ch01_test_run_001'), true);
    const ch1 = NATTUVERSE_MISSIONS.find((m) => m.mission_id === 'story_ch01_test_run_001')!;
    let totalCredits = 0;
    for (const obj of ch1.objectives) {
      const res = tickActiveMission(store, obj.targetX, obj.targetZ);
      totalCredits += res.creditsAwarded;
    }
    assert.equal(store.states['story_ch01_test_run_001'].status, 'COMPLETED');
    assert.equal(totalCredits, ch1.rewards.credits);
    assert.equal(store.states['story_ch02_long_connection'].status, 'AVAILABLE');
  });

  it('guarantees idempotent reward payout on mission replay (never pays twice)', () => {
    const store = createInitialMissionStore();
    const ch1 = NATTUVERSE_MISSIONS.find((m) => m.mission_id === 'story_ch01_test_run_001')!;
    acceptMission(store, ch1.mission_id);
    let payout1 = 0;
    for (const obj of ch1.objectives) {
      payout1 += tickActiveMission(store, obj.targetX, obj.targetZ).creditsAwarded;
    }
    assert.equal(payout1, ch1.rewards.credits);

    // Replay same mission
    assert.equal(acceptMission(store, ch1.mission_id), true);
    let payout2 = 0;
    for (const obj of ch1.objectives) {
      payout2 += tickActiveMission(store, obj.targetX, obj.targetZ).creditsAwarded;
    }
    assert.equal(payout2, 0, 'Replay must never duplicate reward credits');
  });

  it('supports clean abandon without locking player', () => {
    const store = createInitialMissionStore();
    acceptMission(store, 'festival_arcade_trial_001');
    assert.equal(store.activeMissionId, 'festival_arcade_trial_001');
    assert.equal(abandonActiveMission(store), true);
    assert.equal(store.activeMissionId, null);
    assert.equal(store.states['festival_arcade_trial_001'].status, 'ABANDONED');
    assert.equal(acceptMission(store, 'festival_arcade_trial_001'), true);
  });
});

describe('Character System', () => {
  it('provides 3 original protagonists and guards unsafe mid-speed switches', () => {
    assert.equal(NATTUVERSE_CHARACTERS.length, 3);
    assert.equal(getCharacterById('maya_nairan').name, 'Maya Nairan');
    assert.equal(canSwitchCharacter({ inRaceCountdown: false, inCutscene: false, speedKmh: 0 }).allowed, true);
    assert.equal(canSwitchCharacter({ inRaceCountdown: false, inCutscene: false, speedKmh: 45 }).allowed, false);
    assert.equal(canSwitchCharacter({ inRaceCountdown: true, inCutscene: false, speedKmh: 0 }).allowed, false);
    assert.equal(canSwitchCharacter({ inRaceCountdown: false, inCutscene: true, speedKmh: 0 }).allowed, false);
  });
});

describe('Race Engine', () => {
  it('ignores skipped out-of-order checkpoints and records best lap time cleanly', () => {
    const track = NATTUVERSE_RACES[0];
    const state = createRaceState(track.id);

    // Jump straight to checkpoint 3 (must be ignored)
    const skip = tickRaceState(state, track, track.checkpoints[3].x, track.checkpoints[3].z, 1.0);
    assert.equal(skip.hitCheckpoint, false);
    assert.equal(state.nextCheckpointIndex, 0);

    // Drive every ordered checkpoint across all laps
    let finished = false;
    for (let lap = 0; lap < track.laps; lap++) {
      for (const cp of track.checkpoints) {
        const res = tickRaceState(state, track, cp.x, cp.z, 0.05);
        assert.equal(res.hitCheckpoint, true);
        if (res.finishedNow) finished = true;
      }
    }
    assert.equal(finished, true);
    assert.equal(state.finished, true);
    assert.ok(state.bestTimeSec !== null && state.bestTimeSec > 0);
  });
});
