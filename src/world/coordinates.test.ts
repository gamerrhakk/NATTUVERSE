import test from 'node:test';
import assert from 'node:assert/strict';
import { KERALA_DISTRICTS } from '../data/districts';
import {
  latLonToWorld,
  worldToLatLon,
  queryNearestRoad,
  groundHeightAt,
  isClearForProp,
  isInsideExclusionBoxes,
  isPointOnOtherRoad,
  RAIL_X,
  CROSSING_Z_MAIN,
  STATION_Z,
} from './coordinates';

test('district registry lists all 14 Kerala districts uniquely', () => {
  assert.equal(KERALA_DISTRICTS.length, 14);
  const ids = new Set(KERALA_DISTRICTS.map((d) => d.id));
  assert.equal(ids.size, 14);
  const pilot = KERALA_DISTRICTS.filter((d) => d.status === 'pilot_playable');
  assert.ok(pilot.length >= 3);
});

test('WGS84 to world projection round-trips accurately', () => {
  const sampleLat = 10.5276;
  const sampleLon = 76.2144;
  const world = latLonToWorld(sampleLat, sampleLon, 10);
  const back = worldToLatLon(world.x, world.z, 10);
  assert.ok(Math.abs(back.lat - sampleLat) < 1e-6);
  assert.ok(Math.abs(back.lon - sampleLon) < 1e-6);
});

test('road queries detect main avenue, bridge, and railway crossing clearance', () => {
  const main = queryNearestRoad(-10, 10);
  assert.equal(main.onRoad, true);
  assert.equal(main.segmentId, 'nh-main-ew');

  const bridgeH = groundHeightAt(42, 82);
  assert.ok(bridgeH > 2.0, `Expected elevated canal bridge deck, got ${bridgeH}`);

  // Road and rail corridor must not be flagged clear for procedural houses
  assert.equal(isClearForProp(-10, 10), false);
  assert.equal(isClearForProp(RAIL_X, CROSSING_Z_MAIN + 25), false);
  assert.equal(isClearForProp(-135, 10), false); // Arabian sea

  // Muzhappilangad drive-in beach stretch is drivable firm sand and keeps props off shoreline
  const beach = queryNearestRoad(-126, 22);
  assert.equal(beach.onRoad, true);
  assert.equal(beach.segmentId, 'muzhappilangad-drivein-beach');
  assert.equal(beach.surface, 'sand');
  assert.ok(groundHeightAt(-126, 22) > -0.1, 'Drive-in beach lane must stay dry above sea level');
  assert.equal(isClearForProp(-126, 22), false);

  // All 4 new Kerala shortcut & village roads are drivable and classified properly
  const expectedNewRoads: [string, number, number, string][] = [
    ['market-shortcut-alley', -44, 48, 'shortcut'],
    ['village-panchayat-road', -68, -10, 'village'],
    ['highland-shortcut-pass', 66, -34, 'shortcut'],
    ['south-coastal-village-lane', -78, 52, 'village'],
  ];
  for (const [segId, rx, rz] of expectedNewRoads) {
    const rq = queryNearestRoad(rx, rz);
    assert.equal(rq.onRoad, true, `Expected (${rx},${rz}) to sit on ${segId}`);
    assert.equal(rq.segmentId, segId, `Expected segment ${segId}, got ${rq.segmentId}`);
  }

  // Civic, commercial, service & tourist buildings sit cleanly off paved lanes
  const buildingSpots: [string, number, number][] = [
    ['chayakada', -16, 22.5],
    ['bakery', -25, -2.0],
    ['provision', 2, -2.0],
    ['hotel', 26, -4.2],
    ['garage', 62, -4.2],
    ['ev_fuel', 18, 26.5],
    ['bus_stand', 1.5, 21.5],
    ['chayakada_coast', -102, 46],
    ['bus_shelter', 56, 21.0],
    ['police', -79, 24.5],
    ['village_office', -56, 24.5],
    ['post_office', 98, 24.0],
    ['krishi_bhavan', 98, -4.0],
    ['tourist_lodge_east', 114, -4.5],
    ['tourist_lodge_coast', -96, 90],
  ];
  for (const [label, cx, cz] of buildingSpots) {
    const q = queryNearestRoad(cx, cz);
    assert.equal(q.onRoad, false, `Building ${label} overlaps road ${q.segmentId} (dist ${q.distance.toFixed(2)})`);
  }

  // Parked vehicles sit safely off active road lanes
  const parkedSpots: [number, number][] = [
    [20.5, 2.2],
    [30.5, 2.2],
    [60.0, 1.2],
    [65.5, 1.8],
    [21.3, 24.5],
    [-52.5, 19.6],
    [-75.0, 19.6],
    [-3.2, 18.8],
    [-17.8, 19.2],
    [102.0, 18.8],
    [112.0, 1.8],
    [-102.5, 26.0],
  ];
  for (const [px, pz] of parkedSpots) {
    const q = queryNearestRoad(px, pz);
    assert.equal(q.onRoad, false, `Parked vehicle at (${px},${pz}) overlaps road ${q.segmentId}`);
  }
});

test('building exclusion boxes block foliage inside fuel station, houses, and railway station', () => {
  const boxes = [
    { x: 18, z: 26.5, halfW: 9.5, halfD: 7.8 }, // EV fuel station canopy & forecourt
    { x: 78 - 7.0, z: STATION_Z, halfW: 8.5, halfD: 30.0 }, // Railway station platform + office
  ];
  assert.equal(isInsideExclusionBoxes(18, 26.5, boxes, 3.0), true);
  assert.equal(isInsideExclusionBoxes(26, 28, boxes, 3.0), true);
  assert.equal(isInsideExclusionBoxes(72, STATION_Z, boxes, 2.0), true);
  assert.equal(isInsideExclusionBoxes(-50, 70, boxes, 3.0), false);
});

test('cross-junction check detects guardrail posts landing inside intersecting roads', () => {
  assert.equal(isPointOnOtherRoad(42, 10, 'alleppey-bridge-span', 0.8), true);
  assert.equal(isPointOnOtherRoad(-10, 10, 'alleppey-bund-loop', 0.8), true);
  assert.equal(isPointOnOtherRoad(47, 72, 'alleppey-bridge-span', 0.8), false);
});
