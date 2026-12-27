// Pure Overture Maps + OpenStreetMap Building Attribute Schema & Coverage Helpers
// Matches the exact provenance rules of nattuverse_building_audit.py:
//   - Only explicit upstream num_floors / building:levels / height values count as explicit.
//   - Missing values stay null / unknown — never mislabelled as measured 1-floor buildings.
//   - Overture building_part features carry minHeightM so upper parts stack cleanly in 3D.

import type { RealBuildingFamily, RealBuildingFeature } from './realTileGeometry';

export type BuildingDataSource = 'overture' | 'osm' | 'openfreemap';
export type BuildingFeatureKind = 'building' | 'building_part';
export type ResolvedRoofKind = 'pitched_tile' | 'dome' | 'flat_slab' | 'metal_sheet';

export interface BuildingCoverageSummary {
  total: number;
  buildingsCount: number;
  buildingPartsCount: number;
  explicitFloorsCount: number;
  explicitFloorsPct: number;
  explicitHeightCount: number;
  explicitHeightPct: number;
  explicitRoofCount: number;
  explicitRoofPct: number;
  bySource: Record<string, number>;
}

/** Parses a numeric height in metres (converts ft/feet/foot/' cleanly; safe against words like 'lift'). */
export function parseBuildingHeightM(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 && value <= 600 ? Math.round(value * 100) / 100 : null;
  }
  const text = String(value).trim().toLowerCase().replace(/,/g, '.');
  if (!text || text === 'null' || text === 'nan' || text === 'none') return null;
  const match = text.match(/[-+]?\d+(?:\.\d+)?/);
  if (!match) return null;
  let num = Number(match[0]);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (/\b(ft|feet|foot)\b|['′]/.test(text)) {
    num *= 0.3048;
  }
  if (num > 600) return null;
  return Math.round(num * 100) / 100;
}

/** Parses an explicit positive integer floor count (Overture num_floors or OSM building:levels). */
export function parseExplicitFloorCount(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text || ['null', 'nan', 'none'].includes(text.toLowerCase())) return null;
  const num = Number(text);
  if (!Number.isFinite(num) || num <= 0 || num > 150) return null;
  if (Math.abs(num - Math.round(num)) > 1e-6) return null;
  return Math.round(num);
}

/** Maps upstream Overture/OSM roof_shape + roof_material + family to a concrete 3D roof renderer kind. */
export function resolveRoofGeometryKind(
  roofShape: string | undefined,
  roofMaterial: string | undefined,
  family: RealBuildingFamily
): ResolvedRoofKind {
  const shape = (roofShape || '').toLowerCase().trim();
  const mat = (roofMaterial || '').toLowerCase().trim();

  if (shape === 'dome' || shape === 'onion' || shape === 'round' || (family === 'worship' && !shape)) {
    return 'dome';
  }
  if (mat === 'metal' || mat === 'steel' || mat === 'zinc' || mat === 'aluminium' || mat === 'tin') {
    return 'metal_sheet';
  }
  if (
    shape === 'gabled' ||
    shape === 'hipped' ||
    shape === 'pyramidal' ||
    shape === 'half-hipped' ||
    shape === 'skillion' ||
    shape === 'mansard'
  ) {
    return 'pitched_tile';
  }
  if (shape === 'flat') {
    return 'flat_slab';
  }
  if (family === 'tiled_house' || family === 'school') {
    return 'pitched_tile';
  }
  return 'flat_slab';
}

/** Summarizes honest upstream explicit coverage across a list of buildings/building_parts. */
export function summarizeBuildingCoverage(buildings: RealBuildingFeature[]): BuildingCoverageSummary {
  let buildingsCount = 0;
  let buildingPartsCount = 0;
  let explicitFloorsCount = 0;
  let explicitHeightCount = 0;
  let explicitRoofCount = 0;
  const bySource: Record<string, number> = {};

  for (const b of buildings) {
    if (b.featureKind === 'building_part') buildingPartsCount++;
    else buildingsCount++;

    if (b.floorCountBasis) explicitFloorsCount++;
    if (b.heightBasis) explicitHeightCount++;
    if (b.r || b.roofMaterial) explicitRoofCount++;

    const srcKey = b.dataSource || 'unknown';
    bySource[srcKey] = (bySource[srcKey] ?? 0) + 1;
  }

  const total = buildings.length;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);

  return {
    total,
    buildingsCount,
    buildingPartsCount,
    explicitFloorsCount,
    explicitFloorsPct: pct(explicitFloorsCount),
    explicitHeightCount,
    explicitHeightPct: pct(explicitHeightCount),
    explicitRoofCount,
    explicitRoofPct: pct(explicitRoofCount),
    bySource,
  };
}
