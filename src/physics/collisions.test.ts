import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSlideVelocity,
  resolveCircleVsAabb,
  resolveCircleVsCircle,
  resolveVehicleCollisions,
} from './collisions';

test('resolveCircleVsAabb pushes vehicle outside building facade with outward normal', () => {
  const house = { minX: 10, maxX: 20, minZ: -5, maxZ: 5, cx: 15, cz: 0, halfW: 5, halfD: 5, family: 'tiled_house' as const };
  const hit = resolveCircleVsAabb(9.2, 0, 1.4, house);
  assert.ok(hit && hit.blocked);
  assert.equal(hit.hitType, 'building');
  assert.ok(hit.normalX < -0.9, `expected outward -X normal, got ${hit.normalX}`);
  assert.ok(hit.pushX <= 8.6 + 1e-6, `expected pushed outside wall, got ${hit.pushX}`);
});

test('resolveCircleVsCircle detects overlapping tree trunk and traffic car', () => {
  const treeHit = resolveCircleVsCircle(1.0, 0, 1.3, { x: 0, z: 0, r: 0.6, kind: 'tree' });
  assert.ok(treeHit && treeHit.blocked);
  assert.equal(treeHit.hitType, 'tree');
  assert.ok(treeHit.pushX >= 1.9 - 1e-6);

  const carMiss = resolveCircleVsCircle(5.0, 0, 1.3, { x: 0, z: 0, r: 1.4, kind: 'vehicle' });
  assert.equal(carMiss, null);
});

test('computeSlideVelocity glides along wall tangent instead of dead-stopping', () => {
  // Moving diagonally into a wall with normal (-1, 0)
  const slide = computeSlideVelocity(10, 10, -1, 0);
  assert.ok(slide.impactSpeed > 9);
  assert.ok(slide.vx <= 0, `expected bounce away from wall, got vx=${slide.vx}`);
  assert.ok(slide.vz > 7, `expected tangent slide along +Z, got vz=${slide.vz}`);
});

test('resolveVehicleCollisions blocks houses, trees, vehicles and tile perimeter', () => {
  const buildings = [{ minX: 20, maxX: 30, minZ: -4, maxZ: 4, cx: 25, cz: 0, halfW: 5, halfD: 4, family: 'tiled_house' as const }];
  const trees = [{ x: 0, z: 8, r: 0.6, kind: 'tree' as const }];
  const traffic = [{ x: -10, z: 0, r: 1.6, kind: 'vehicle' as const }];

  const bHit = resolveVehicleCollisions(19.2, 0, 17, 0, 1.4, buildings, trees, traffic, 100, 100);
  assert.ok(bHit.blocked && bHit.hitType === 'building');

  const tHit = resolveVehicleCollisions(0, 7.1, 0, 5, 1.4, buildings, trees, traffic, 100, 100);
  assert.ok(tHit.blocked && tHit.hitType === 'tree');

  const vHit = resolveVehicleCollisions(-8.1, 0, -5, 0, 1.4, buildings, trees, traffic, 100, 100);
  assert.ok(vHit.blocked && vHit.hitType === 'vehicle');

  const pHit = resolveVehicleCollisions(99, 0, 95, 0, 1.4, buildings, trees, traffic, 100, 100);
  assert.ok(pHit.blocked && pHit.hitType === 'border');
});
