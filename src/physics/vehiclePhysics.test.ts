import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLE_SPECS, createDefaultTune, computeEffectiveVehicleStats } from '../data/vehicles';
import { createInitialVehicleState, stepVehiclePhysics, getSurfaceFriction } from './vehiclePhysics';

const flatGround = () => ({ height: 0, surface: 'asphalt' as const, heightFront: 0, heightRear: 0 });
const gravelGround = () => ({ height: 0, surface: 'gravel' as const, heightFront: 0, heightRear: 0 });

test('vehicle accelerates smoothly forward and brakes cleanly to rest', () => {
  const spec = VEHICLE_SPECS[1]; // Kaveri RS
  const tune = createDefaultTune(spec);
  const state = createInitialVehicleState(0, 0.05, 0, -Math.PI / 2);

  for (let i = 0; i < 120; i++) {
    stepVehiclePhysics(state, { throttle: 1, brake: 0, steer: 0, handbrake: 0 }, spec, tune, 1 / 60, 0, flatGround);
  }
  assert.ok(state.speedKmh > 40, `Expected car > 40 km/h after 2s throttle, got ${state.speedKmh}`);
  assert.ok(state.x > 8, `Expected forward +X motion, got x=${state.x}`);
  assert.ok(Number.isFinite(state.y) && Number.isFinite(state.heading));

  for (let i = 0; i < 180; i++) {
    stepVehiclePhysics(state, { throttle: 0, brake: 1, steer: 0, handbrake: 0 }, spec, tune, 1 / 60, 0, flatGround);
  }
  assert.ok(state.vx < 0 || state.speedKmh < 5, `Expected brake stop/reverse transition`);
});

test('monsoon rain and gravel reduce grip compared to dry asphalt', () => {
  const spec = VEHICLE_SPECS[2]; // Aether S1 coupe
  const stockStats = computeEffectiveVehicleStats(spec, createDefaultTune(spec));
  const dryMu = getSurfaceFriction('asphalt', 0, stockStats);
  const wetMu = getSurfaceFriction('asphalt', 1, stockStats);
  const gravelMu = getSurfaceFriction('gravel', 0, stockStats);

  assert.ok(wetMu < dryMu);
  assert.ok(gravelMu < wetMu);

  const wetTune = { ...createDefaultTune(spec), tyre: 'wet' as const };
  const wetStats = computeEffectiveVehicleStats(spec, wetTune);
  assert.ok(getSurfaceFriction('asphalt', 1, wetStats) > wetMu);
});

test('upgrade trade-offs improve one axis while affecting another', () => {
  const suv = VEHICLE_SPECS[3]; // Highrange 4X
  const base = computeEffectiveVehicleStats(suv, { ...createDefaultTune(suv), tyre: 'touring', suspension: 'balanced' });
  const offroad = computeEffectiveVehicleStats(suv, { ...createDefaultTune(suv), tyre: 'allterrain', suspension: 'high_clearance' });
  assert.ok(offroad.gripGravel > base.gripGravel);
  assert.ok(offroad.groundClearanceM > base.groundClearanceM);
  assert.ok(offroad.maxSpeedKmh < base.maxSpeedKmh);
});

test('vehicle physics handles gravel slopes without NaN or jitter explosion', () => {
  const spec = VEHICLE_SPECS[0];
  const tune = createDefaultTune(spec);
  const state = createInitialVehicleState(0, 0.05, 0, 0);
  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(state, { throttle: 0.6, brake: 0, steer: 0.5, handbrake: 0 }, spec, tune, 1 / 60, 0.8, gravelGround);
  }
  assert.ok(Number.isFinite(state.x) && Number.isFinite(state.z) && Number.isFinite(state.pitch));
  assert.ok(Math.abs(state.roll) < 0.2);
});

test('real-tile mode (worldBounds = null) is never trapped inside legacy pilot WORLD_BOUNDS box', () => {
  const spec = VEHICLE_SPECS[1];
  const tune = createDefaultTune(spec);

  const realState = createInitialVehicleState(145, 0.05, 0, -Math.PI / 2);
  for (let i = 0; i < 180; i++) {
    stepVehiclePhysics(
      realState,
      { throttle: 1, brake: 0, steer: 0, handbrake: 0 },
      spec,
      tune,
      1 / 60,
      0,
      flatGround,
      undefined,
      null
    );
  }
  assert.ok(realState.x > 165, `Expected vehicle to drive past legacy maxX=152 when worldBounds=null, got x=${realState.x}`);

  const legacyState = createInitialVehicleState(145, 0.05, 0, -Math.PI / 2);
  for (let i = 0; i < 180; i++) {
    stepVehiclePhysics(
      legacyState,
      { throttle: 1, brake: 0, steer: 0, handbrake: 0 },
      spec,
      tune,
      1 / 60,
      0,
      flatGround
    );
  }
  assert.ok(legacyState.x <= 152.001, `Expected legacy pilot hub to stay inside WORLD_BOUNDS maxX=152, got x=${legacyState.x}`);
});

