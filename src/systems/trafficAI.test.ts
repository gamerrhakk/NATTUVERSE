import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KERALA_LEFT_LANE_OFFSET_M,
  KERALA_OVERTAKE_LANE_OFFSET_M,
  TrafficAgentState,
  computeTrafficDecision,
} from './trafficAI.ts';

function makeAgent(overrides: Partial<TrafficAgentState> = {}): TrafficAgentState {
  return {
    id: 1,
    edgeId: 0,
    distM: 10,
    cruiseSpeedMs: 12,
    curSpeedMs: 12,
    radiusM: 1.8,
    laneOffsetM: KERALA_LEFT_LANE_OFFSET_M,
    targetLaneOffsetM: KERALA_LEFT_LANE_OFFSET_M,
    wx: 0,
    wz: 0,
    fx: 0,
    fz: -1,
    isEmergency: false,
    isOvertaking: false,
    isStoppedAtSignal: false,
    ...overrides,
  };
}

test('ordinary vehicles stop at red traffic signals while emergency vehicles pass through', () => {
  const car = makeAgent();
  const resCar = computeTrafficDecision(car, {
    dt: 0.016,
    edgeLengthM: 120,
    signalAheadState: 'red',
    distToSignalM: 5,
    others: [car],
  });
  assert.equal(resCar.targetSpeedMs, 0);
  assert.equal(resCar.isStoppedAtSignal, true);

  const amb = makeAgent({ isEmergency: true });
  const resAmb = computeTrafficDecision(amb, {
    dt: 0.016,
    edgeLengthM: 120,
    signalAheadState: 'red',
    distToSignalM: 5,
    others: [amb],
  });
  assert.ok(resAmb.targetSpeedMs > 5);
  assert.equal(resAmb.isStoppedAtSignal, false);
});

test('fast vehicle overtakes slow auto on the right when oncoming lane is clear', () => {
  const car = makeAgent({ id: 1, cruiseSpeedMs: 12, curSpeedMs: 11, wx: 0, wz: 0 });
  const slowAuto = makeAgent({ id: 2, cruiseSpeedMs: 6, curSpeedMs: 6, wx: 0, wz: -11 });
  const res = computeTrafficDecision(car, {
    dt: 0.016,
    edgeLengthM: 120,
    signalAheadState: 'none',
    distToSignalM: 999,
    others: [car, slowAuto],
  });
  assert.equal(res.shouldOvertake, true);
  assert.equal(res.targetLaneOffsetM, KERALA_OVERTAKE_LANE_OFFSET_M);
});

test('vehicle aborts overtake if oncoming traffic is close', () => {
  const car = makeAgent({ id: 1, cruiseSpeedMs: 12, curSpeedMs: 11, wx: 0, wz: 0 });
  const slowAuto = makeAgent({ id: 2, cruiseSpeedMs: 6, curSpeedMs: 6, wx: 0, wz: -11 });
  const oncoming = makeAgent({ id: 3, cruiseSpeedMs: 12, curSpeedMs: 12, wx: -2.5, wz: -18, fx: 0, fz: 1 });
  const res = computeTrafficDecision(car, {
    dt: 0.016,
    edgeLengthM: 120,
    signalAheadState: 'none',
    distToSignalM: 999,
    others: [car, slowAuto, oncoming],
  });
  assert.equal(res.shouldOvertake, false);
  assert.ok(res.targetSpeedMs < car.cruiseSpeedMs);
});

test('ordinary traffic hugs left kerb and slows for nearby emergency vehicle', () => {
  const car = makeAgent({ id: 1, cruiseSpeedMs: 12 });
  const res = computeTrafficDecision(car, {
    dt: 0.016,
    edgeLengthM: 120,
    signalAheadState: 'none',
    distToSignalM: 999,
    emergencyAhead: { x: 0, z: -12 },
    others: [car],
  });
  assert.ok(res.targetSpeedMs <= 2.5);
  assert.ok(res.targetLaneOffsetM > KERALA_LEFT_LANE_OFFSET_M);
});
