import test from 'node:test';
import assert from 'node:assert/strict';
import { getConstructionStageForDay, evaluateCrossingSchedule } from './construction';
import { resolveNPCReaction, decayAttitude } from './npcTraffic';
import { migrateSave, createDefaultSave } from './saveSystem';

test('construction progression advances deterministically through 6 stages', () => {
  assert.equal(getConstructionStageForDay(0).code, 'SITE_PREP');
  assert.equal(getConstructionStageForDay(2).code, 'SLAB');
  assert.equal(getConstructionStageForDay(5).code, 'COMPLETE');
  assert.equal(getConstructionStageForDay(99).code, 'COMPLETE');
});

test('railway level crossing gates warn before lowering and keep boom closed while train passes', () => {
  assert.equal(evaluateCrossingSchedule(10).phase, 'OPEN');
  assert.equal(evaluateCrossingSchedule(33).warningActive, true);
  assert.equal(evaluateCrossingSchedule(33).gateAngle, 0);

  const closing = evaluateCrossingSchedule(37.5);
  assert.equal(closing.phase, 'CLOSING');
  assert.ok(closing.gateAngle > 0 && closing.gateAngle < 1);

  const passing = evaluateCrossingSchedule(45);
  assert.equal(passing.phase, 'TRAIN_PASSING');
  assert.equal(passing.gateAngle, 1);
  assert.equal(passing.trainVisible, true);

  const stopped = evaluateCrossingSchedule(48);
  assert.equal(stopped.stationStopped, true);
  assert.equal(stopped.doorsOpen, true);
  assert.ok(stopped.doorOpenAmount > 0.9);
  assert.equal(stopped.gateAngle, 1);

  const departing = evaluateCrossingSchedule(57);
  assert.equal(departing.stationStopped, false);
  assert.equal(departing.doorsOpen, false);
  assert.equal(departing.trainVisible, true);
  assert.ok(departing.trainZ > 44);
});

test('NPC reactions prioritize safety on near miss and decay attitude toward neutral', () => {
  const near = resolveNPCReaction({ type: 'NEAR_MISS', distance: 2 }, { patience: 0.9, friendliness: 0.9, caution: 0.2 });
  assert.equal(near.action, 'step_aside');

  const hornAnnoyed = resolveNPCReaction({ type: 'HORN', intensity: 'repeated', distance: 6 }, { patience: 0.2, friendliness: 0.4, caution: 0.5 });
  assert.equal(hornAnnoyed.action, 'polite_request');

  const rain = resolveNPCReaction({ type: 'RAIN_STARTED', intensity: 0.8 }, { patience: 0.5, friendliness: 0.5, caution: 0.5 });
  assert.equal(rain.action, 'seek_shelter');

  const decayed = decayAttitude(-0.6, 18, 18);
  assert.ok(Math.abs(decayed + 0.3) < 0.02);
});

test('save migration recovers safely from corrupt or partial data', () => {
  const recovered = migrateSave(null);
  assert.equal(recovered.selectedVehicleId, createDefaultSave().selectedVehicleId);

  const partial = migrateSave({
    selectedVehicleId: 'invalid-car',
    credits: -50,
    language: 'ml',
    weather: 'monsoon',
  });
  assert.equal(partial.selectedVehicleId, createDefaultSave().selectedVehicleId);
  assert.equal(partial.credits, 0);
  assert.equal(partial.language, 'ml');
  assert.equal(partial.weather, 'monsoon');

  const radioSaved = migrateSave({
    radioEnabled: false,
    radioStationId: 'mappila-oppana',
    radioVolume: 1.8,
  });
  assert.equal(radioSaved.radioEnabled, false);
  assert.equal(radioSaved.radioStationId, 'mappila-oppana');
  assert.equal(radioSaved.radioVolume, 1);

  const radioInvalid = migrateSave({
    radioStationId: 'unknown-fm',
  });
  assert.equal(radioInvalid.radioStationId, createDefaultSave().radioStationId);
});
