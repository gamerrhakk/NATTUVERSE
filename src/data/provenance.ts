// Phase 0 & 1 Provenance, Confidence, Building & Chunk Schemas (Section 17)
// Enforces zero-cost open data rules, honest confidence classification, and corrected licences.

export type ConfidenceLevel = 'verified' | 'mapped' | 'inferred' | 'procedural' | 'unknown';

export interface ProvenanceRecord {
  source_id: string;
  source_name: string;
  source_url: string;
  download_date: string;
  source_version: string;
  licence: string;
  attribution_text: string;
  redistribution_allowed: boolean;
  modification_allowed: boolean;
  share_alike_requirement: string;
  coverage: string;
  coordinate_reference_system: string;
  resolution_or_scale: string;
  notes: string;
}

export type ArchitecturalFamilyId =
  | 'kerala_tiled_residence'
  | 'laterite_tile_house'
  | 'nalukettu_courtyard'
  | 'modern_concrete_house'
  | 'compact_urban_rowhouse'
  | 'modern_flat_villa'
  | 'luxury_compound_villa'
  | 'apartment_block'
  | 'coastal_residence'
  | 'hill_plantation_house'
  | 'small_roadside_commercial'
  | 'mixed_shop_residence'
  | 'tea_shop_bakery'
  | 'workshop_garage'
  | 'public_service_office'
  | 'hospital_clinic'
  | 'religious_heritage_landmark';

export interface BuildingRecord {
  building_id: string;
  footprint_source: 'osm' | 'overture' | 'google_open_buildings' | 'official' | 'procedural';
  source_feature_id: string | null;
  geometry_ref: string;
  known_type: string | null;
  known_levels: number | null;
  known_height_m: number | null;
  known_roof: string | null;
  generated_family: ArchitecturalFamilyId;
  generated_seed: number;
  confidence: ConfidenceLevel;
  /** Separate honesty tag: footprints may be mapped while facades/roofs are procedural reconstructions */
  appearance_confidence: 'procedural' | 'verified';
  licence_ref: string;
}

export interface WorldChunkRecord {
  chunk_id: string;
  grid_size_m: 256 | 512;
  bounds_projected: [number, number, number, number];
  district_id: string;
  layers: {
    terrain: string | null;
    roads: string | null;
    buildings: string | null;
    vegetation: string | null;
    water: string | null;
    poi: string | null;
  };
  estimated_memory_mb: number;
  source_versions: string[];
  build_version: string;
}

export const PMTILES_ARCHIVE_PLAN = [
  {
    id: 'kerala_roads',
    filename: 'kerala_roads.pmtiles',
    layer: 'roads',
    licence: 'ODbL 1.0',
    minZoom: 6,
    maxZoom: 15,
    description: 'National/state highways, district roads, shortcuts, village lanes, tracks',
  },
  {
    id: 'kerala_buildings',
    filename: 'kerala_buildings.pmtiles',
    layer: 'buildings',
    licence: 'ODbL 1.0 (separate supplementary layers kept independent)',
    minZoom: 12,
    maxZoom: 15,
    description: 'Mapped building footprints with source IDs; regional 3D facades reconstructed procedurally',
  },
  {
    id: 'kerala_poi',
    filename: 'kerala_poi.pmtiles',
    layer: 'poi',
    licence: 'ODbL 1.0',
    minZoom: 8,
    maxZoom: 15,
    description: 'Shops, hospitals, fuel/EV stations, hotels, restaurants, offices, tourist spots',
  },
  {
    id: 'kerala_water',
    filename: 'kerala_water.pmtiles',
    layer: 'water',
    licence: 'ODbL 1.0',
    minZoom: 6,
    maxZoom: 14,
    description: 'Arabian Sea coastline, rivers, canals, backwaters, lakes, reservoirs',
  },
  {
    id: 'kerala_boundaries',
    filename: 'kerala_boundaries.pmtiles',
    layer: 'boundaries',
    licence: 'Layer-specific (verify before redistribution)',
    minZoom: 5,
    maxZoom: 12,
    description: 'Kerala state outline & 14 district administrative boundaries',
  },
] as const;

export const PHASE0_SOURCE_MANIFEST: ProvenanceRecord[] = [
  {
    source_id: 'osm-geofabrik-south-india',
    source_name: 'OpenStreetMap Southern India Extract (Geofabrik)',
    source_url: 'https://download.geofabrik.de/asia/india/southern-zone-latest.osm.pbf',
    download_date: 'pending-local-download',
    source_version: 'latest',
    licence: 'ODbL 1.0',
    attribution_text: '© OpenStreetMap contributors (ODbL)',
    redistribution_allowed: true,
    modification_allowed: true,
    share_alike_requirement: 'Adapted OSM-derived databases distributed publicly must be shared under ODbL 1.0.',
    coverage: 'Southern India (clip locally to actual Kerala polygon)',
    coordinate_reference_system: 'EPSG:4326 (project to EPSG:32643 for metrics)',
    resolution_or_scale: 'Community-mapped vectors (variable rural completeness)',
    notes: 'No bulk tile scraping; no Overpass hammering. Missing widths/levels/houses remain unknown.',
  },
  {
    source_id: 'kerala-state-gis-boundaries',
    source_name: 'Kerala State GIS / KSDI Boundaries',
    source_url: 'https://ksdi.kerala.gov.in/',
    download_date: 'pending-local-verification',
    source_version: 'verify-portal-date',
    licence: 'Layer-specific — verify download terms before redistribution',
    attribution_text: 'Kerala State GIS Portal / KSDI (layer-specific terms)',
    redistribution_allowed: false,
    modification_allowed: false,
    share_alike_requirement: 'Check exact download page before bundling.',
    coverage: 'Kerala state & 14 districts (38,863 km² ref)',
    coordinate_reference_system: 'EPSG:4326 / UTM 43N',
    resolution_or_scale: 'Administrative polygon vectors',
    notes: 'Verify individual dataset reuse licence; preview polygons are simplified regional approximations.',
  },
  {
    source_id: 'copernicus-dem-glo30',
    source_name: 'Copernicus DEM GLO-30',
    source_url: 'https://dataspace.copernicus.eu/',
    download_date: 'pending-phase3-download',
    source_version: 'GLO-30 Public',
    licence: 'Copernicus DEM Free & Open Access Licence',
    attribution_text: 'Copernicus WorldDEM-30 © DLR / Airbus / ESA',
    redistribution_allowed: true,
    modification_allowed: true,
    share_alike_requirement: 'Attribution required.',
    coverage: 'Kerala landmass',
    coordinate_reference_system: 'EPSG:4326 (EGM2008 vertical)',
    resolution_or_scale: '30m Digital Surface Model (DSM)',
    notes: 'DSM includes vegetation & buildings — NOT bare-earth road elevation and NO sea-floor bathymetry.',
  },
  {
    source_id: 'esa-worldcover-10m',
    source_name: 'ESA WorldCover 10m',
    source_url: 'https://esa-worldcover.org/en/data-access',
    download_date: 'pending-phase3-download',
    source_version: 'v200',
    licence: 'CC BY 4.0',
    attribution_text: '© ESA WorldCover project / Copernicus Sentinel data',
    redistribution_allowed: true,
    modification_allowed: true,
    share_alike_requirement: 'None (CC BY 4.0 attribution).',
    coverage: 'Kerala 10m land-cover classes',
    coordinate_reference_system: 'EPSG:4326',
    resolution_or_scale: '10m raster classification',
    notes: 'Broad land cover only — cannot pinpoint individual coconut trees or separate all paddy fields.',
  },
  {
    source_id: 'overture-maps-foundation',
    source_name: 'Overture Maps Foundation (Optional)',
    source_url: 'https://overturemaps.org/',
    download_date: 'optional-not-downloaded',
    source_version: 'verify-release',
    licence: 'CDLA-Permissive-2.0 preferred; source-specific terms apply',
    attribution_text: 'Overture Maps Foundation & source-specific contributors',
    redistribution_allowed: true,
    modification_allowed: true,
    share_alike_requirement: 'Source-specific (e.g., OSM features remain ODbL).',
    coverage: 'Supplementary buildings, places, addresses, transportation, water',
    coordinate_reference_system: 'EPSG:4326',
    resolution_or_scale: 'Vector GeoParquet',
    notes: 'Not universally CC-BY or ODbL; inspect theme-level terms before bundling.',
  },
  {
    source_id: 'google-open-buildings-v3',
    source_name: 'Google Open Buildings v3 (Optional)',
    source_url: 'https://sites.research.google/gr/open-buildings/',
    download_date: 'optional-not-downloaded',
    source_version: 'v3',
    licence: 'CC BY 4.0 and ODbL',
    attribution_text: 'Google Open Buildings v3 (CC BY 4.0 / ODbL)',
    redistribution_allowed: true,
    modification_allowed: true,
    share_alike_requirement: 'Verify dual CC BY 4.0 / ODbL obligations on redistribution.',
    coverage: 'South Asia AI-detected roof footprints',
    coordinate_reference_system: 'EPSG:4326',
    resolution_or_scale: 'AI roof polygons with confidence score',
    notes: 'Footprints only — does NOT identify shops, luxury villas, hospitals, or traditional houses.',
  },
  {
    source_id: 'nattuverse-procedural-assets',
    source_name: 'NATTUVERSE Original Procedural World & Audio',
    source_url: 'local://src/',
    download_date: '2026-12-24',
    source_version: '1.0.0',
    licence: 'Project Original (MIT code)',
    attribution_text: 'NATTUVERSE original procedural geometry, textures, Blender bpy script, and Web Audio synth.',
    redistribution_allowed: true,
    modification_allowed: true,
    share_alike_requirement: 'None',
    coverage: 'Playable vertical slice, 5 Kerala Radio synth stations, Blender generator',
    coordinate_reference_system: 'Local floating-origin metres (EPSG:32643 ref)',
    resolution_or_scale: 'Procedural game assets',
    notes: 'Reconstructed buildings are regional archetypes, not exact representations of private properties.',
  },
];

const FORBIDDEN_EXTRACTION_PATTERNS = [
  'maps.googleapis.com',
  'maps.google.com',
  'streetview',
  'photorealistic 3d tiles',
  'tile.googleapis.com',
];

export function isForbiddenSource(record: ProvenanceRecord): boolean {
  const haystack = `${record.source_id} ${record.source_name} ${record.source_url} ${record.notes}`.toLowerCase();
  return FORBIDDEN_EXTRACTION_PATTERNS.some((p) => haystack.includes(p));
}

export function validateProvenanceManifest(records: ProvenanceRecord[]): {
  ok: boolean;
  issues: string[];
  total: number;
} {
  const issues: string[] = [];
  const seen = new Set<string>();
  for (const r of records) {
    if (!r.source_id || seen.has(r.source_id)) {
      issues.push(`Duplicate or empty source_id: ${r.source_id}`);
    }
    seen.add(r.source_id);
    if (!r.licence || /unknown/i.test(r.licence)) {
      issues.push(`${r.source_id}: licence must be explicitly known before redistribution.`);
    }
    if (!r.attribution_text) {
      issues.push(`${r.source_id}: missing attribution_text.`);
    }
    if (isForbiddenSource(r)) {
      issues.push(`${r.source_id}: violates zero-cost / no-Google-Maps-extraction policy.`);
    }
  }
  return { ok: issues.length === 0, issues, total: records.length };
}
