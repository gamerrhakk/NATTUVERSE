import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyLightNodeName,
  classifyVehicleFilename,
  classifyWheelNodeName,
  computeEmergencyStrobePhase,
  computeGlbNormalizeTransform,
  computeSafeHeadwaySpeed,
  computeTurnSignalActive,
  detectWheelMountPositions,
  formatVehicleDisplayName,
  isFrontWheelByZ,
  isGlbFilename,
  pickTrafficVehiclesByRarity,
} from './vehicleRigMath';

describe('vehicleRigMath', () => {
  it('filters .glb filenames and formats readable display names', () => {
    assert.equal(isGlbFilename('luxury-sleeper-bus.GLB'), true);
    assert.equal(isGlbFilename('README.md'), false);
    assert.equal(formatVehicleDisplayName('formula-race-car.glb'), 'Formula Race Car');
    assert.equal(formatVehicleDisplayName('models/auto_rickshaw.GLB'), 'Auto Rickshaw');
  });

  it('keeps formula/GT/track-only cars off public roads and assigns exact sound profiles', () => {
    const f1 = classifyVehicleFilename('formula-race-car.glb');
    assert.equal(f1.roadAllowed, false);
    assert.equal(f1.rarity, 'track_only');
    assert.equal(f1.soundProfile, 'f1_v10');

    const gt = classifyVehicleFilename('gt-race-car.glb');
    assert.equal(gt.roadAllowed, false);
    assert.equal(gt.soundProfile, 'gt_v8');

    const bus = classifyVehicleFilename('luxury-sleeper-bus.glb');
    assert.equal(bus.category, 'bus');
    assert.equal(bus.roadAllowed, true);
    assert.equal(bus.soundProfile, 'diesel_bus');

    const police = classifyVehicleFilename('police-suv.glb');
    assert.equal(police.isPolice, true);
    assert.equal(police.soundProfile, 'police_v6');

    const pool = [
      { id: 'f1', rarity: 'track_only' as const, roadAllowed: false },
      { id: 'gt', rarity: 'track_only' as const, roadAllowed: false },
      { id: 'auto', rarity: 'common' as const, roadAllowed: true },
      { id: 'hyper', rarity: 'exotic' as const, roadAllowed: true },
    ];
    const picked = pickTrafficVehiclesByRarity(pool, 60, 42);
    assert.equal(picked.length, 60);
    assert.ok(picked.every((p) => p.roadAllowed && p.id !== 'f1' && p.id !== 'gt'));
    assert.ok(picked.filter((p) => p.id === 'auto').length > picked.filter((p) => p.id === 'hyper').length);
  });

  it('detects wheel mount layouts for bikes, autos, cars, buses, and heavy trucks', () => {
    assert.equal(detectWheelMountPositions(0.9, 2.15, 'bike').length, 2);
    assert.equal(detectWheelMountPositions(1.4, 2.75, 'auto').length, 3);
    assert.equal(detectWheelMountPositions(1.9, 4.6, 'sedan').length, 4);
    assert.equal(detectWheelMountPositions(2.6, 11.4, 'bus').length, 6);
    assert.equal(detectWheelMountPositions(2.6, 13.8, 'truck').length, 6);
  });

  it('matches mint roadster FrontLeftWheel/RearRightWheel nodes and normalizes orientation', () => {
    assert.equal(classifyWheelNodeName('FrontLeftWheel'), true);
    assert.equal(classifyWheelNodeName('RearRightWheel'), true);
    assert.equal(classifyWheelNodeName('FrontLeftSteer'), false);
    assert.equal(classifyWheelNodeName('spare_wheel'), false);
    assert.equal(classifyWheelNodeName('steering_wheel'), false);

    const tf = computeGlbNormalizeTransform(
      { minX: -5, maxX: 5, minY: 0.4, maxY: 3.4, minZ: -1.25, maxZ: 1.25 },
      10.0,
      180
    );
    assert.equal(tf.autoYawRad, Math.PI / 2);
    assert.equal(tf.offsetY, -0.4);
    assert.equal(tf.scaledLength, 10);
    assert.equal(isFrontWheelByZ(-1.4, -1.4, 1.4), true);
    assert.equal(isFrontWheelByZ(1.4, -1.4, 1.4), false);
  });

  it('computes jam-free safe headway speed and brake light triggers', () => {
    const clear = computeSafeHeadwaySpeed(12, 60, 12, 10);
    assert.equal(clear.targetSpeedMps, 12);
    assert.equal(clear.braking, false);

    const closing = computeSafeHeadwaySpeed(12, 18, 12, 6);
    assert.ok(closing.targetSpeedMps < 12 && closing.targetSpeedMps >= 6);
    assert.equal(closing.braking, true);

    const stopped = computeSafeHeadwaySpeed(12, 8, 12, 0);
    assert.equal(stopped.targetSpeedMps, 0);
    assert.equal(stopped.braking, true);
  });

  it('classifies light names and drives blinking indicators & emergency strobes', () => {
    assert.equal(classifyLightNodeName('Headlight_L'), 'headlight');
    assert.equal(classifyLightNodeName('brake_lamp_center'), 'brake');
    assert.equal(classifyLightNodeName('reverse_lamp'), 'reverse');
    assert.equal(classifyLightNodeName('indicator_left_front'), 'indicator_left');
    assert.equal(classifyLightNodeName('lightbar_blue'), 'emergency_blue');

    assert.deepEqual(computeTurnSignalActive('hazard', 0.05), { left: true, right: true });
    assert.deepEqual(computeTurnSignalActive('hazard', 0.4), { left: false, right: false });
    assert.notEqual(computeEmergencyStrobePhase(0.01).red, computeEmergencyStrobePhase(0.2).red);
  });
});
