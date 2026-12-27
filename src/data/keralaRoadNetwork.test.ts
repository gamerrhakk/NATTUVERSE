import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { KERALA_DISTRICTS } from './districts';
import { KERALA_OUTLINE_WGS84, KERALA_PLACES } from './gazetteer';
import {
  KERALA_DISTRICT_BOUNDARIES,
  KERALA_ROAD_LINKS,
  findKeralaRoadRoute,
} from './keralaRoadNetwork';
import { computeRingAreaKm2 } from '../world/chunkGrid';

test('all road links reference valid gazetteer place IDs and span NH, SH, shortcut, village classes', () => {
  const validIds = new Set(KERALA_PLACES.map((p) => p.place_id));
  const classes = new Set(KERALA_ROAD_LINKS.map((l) => l.roadClass));
  assert.ok(classes.has('nh'));
  assert.ok(classes.has('sh'));
  assert.ok(classes.has('shortcut'));
  assert.ok(classes.has('village'));

  for (const link of KERALA_ROAD_LINKS) {
    assert.ok(validIds.has(link.fromId), `Unknown fromId ${link.fromId} in ${link.id}`);
    assert.ok(validIds.has(link.toId), `Unknown toId ${link.toId} in ${link.id}`);
  }
});

test('all 14 Kerala district GIS boundaries and state outline reflect real OSM area', () => {
  assert.equal(KERALA_DISTRICT_BOUNDARIES.length, 14);
  const bIds = new Set(KERALA_DISTRICT_BOUNDARIES.map((b) => b.districtId));
  let sumKm2 = 0;
  for (const d of KERALA_DISTRICTS) {
    assert.ok(bIds.has(d.id), `Missing GIS boundary for ${d.id}`);
  }
  for (const b of KERALA_DISTRICT_BOUNDARIES) {
    assert.ok(b.ring.length >= 20, `District ${b.districtId} ring should be high-detail OSM geometry`);
    sumKm2 += computeRingAreaKm2(b.ring);
  }
  const stateKm2 = computeRingAreaKm2(KERALA_OUTLINE_WGS84);
  assert.ok(stateKm2 > 37000 && stateKm2 < 41000, `Unexpected state outline area: ${stateKm2}`);
  assert.ok(sumKm2 > 37000 && sumKm2 < 41000, `Unexpected 14-district boundary sum: ${sumKm2}`);

  const distGeo = JSON.parse(fs.readFileSync('public/tiles/kerala_districts.geojson', 'utf8'));
  assert.equal(distGeo.features.length, 14);
});

test('district railway, sea coastline, climate, and tree accuracy verified for all 14 districts', () => {
  const noRailIds = new Set(KERALA_DISTRICTS.filter((d) => !d.hasRailway).map((d) => d.id));
  assert.deepEqual([...noRailIds].sort(), ['idukki', 'wayanad']);

  const inlandIds = new Set(KERALA_DISTRICTS.filter((d) => !d.hasSeaCoast).map((d) => d.id));
  assert.deepEqual([...inlandIds].sort(), ['idukki', 'kottayam', 'palakkad', 'pathanamthitta', 'wayanad']);

  const pta = KERALA_DISTRICTS.find((d) => d.id === 'pathanamthitta');
  assert.ok(pta && pta.hasRailway && pta.dataCompleteness.railways > 0 && /Thiruvalla/i.test(pta.railheadNote));

  for (const d of KERALA_DISTRICTS) {
    assert.ok(d.climateSummary.length > 20, `Missing climate summary for ${d.id}`);
    assert.ok(d.dominantTrees.length >= 3, `Missing dominant trees for ${d.id}`);
    if (!d.hasRailway) {
      assert.equal(d.dataCompleteness.railways, 0, `${d.id} has no railway so railways metric must be 0`);
    } else {
      assert.ok(d.dataCompleteness.railways > 0, `${d.id} has active railway so railways metric must be > 0`);
    }
  }
});

test('offline Kerala road router connects distant districts and requested towns', () => {
  const northSouth = findKeralaRoadRoute('kl-ksd-town', 'kl-tvm-eastfort', 'fastest');
  assert.ok(northSouth && northSouth.distanceKm > 500 && northSouth.distanceKm < 700, `Unexpected KSD-TVM km: ${northSouth?.distanceKm}`);
  assert.ok(northSouth!.steps.length >= 6);

  const aluvaMunnar = findKeralaRoadRoute('kl-ekm-aluva', 'kl-idk-munnar', 'shortcut');
  assert.ok(aluvaMunnar && aluvaMunnar.distanceKm > 75 && aluvaMunnar.distanceKm < 145, `Unexpected Aluva-Munnar km: ${aluvaMunnar?.distanceKm}`);

  const kkdWyd = findKeralaRoadRoute('kl-kkd-kuttichira', 'kl-wyd-kalpetta', 'shortcut');
  assert.ok(kkdWyd && kkdWyd.distanceKm > 50 && kkdWyd.distanceKm < 110);

  const pkdMlp = findKeralaRoadRoute('kl-pkd-town', 'kl-mlp-town', 'fastest');
  assert.ok(pkdMlp && pkdMlp.distanceKm > 55 && pkdMlp.distanceKm < 120);
});
