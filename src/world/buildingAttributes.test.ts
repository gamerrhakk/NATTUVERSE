import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBuildingHeightM,
  parseExplicitFloorCount,
  resolveRoofGeometryKind,
  summarizeBuildingCoverage,
} from './buildingAttributes';
import type { RealBuildingFeature } from './realTileGeometry';

test('parseBuildingHeightM handles metres, feet, and avoids false word matches like lift', () => {
  assert.equal(parseBuildingHeightM(12.4), 12.4);
  assert.equal(parseBuildingHeightM('9.5 m'), 9.5);
  assert.equal(parseBuildingHeightM('10 ft'), 3.05);
  assert.equal(parseBuildingHeightM('20 feet'), 6.1);
  // Words containing "ft" like "lift" or "left" must NOT convert as feet
  assert.equal(parseBuildingHeightM('10 lift'), 10);
  assert.equal(parseBuildingHeightM(null), null);
  assert.equal(parseBuildingHeightM(''), null);
  assert.equal(parseBuildingHeightM(-4), null);
});

test('parseExplicitFloorCount preserves positive whole integers only', () => {
  assert.equal(parseExplicitFloorCount(3), 3);
  assert.equal(parseExplicitFloorCount('2'), 2);
  assert.equal(parseExplicitFloorCount('2.0'), 2);
  assert.equal(parseExplicitFloorCount('2.5'), null);
  assert.equal(parseExplicitFloorCount(0), null);
  assert.equal(parseExplicitFloorCount(null), null);
  assert.equal(parseExplicitFloorCount('unknown'), null);
});

test('resolveRoofGeometryKind honors explicit Overture/OSM roof_shape and roof_material', () => {
  assert.equal(resolveRoofGeometryKind('gabled', undefined, 'modern_house'), 'pitched_tile');
  assert.equal(resolveRoofGeometryKind('hipped', 'tile', 'commercial'), 'pitched_tile');
  assert.equal(resolveRoofGeometryKind('flat', undefined, 'tiled_house'), 'flat_slab');
  assert.equal(resolveRoofGeometryKind('dome', undefined, 'commercial'), 'dome');
  assert.equal(resolveRoofGeometryKind(undefined, 'metal', 'modern_house'), 'metal_sheet');
  assert.equal(resolveRoofGeometryKind(undefined, undefined, 'tiled_house'), 'pitched_tile');
  assert.equal(resolveRoofGeometryKind(undefined, undefined, 'worship'), 'dome');
});

test('summarizeBuildingCoverage separates buildings vs building_parts and never invents explicit counts', () => {
  const sample: RealBuildingFeature[] = [
    {
      id: 1,
      f: 3,
      h: 9.6,
      r: 'gabled',
      dataSource: 'overture',
      featureKind: 'building',
      floorCountBasis: 'Overture num_floors',
      heightBasis: 'Overture height',
      p: [[0, 0], [10, 0], [10, 10], [0, 10]],
    },
    {
      id: 2,
      f: 1,
      h: 3.1,
      dataSource: 'openfreemap',
      featureKind: 'building',
      floorCountBasis: null,
      heightBasis: null,
      p: [[20, 0], [30, 0], [30, 10], [20, 10]],
    },
    {
      id: 3,
      f: 2,
      h: 6.4,
      minHeightM: 3.2,
      dataSource: 'overture',
      featureKind: 'building_part',
      floorCountBasis: 'Overture num_floors',
      heightBasis: 'Overture height',
      p: [[2, 2], [8, 2], [8, 8], [2, 8]],
    },
  ];
  const rep = summarizeBuildingCoverage(sample);
  assert.equal(rep.total, 3);
  assert.equal(rep.buildingsCount, 2);
  assert.equal(rep.buildingPartsCount, 1);
  assert.equal(rep.explicitFloorsCount, 2);
  assert.equal(rep.explicitHeightCount, 2);
  assert.equal(rep.explicitRoofCount, 1);
  assert.equal(rep.bySource.overture, 2);
  assert.equal(rep.bySource.openfreemap, 1);
});
