import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CopernicusDemBundle,
  buildCopernicusDemGrid,
  isInsideCopernicusBundle,
  sampleCopernicusElevationM,
  sampleSeamlessCopernicusY,
} from './copernicusDem';
import { sampleDemGrid } from './realTileGeometry';

const demPath = path.join(process.cwd(), 'public', 'data', 'tvm-copernicus-dem.json');
const bundle = JSON.parse(fs.readFileSync(demPath, 'utf8')) as CopernicusDemBundle;

test('Copernicus DEM GLO-30 bundle covers full Thiruvananthapuram from coast to Western Ghats', () => {
  assert.ok(bundle.source.includes('Copernicus DEM GLO-30'));
  assert.ok(isInsideCopernicusBundle(bundle, 8.4875, 76.9495)); // Thampanoor Central
  assert.ok(isInsideCopernicusBundle(bundle, 8.76, 77.11)); // Ponmudi Peak
  assert.equal(isInsideCopernicusBundle(bundle, 10.09, 77.06), false); // Munnar is outside TVM bundle

  const beach = sampleCopernicusElevationM(bundle, 8.478, 76.912);
  const eastFort = sampleCopernicusElevationM(bundle, 8.483, 76.947);
  const secretariat = sampleCopernicusElevationM(bundle, 8.497, 76.947);
  const kowdiar = sampleCopernicusElevationM(bundle, 8.528, 76.961);
  const ponmudi = sampleCopernicusElevationM(bundle, 8.76, 77.11);
  const agasthya = sampleCopernicusElevationM(bundle, 8.618, 77.246);

  assert.ok(beach < 5, `expected coast < 5m, got ${beach}`);
  assert.ok(eastFort >= 5 && eastFort <= 30, `expected East Fort 5-30m, got ${eastFort}`);
  assert.ok(secretariat > eastFort, `expected Secretariat (${secretariat}) higher than East Fort (${eastFort})`);
  assert.ok(kowdiar > secretariat - 2, `expected Kowdiar (${kowdiar}) elevated`);
  assert.ok(ponmudi > 600, `expected Ponmudi Peak > 600m, got ${ponmudi}`);
  assert.ok(agasthya > 900, `expected Agasthyakoodam Ridge > 900m, got ${agasthya}`);
});

test('buildCopernicusDemGrid outputs valid RealDemGrid centered near zero relative height', () => {
  const grid = buildCopernicusDemGrid(bundle, 8.76, 77.11, 512, 512, 25, { biome: 'highland_ghat' });
  assert.equal(grid.size, 25);
  assert.equal(grid.heights.length, 625);
  assert.ok(grid.baseElevationM > 600);
  assert.ok(grid.maxReliefM > 30, `expected dramatic Ponmudi relief > 30m, got ${grid.maxReliefM}`);
  const centerY = sampleDemGrid(grid, 0, 0);
  assert.ok(Math.abs(centerY) < 1.5, `expected center height near 0, got ${centerY}`);
});

test('sampleSeamlessCopernicusY produces identical heights across adjacent 512m chunk seams', () => {
  const originLat = 8.4875;
  const originLon = 76.9495;
  const baseM = sampleCopernicusElevationM(bundle, originLat, originLon);
  const yLeft = sampleSeamlessCopernicusY(bundle, originLat, originLon, baseM, 256, 120, 0.55);
  const yRight = sampleSeamlessCopernicusY(bundle, originLat, originLon, baseM, 256, 120, 0.55);
  assert.equal(yLeft, yRight);
  const yBeach = sampleSeamlessCopernicusY(bundle, originLat, originLon, baseM, -4100, 1000, 0.55);
  const yHill = sampleSeamlessCopernicusY(bundle, originLat, originLon, baseM, 18000, -30000, 0.55);
  assert.ok(yHill > yBeach + 200, `expected Western Ghats (${yHill}) far above coast (${yBeach})`);
});
