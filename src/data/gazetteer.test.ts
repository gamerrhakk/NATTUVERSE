import test from 'node:test';
import assert from 'node:assert/strict';
import { KERALA_DISTRICTS } from './districts';
import {
  KERALA_BOUNDS,
  KERALA_KM_SPAN,
  KERALA_PLACES,
  getDistrictCoverageStats,
  getNearestPlaces,
  getPlaceById,
  haversineKm,
  searchPlaces,
} from './gazetteer';
import { migrateSave } from '../systems/saveSystem';
import { queryNearestRoad } from '../world/coordinates';

test('all 14 Kerala districts have curated real-km places with unique IDs', () => {
  const ids = new Set(KERALA_PLACES.map((p) => p.place_id));
  assert.equal(ids.size, KERALA_PLACES.length, 'Duplicate place_id found');
  assert.ok(KERALA_PLACES.length >= 80, `Expected rich gazetteer, got ${KERALA_PLACES.length}`);

  for (const d of KERALA_DISTRICTS) {
    const stats = getDistrictCoverageStats(d.id);
    assert.ok(stats.totalPlaces >= 4, `District ${d.id} has too few places (${stats.totalPlaces})`);
  }
});

test('all places lie inside Kerala WGS84 bounds with honest provenance metadata', () => {
  for (const p of KERALA_PLACES) {
    assert.ok(p.lat >= KERALA_BOUNDS.minLat && p.lat <= KERALA_BOUNDS.maxLat, `Invalid lat for ${p.place_id}: ${p.lat}`);
    assert.ok(p.lon >= KERALA_BOUNDS.minLon && p.lon <= KERALA_BOUNDS.maxLon, `Invalid lon for ${p.place_id}: ${p.lon}`);
    assert.ok(p.lat !== 0 && p.lon !== 0, `Zero placeholder found for ${p.place_id}`);
    assert.ok(p.name_en.length > 0 && p.name_ml.length > 0);
    assert.ok(p.sources.length > 0);
    assert.ok(p.licence.length > 0);
    assert.equal(p.game_representation, 'simplified');
  }
});

test('requested towns and alias searches resolve accurately', () => {
  const required = ['aluva', 'perumbavoor', 'palakkad', 'malappuram', 'kozhikode', 'kuttichira'];
  for (const term of required) {
    const res = searchPlaces(term);
    assert.ok(res.length >= 1, `Expected search results for "${term}"`);
  }
  const typoResults = searchPlaces('kuttikode');
  assert.ok(typoResults.length >= 2, 'Expected kuttikode alias to match Kozhikode / Kuttichira / Kuttiady / Kuttikkanam');
  const palakadTypo = searchPlaces('palakad');
  assert.ok(palakadTypo.some((p) => p.districtId === 'palakkad'));
});

test('haversineKm matches real-world Kerala distances accurately', () => {
  assert.ok(KERALA_KM_SPAN.heightKm > 500 && KERALA_KM_SPAN.heightKm < 540);
  const tvm = getPlaceById('kl-tvm-eastfort');
  const ksd = getPlaceById('kl-ksd-town');
  const northSouth = haversineKm(tvm.lat, tvm.lon, ksd.lat, ksd.lon);
  assert.ok(northSouth > 480 && northSouth < 515, `TVM-KSD distance unexpected: ${northSouth}`);

  const aluva = getPlaceById('kl-ekm-aluva');
  const pbr = getPlaceById('kl-ekm-perumbavoor');
  const alvPbr = haversineKm(aluva.lat, aluva.lon, pbr.lat, pbr.lon);
  assert.ok(alvPbr > 11 && alvPbr < 16, `Aluva-Perumbavoor distance unexpected: ${alvPbr}`);

  const kkd = getPlaceById('kl-kkd-beach');
  const ktc = getPlaceById('kl-kkd-kuttichira');
  const kkdKtc = haversineKm(kkd.lat, kkd.lon, ktc.lat, ktc.lon);
  assert.ok(kkdKtc > 0.5 && kkdKtc < 3.0, `Kozhikode-Kuttichira distance unexpected: ${kkdKtc}`);

  const nearestToAluva = getNearestPlaces('kl-ekm-aluva', 3);
  assert.equal(nearestToAluva.length, 3);
  assert.ok(nearestToAluva[0].distanceKm <= nearestToAluva[1].distanceKm);
});

test('save migration preserves activePlaceId, favorites, trip history, and totalKmDriven safely', () => {
  const migrated = migrateSave({
    activePlaceId: 'kl-kkd-kuttichira',
    totalKmDriven: 14.25,
    favoritePlaceIds: ['kl-idk-munnar', 'kl-idk-munnar', 'bad-id', 'kl-knr-muzhappilangad'],
    tripHistory: [
      { id: 't1', fromId: 'kl-ekm-fortkochi', toId: 'kl-idk-munnar', distanceKm: 92.4, mode: 'drive', timestamp: 1000 },
      { id: 'bad', fromId: 'nope', toId: 'kl-idk-munnar', distanceKm: 5, mode: 'drive', timestamp: 1000 },
    ],
  });
  assert.equal(migrated.activePlaceId, 'kl-kkd-kuttichira');
  assert.equal(migrated.totalKmDriven, 14.25);
  assert.deepEqual(migrated.favoritePlaceIds, ['kl-idk-munnar', 'kl-knr-muzhappilangad']);
  assert.equal(migrated.tripHistory.length, 1);

  const sanitized = migrateSave({ activePlaceId: 'invalid', totalKmDriven: -5 });
  assert.equal(sanitized.activePlaceId, 'kl-tvm-thampanoor');
  assert.equal(sanitized.totalKmDriven, 0);
  assert.ok(sanitized.favoritePlaceIds.length >= 1);
  assert.equal(sanitized.tripHistory.length, 0);
});

test('all 14 Kerala district real areas sum accurately to 38,863 km²', () => {
  const totalKm2 = KERALA_DISTRICTS.reduce((sum, d) => sum + d.areaKm2, 0);
  assert.equal(totalKm2, 38863, `Expected 38863 km², got ${totalKm2}`);
  const totalPct = KERALA_DISTRICTS.reduce((sum, d) => sum + d.areaPercent, 0);
  assert.ok(totalPct > 99.5 && totalPct < 100.5, `Expected ~100%, got ${totalPct}`);
});

test('every gazetteer spawnAnchor lands cleanly on a drivable road', () => {
  for (const p of KERALA_PLACES) {
    if (!p.spawnAnchor) continue;
    const q = queryNearestRoad(p.spawnAnchor.x, p.spawnAnchor.z);
    assert.equal(
      q.onRoad,
      true,
      `Place ${p.place_id} spawnAnchor (${p.spawnAnchor.x}, ${p.spawnAnchor.z}) is off-road (dist=${q.distance.toFixed(2)})`
    );
  }
});
