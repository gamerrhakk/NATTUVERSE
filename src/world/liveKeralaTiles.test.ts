import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyOpenMapTilesRoadClass,
  decodeTerrariumHeight,
  latLonToLocalMeters,
  latLonToTileXY,
  parseOpenFreeMapTiles,
  tileXYToLatLon,
} from './liveKeralaTiles';
import { sampleDemGrid } from './realTileGeometry';

test('slippy tile math round-trips Kerala coordinates accurately', () => {
  const lat = 9.966;
  const lon = 76.242;
  const t = latLonToTileXY(lat, lon, 14);
  assert.equal(t.x, 11661);
  assert.equal(t.y, 7736);
  const [latNW, lonNW] = tileXYToLatLon(t.x, t.y, 14);
  const [latSE, lonSE] = tileXYToLatLon(t.x + 1, t.y + 1, 14);
  assert.ok(lat <= latNW && lat >= latSE);
  assert.ok(lon >= lonNW && lon <= lonSE);
});

test('decodeTerrariumHeight matches AWS Terrarium elevation formula', () => {
  // Sea level 0m => R=128, G=0, B=0
  assert.equal(decodeTerrariumHeight(128, 0, 0), 0);
  // Munnar ~1532m => 32768 + 1532 = 34300 => R=133, G=252, B=0
  assert.equal(decodeTerrariumHeight(133, 252, 0), 1532);
  // Sub-meter precision check
  assert.ok(Math.abs(decodeTerrariumHeight(128, 10, 128) - 10.5) < 0.001);
});

test('latLonToLocalMeters maps north to negative Z and east to positive X', () => {
  const [dx, dz] = latLonToLocalMeters(9.967, 76.243, 9.966, 76.242);
  assert.ok(dx > 90 && dx < 130);
  assert.ok(dz < -90 && dz > -130);
});

test('classifyOpenMapTilesRoadClass maps OpenMapTiles highways cleanly', () => {
  assert.equal(classifyOpenMapTilesRoadClass('trunk'), 'trunk');
  assert.equal(classifyOpenMapTilesRoadClass('primary'), 'primary');
  assert.equal(classifyOpenMapTilesRoadClass('secondary'), 'secondary');
  assert.equal(classifyOpenMapTilesRoadClass('minor'), 'residential');
  assert.equal(classifyOpenMapTilesRoadClass('service'), 'service');
  assert.equal(classifyOpenMapTilesRoadClass('ferry'), null);
});

test('sampleDemGrid bilinearly interpolates local terrain height', () => {
  const dem = {
    size: 2,
    halfW: 100,
    halfH: 100,
    baseElevationM: 1500,
    maxReliefM: 20,
    heights: [0, 20, 0, 20], // ramps linearly west -> east
  };
  assert.equal(sampleDemGrid(dem, -100, 0), 0);
  assert.equal(sampleDemGrid(dem, 100, 0), 20);
  assert.equal(sampleDemGrid(dem, 0, 0), 10);
  assert.equal(sampleDemGrid(undefined, 10, 10), 0);
});

test('parseOpenFreeMapTiles handles empty MVT buffers safely', () => {
  const empty = parseOpenFreeMapTiles([], {
    id: 'test',
    label: 'Test',
    labelMl: 'ടെസ്റ്റ്',
    district: 'Ernakulam',
    biome: 'coastal',
    lat: 9.966,
    lon: 76.242,
  });
  assert.equal(empty.source, 'openfreemap_dem');
  assert.equal(empty.counts.roads, 0);
  assert.equal(empty.counts.buildings, 0);
});
