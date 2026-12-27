import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FICTIONAL_BRANDS,
  VEHICLE_ECOSYSTEM,
  getBrandById,
  pickTrafficVehicleForRoad,
  isVehicleAllowedOnRoad,
  inferLocalityFromBiome,
} from './vehicleEcosystem.ts';

const FORBIDDEN_TRADEMARKS = [
  'maruti',
  'suzuki',
  'hyundai',
  'tata',
  'mahindra',
  'ashok leyland',
  'ksrtc',
  'bajaj',
  'honda',
  'royal enfield',
  'volvo',
  'toyota',
  'bmw',
  'mercedes',
  'yamaha',
  'tvs',
  'piaggio',
  'eicher',
  'bharatbenz',
  'scania',
  'jcb',
];

test('vehicle ecosystem has unique ids and valid brand references', () => {
  const seen = new Set<string>();
  const brandIds = new Set(FICTIONAL_BRANDS.map((b) => b.id));
  assert.ok(VEHICLE_ECOSYSTEM.length >= 35, 'Expected rich Kerala fleet >= 35 vehicles');
  for (const v of VEHICLE_ECOSYSTEM) {
    assert.ok(!seen.has(v.id), `Duplicate vehicle id: ${v.id}`);
    seen.add(v.id);
    assert.ok(brandIds.has(v.brandId), `Missing brand ${v.brandId} for ${v.id}`);
    assert.ok(v.lengthM > 1 && v.widthM > 0.5 && v.heightM > 0.8);
    assert.ok(v.collisionProxy.radiusM > 0.4);
    assert.ok(v.lodBudgets.lite < v.lodBudgets.balanced && v.lodBudgets.balanced < v.lodBudgets.high);
  }
});

test('strict IP compliance: zero real-world trademarks in displayed names/brands', () => {
  for (const b of FICTIONAL_BRANDS) {
    const low = b.name.toLowerCase();
    for (const tm of FORBIDDEN_TRADEMARKS) {
      assert.ok(!low.includes(tm), `Brand "${b.name}" contains forbidden trademark "${tm}"`);
    }
  }
  for (const v of VEHICLE_ECOSYSTEM) {
    const hay = `${v.displayName} ${v.tagline} ${v.liveryLabel ?? ''} ${getBrandById(v.brandId).name}`.toLowerCase();
    for (const tm of FORBIDDEN_TRADEMARKS) {
      assert.ok(!hay.includes(tm), `Vehicle "${v.id}" contains forbidden trademark "${tm}"`);
    }
  }
});

test('road-class filtering keeps heavy lorries off narrow village lanes', () => {
  const container = VEHICLE_ECOSYSTEM.find((v) => v.id === 'cochin-container-40')!;
  assert.equal(isVehicleAllowedOnRoad(container, 'residential'), false);
  assert.equal(isVehicleAllowedOnRoad(container, 'trunk'), true);
  for (let i = 0; i < 40; i++) {
    const picked = pickTrafficVehicleForRoad('residential', 'village', (i * 0.173) % 1);
    assert.equal(picked.id === 'cochin-container-40', false);
    assert.equal(picked.id === 'palakkad-tanker', false);
    assert.equal(picked.id === 'night-sleeper-coach', false);
  }
});

test('locality inference maps Kerala biomes cleanly', () => {
  assert.equal(inferLocalityFromBiome('highland_ghat'), 'hill');
  assert.equal(inferLocalityFromBiome('backwater_coastal'), 'coastal');
  assert.equal(inferLocalityFromBiome('palakkad_plain'), 'village');
  assert.equal(inferLocalityFromBiome('midland_urban'), 'urban');
});
