import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAutopilotInput,
  createAiClimateState,
  createAutopilotState,
  stepAiClimateDirector,
} from './aiDirector';

test('autopilot steers away from building obstacle directly ahead and avoids collision', () => {
  const state = createAutopilotState();
  // Car at origin facing -Z (heading=0), house blocking straight ahead at z=-10..-16
  const buildings = [{ minX: -2.2, maxX: 2.2, minZ: -16, maxZ: -10, cx: 0, cz: -13, halfW: 2.2, halfD: 3, family: 'tiled_house' as const }];
  const input = computeAutopilotInput(
    0,
    0,
    0,
    28,
    0,
    1.3,
    [],
    buildings,
    [],
    [],
    state,
    1 / 60
  );
  assert.ok(Math.abs(input.steer) > 0.15, `expected steering avoidance, got steer=${input.steer}`);
  assert.ok(Number.isFinite(input.throttle) && Number.isFinite(input.brake));
});

test('autopilot emergency brakes when an obstacle sits immediately in front', () => {
  const state = createAutopilotState();
  const traffic = [{ x: 0, z: -3.2, r: 1.5, kind: 'vehicle' as const }];
  const input = computeAutopilotInput(0, 0, 0, 32, 0.2, 1.3, [], [], [], traffic, state, 1 / 60);
  assert.ok(input.brake > 0.5, `expected firm braking, got brake=${input.brake}`);
  assert.equal(input.throttle, 0);
});

test('autopilot cruises smoothly along a clear real OSM road centerline', () => {
  const state = createAutopilotState();
  const roads = [{ k: 'primary', p: [[0, 20], [0, -80]] as [number, number][] }];
  const input = computeAutopilotInput(0, 0, 0, 12, 0, 1.3, roads, [], [], [], state, 1 / 60);
  assert.ok(input.throttle > 0.3, `expected cruise throttle, got ${input.throttle}`);
  assert.equal(input.brake, 0);
  assert.ok(Math.abs(input.steer) < 0.8);
});

test('AI climate director adapts daylight and highland weather accurately', () => {
  const st = createAiClimateState('morning');
  const res = stepAiClimateDirector(st, 'morning', 'sunny', 'summer', 'highland_ghat', 820, 70, 60, 40);
  assert.equal(res.changed, true);
  assert.equal(res.timePreset, 'golden');
  assert.ok(['mist', 'drizzle', 'overcast', 'monsoon', 'sunny'].includes(res.weather));
});
