import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SPAWN,
  FICTIONAL_DISTRICTS,
  FICTIONAL_LANDMARKS,
  FICTIONAL_ROAD_EDGES,
  REGION_BORDER_POLYGON,
  coastlineX,
  countRingSelfIntersections,
  fictionalGroundHeightAt,
  findFictionalRoute,
  getFictionalBuildingPlots,
  isPointInsideRegionBorder,
  isRoadGraphFullyConnected,
  nearestInwardRegionNormal,
  queryNearestRoad,
} from './fictionalWorld';

test('Fictional border polygon has 0 self-intersections and contains all 14 districts and landmarks', () => {
  assert.equal(countRingSelfIntersections(REGION_BORDER_POLYGON), 0);
  assert.equal(FICTIONAL_DISTRICTS.length, 14);

  const ids = new Set(FICTIONAL_DISTRICTS.map((d) => d.id));
  assert.equal(ids.size, 14);

  for (const d of FICTIONAL_DISTRICTS) {
    assert.equal(
      isPointInsideRegionBorder(d.centerX, d.centerZ),
      true,
      `District ${d.name} must lie inside fictional region border`
    );
  }
  for (const lm of FICTIONAL_LANDMARKS) {
    assert.equal(
      isPointInsideRegionBorder(lm.x, lm.z),
      true,
      `Landmark ${lm.name} must lie inside fictional region border`
    );
  }

  // Inward normals point East from the western sea and West from eastern mountains
  const wNorm = nearestInwardRegionNormal(-1200, 0);
  assert.ok(wNorm.normalX > 0.7);
  const eNorm = nearestInwardRegionNormal(1500, 0);
  assert.ok(eNorm.normalX < -0.7);
});

test('Road graph is 100% connected across all 14 districts and spans > 5 km North-South', () => {
  assert.equal(isRoadGraphFullyConnected(), true);
  assert.ok(FICTIONAL_ROAD_EDGES.length >= 30);

  const route = findFictionalRoute('kad-north', 'cho-south');
  assert.ok(route && route.distanceKm > 5.0, `Expected long N-S route > 5 km, got ${route?.distanceKm}`);
});

test('Planned buildings include Luxury Villa, Festival Arcade, Hospital, School, Offices with zero road overlaps', () => {
  const plots = getFictionalBuildingPlots();
  assert.ok(plots.length >= 40, `Expected rich building layout, got ${plots.length}`);

  const kinds = new Set(plots.map((p) => p.kind));
  for (const required of ['luxury_villa', 'festival_arcade', 'hospital', 'school', 'office_tower', 'workshop', 'fuel_station'] as const) {
    assert.equal(kinds.has(required), true, `Missing required planned building kind: ${required}`);
  }

  // Default spawn must sit cleanly on the grand boulevard, NOT inside any building
  const spawnRoad = queryNearestRoad(DEFAULT_SPAWN.x, DEFAULT_SPAWN.z);
  assert.ok(spawnRoad && spawnRoad.distM < spawnRoad.halfWidthM);

  for (const p of plots) {
    const road = queryNearestRoad(p.x, p.z);
    if (road) {
      assert.ok(
        road.distM >= road.halfWidthM + 2,
        `Building ${p.id} (${p.kind}) overlaps road ${road.edge.id} (dist=${road.distM.toFixed(1)}, hw=${road.halfWidthM})`
      );
    }
  }
});

test('Terrain heightfield has ocean below sea level west of coast and highlands rising east', () => {
  const seaY = fictionalGroundHeightAt(coastlineX(0) - 180, 0);
  const metroY = fictionalGroundHeightAt(DEFAULT_SPAWN.x, DEFAULT_SPAWN.z);
  const mtnY = fictionalGroundHeightAt(980, 820);
  assert.ok(seaY < 0, `Expected ocean floor < 0, got ${seaY}`);
  assert.ok(metroY >= 1 && metroY <= 3, `Expected flat metro boulevard, got ${metroY}`);
  assert.ok(mtnY > 25, `Expected eastern highlands > 25m, got ${mtnY}`);
});
