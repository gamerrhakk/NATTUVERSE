import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PHASE0_SOURCE_MANIFEST,
  PMTILES_ARCHIVE_PLAN,
  isForbiddenSource,
  validateProvenanceManifest,
} from './provenance';
import {
  KERALA_REF_ORIGIN,
  chunkBoundsMeters,
  getActiveChunkRing,
  getPrefetchChunkIds,
  localMetersToChunk,
  localMetersToWgs84,
  wgs84ToLocalMeters,
} from '../world/chunkGrid';
import { buildPhase1CoverageReport } from './keralaPhase1Report';

test('Phase 0 provenance manifest passes licence and zero-Google-Maps checks', () => {
  const res = validateProvenanceManifest(PHASE0_SOURCE_MANIFEST);
  assert.equal(res.ok, true, res.issues.join('; '));
  assert.ok(res.total >= 6);

  const overture = PHASE0_SOURCE_MANIFEST.find((s) => s.source_id === 'overture-maps-foundation');
  assert.ok(overture && overture.licence.includes('CDLA-Permissive-2.0'));

  const gob = PHASE0_SOURCE_MANIFEST.find((s) => s.source_id === 'google-open-buildings-v3');
  assert.ok(gob && gob.licence.includes('CC BY 4.0') && gob.licence.includes('ODbL'));

  const dem = PHASE0_SOURCE_MANIFEST.find((s) => s.source_id === 'copernicus-dem-glo30');
  assert.ok(dem && /DSM/i.test(dem.resolution_or_scale));

  assert.equal(
    isForbiddenSource({
      ...PHASE0_SOURCE_MANIFEST[0],
      source_id: 'bad-scrape',
      source_url: 'https://maps.googleapis.com/maps/api/tile',
    }),
    true
  );
});

test('PMTiles plan splits Kerala into exactly 5 independent archives', () => {
  assert.equal(PMTILES_ARCHIVE_PLAN.length, 5);
  assert.deepEqual(
    PMTILES_ARCHIVE_PLAN.map((a) => a.filename),
    [
      'kerala_roads.pmtiles',
      'kerala_buildings.pmtiles',
      'kerala_poi.pmtiles',
      'kerala_water.pmtiles',
      'kerala_boundaries.pmtiles',
    ]
  );
});

test('floating-origin coordinate conversion round-trips accurately', () => {
  const kochi = { lat: 9.966, lon: 76.242 };
  const local = wgs84ToLocalMeters(kochi, KERALA_REF_ORIGIN);
  const back = localMetersToWgs84(local, KERALA_REF_ORIGIN);
  assert.ok(Math.abs(back.lat - kochi.lat) < 1e-6);
  assert.ok(Math.abs(back.lon - kochi.lon) < 1e-6);
});

test('512m chunk grid calculates active 3x3 ring and directional prefetch chunks', () => {
  const center = localMetersToChunk({ x: 120, z: -40 }, 512);
  assert.equal(center.gx, 0);
  assert.equal(center.gz, -1);
  const bounds = chunkBoundsMeters(center);
  assert.equal(bounds.maxX - bounds.minX, 512);
  assert.equal(bounds.maxZ - bounds.minZ, 512);

  const ring = getActiveChunkRing(center, 1);
  assert.equal(ring.length, 9);

  const prefetchEast = getPrefetchChunkIds(center, 1, 14, 0);
  assert.equal(prefetchEast.length, 3);
  assert.ok(prefetchEast.every((id) => id.includes('_2_')));
});

test('Phase 1 honest coverage report checks 14 districts, duplicates, and missing datasets', () => {
  const report = buildPhase1CoverageReport();
  assert.equal(report.manifestValid, true);
  assert.equal(report.districtCount, 14);
  assert.equal(report.boundaryCount, 14);
  assert.equal(report.duplicateIds, 0);
  assert.equal(report.pmtilesArchiveCount, 5);
  assert.ok(report.missingDatasets.length >= 4);
  assert.ok(report.approxBoundarySumKm2 > 15000);
});
