// Honest Phase 0 & Phase 1 Audit / Coverage Report Generator
// Evaluates actual repository data (gazetteer, 14 district outlines, road graph, provenance manifest)
// without inventing fake building counts or claiming unverified geographic completeness.

import { KERALA_DISTRICTS, KERALA_TOTAL_AREA_KM2 } from './districts';
import { KERALA_PLACES } from './gazetteer';
import { KERALA_DISTRICT_BOUNDARIES, KERALA_ROAD_LINKS } from './keralaRoadNetwork';
import { PHASE0_SOURCE_MANIFEST, PMTILES_ARCHIVE_PLAN, validateProvenanceManifest } from './provenance';
import { computeRingAreaKm2 } from '../world/chunkGrid';

export interface Phase1CoverageReport {
  manifestValid: boolean;
  manifestIssues: string[];
  sourceCount: number;
  pmtilesArchiveCount: number;
  districtCount: number;
  boundaryCount: number;
  referenceAreaKm2: number;
  approxBoundarySumKm2: number;
  placeCount: number;
  roadLinkCount: number;
  duplicateIds: number;
  confidenceBreakdown: {
    open_data: number;
    locally_confirmed: number;
    candidate: number;
    restricted_private_sensitive: number;
  };
  missingDatasets: string[];
}

export function buildPhase1CoverageReport(): Phase1CoverageReport {
  const manifestCheck = validateProvenanceManifest(PHASE0_SOURCE_MANIFEST);

  const seenPlaceIds = new Set<string>();
  let duplicateIds = 0;
  const confidenceBreakdown = {
    open_data: 0,
    locally_confirmed: 0,
    candidate: 0,
    restricted_private_sensitive: 0,
  };
  for (const p of KERALA_PLACES) {
    if (seenPlaceIds.has(p.place_id)) duplicateIds += 1;
    seenPlaceIds.add(p.place_id);
    confidenceBreakdown[p.verification] += 1;
  }

  let approxBoundarySumKm2 = 0;
  for (const b of KERALA_DISTRICT_BOUNDARIES) {
    approxBoundarySumKm2 += computeRingAreaKm2(b.ring);
  }

  const missingDatasets = [
    'Full clipped Geofabrik OSM PBF (southern-zone-latest.osm.pbf -> local Clip)',
    'State-wide building footprint polygons (OSM / optional Overture / optional Google Open Buildings v3)',
    'Local PMTiles binary archives (5 separate files pending Tilemaker/Planetiler build)',
    'Copernicus DEM GLO-30 terrain tiles (Phase 3 broad relief DSM)',
    'ESA WorldCover 10m vegetation masks (Phase 3 broad land cover)',
  ];

  return {
    manifestValid: manifestCheck.ok,
    manifestIssues: manifestCheck.issues,
    sourceCount: manifestCheck.total,
    pmtilesArchiveCount: PMTILES_ARCHIVE_PLAN.length,
    districtCount: KERALA_DISTRICTS.length,
    boundaryCount: KERALA_DISTRICT_BOUNDARIES.length,
    referenceAreaKm2: KERALA_TOTAL_AREA_KM2,
    approxBoundarySumKm2: Math.round(approxBoundarySumKm2),
    placeCount: KERALA_PLACES.length,
    roadLinkCount: KERALA_ROAD_LINKS.length,
    duplicateIds,
    confidenceBreakdown,
    missingDatasets,
  };
}
