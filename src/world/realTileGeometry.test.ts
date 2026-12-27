import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyRealBuildingFamily,
  computeRingAabb,
  isPointInPolygon,
  isPointInsideAnyBuildingBox,
  isPointOnRealRoad,
  matchRealTileId,
  polygonAreaM2,
  polygonCentroid,
  roadWidthForClass,
  selectRealRoadSpawn,
} from './realTileGeometry';

test('polygonAreaM2 and polygonCentroid match rectangle bounds', () => {
  const rect: [number, number][] = [
    [0, 0],
    [10, 0],
    [10, 20],
    [0, 20],
  ];
  assert.equal(polygonAreaM2(rect), 200);
  assert.deepEqual(polygonCentroid(rect), [5, 10]);
});

test('isPointInPolygon and AABB collision check work for building exclusions', () => {
  const ring: [number, number][] = [
    [-5, -4],
    [5, -4],
    [5, 4],
    [-5, 4],
  ];
  assert.equal(isPointInPolygon(0, 0, ring), true);
  assert.equal(isPointInPolygon(8, 0, ring), false);
  const box = computeRingAabb(ring, 'tiled_house');
  assert.equal(isPointInsideAnyBuildingBox(4.5, 0, [box], 0.2), true);
  assert.equal(isPointInsideAnyBuildingBox(7, 0, [box], 1.0), false);
});

test('classifyRealBuildingFamily distinguishes Kerala amenities and houses', () => {
  assert.equal(classifyRealBuildingFamily({ id: 1, a: 'fuel', f: 1, h: 4, p: [] }, 80), 'fuel');
  assert.equal(classifyRealBuildingFamily({ id: 2, a: 'hospital', f: 3, h: 10, p: [] }, 300), 'hospital');
  assert.equal(classifyRealBuildingFamily({ id: 3, t: 'school', f: 2, h: 7, p: [] }, 250), 'school');
  assert.equal(classifyRealBuildingFamily({ id: 4, t: 'hotel', f: 3, h: 10, p: [] }, 240), 'hotel');
  assert.equal(classifyRealBuildingFamily({ id: 5, a: 'cafe', f: 1, h: 3.5, p: [] }, 60), 'commercial');
  assert.equal(classifyRealBuildingFamily({ id: 6, f: 5, h: 16, p: [] }, 250), 'apartment');
});

test('isPointOnRealRoad respects class widths and selectRealRoadSpawn picks main road', () => {
  assert.ok(roadWidthForClass('primary') > roadWidthForClass('residential'));
  const roads = [
    { k: 'service', p: [[0, 0], [15, 0]] as [number, number][] },
    { k: 'secondary', n: 'Princess Street', p: [[-30, 5], [30, 5]] as [number, number][] },
  ];
  assert.equal(isPointOnRealRoad(0, 5, roads, 0.5), true);
  assert.equal(isPointOnRealRoad(0, 20, roads, 0.5), false);
  const sp = selectRealRoadSpawn(roads);
  assert.equal(sp.roadName, 'Princess Street');
  assert.equal(sp.z, 5);
});

test('matchRealTileId resolves place aliases cleanly', () => {
  const idx = [
    {
      id: 'kl-ekm-fortkochi',
      label: 'Fort Kochi',
      labelMl: 'ഫോർട്ട് കൊച്ചി',
      district: 'Ernakulam',
      biome: 'coastal',
      origin: { lat: 9.966, lon: 76.242 },
      boundsM: { halfW: 380, halfH: 330 },
      counts: { roads: 86, buildings: 491, water: 0, pois: 200 },
    },
    {
      id: 'kl-alp-alappuzha',
      label: 'Alappuzha Town',
      labelMl: 'ആലപ്പുഴ',
      district: 'Alappuzha',
      biome: 'backwater',
      origin: { lat: 9.498, lon: 76.337 },
      boundsM: { halfW: 380, halfH: 330 },
      counts: { roads: 73, buildings: 823, water: 4, pois: 34 },
    },
  ];
  assert.equal(matchRealTileId('kl-ekm-fortkochi', idx), 'kl-ekm-fortkochi');
  assert.equal(matchRealTileId('alappuzha-canal-road', idx), 'kl-alp-alappuzha');
  assert.equal(matchRealTileId('wayanad-kalpetta', idx), null);
});
