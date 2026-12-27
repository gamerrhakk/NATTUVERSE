export type QualityTierId = 'lite' | 'balanced' | 'high' | 'ultra';
export type QualityModeId = 'auto' | QualityTierId;

export interface QualityProfile {
  id: QualityTierId;
  label: string;
  tagline: string;
  pixelRatioCap: number;
  viewDistance: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  maxTraffic: number;
  maxRainDrops: number;
  foliageScale: number;
  chunkRadius: number;
  simpleColors: boolean;
  fogScale: number;
}

export const QUALITY_TIER_ORDER: QualityTierId[] = ['lite', 'balanced', 'high', 'ultra'];

export const QUALITY_PROFILES: Record<QualityTierId, QualityProfile> = {
  lite: {
    id: 'lite',
    label: 'Lite',
    tagline: '2-3 GB phones · shortest draw range, zero shadows',
    pixelRatioCap: 0.75,
    viewDistance: 210,
    shadowsEnabled: false,
    shadowMapSize: 512,
    maxTraffic: 5,
    maxRainDrops: 180,
    foliageScale: 0.55,
    chunkRadius: 1,
    simpleColors: true,
    fogScale: 1.32,
  },
  balanced: {
    id: 'balanced',
    label: 'Medium',
    tagline: 'Budget phones & 4 GB laptops · crisp simple colors, no shadow lag',
    pixelRatioCap: 1.0,
    viewDistance: 330,
    shadowsEnabled: false,
    shadowMapSize: 1024,
    maxTraffic: 9,
    maxRainDrops: 380,
    foliageScale: 0.85,
    chunkRadius: 1,
    simpleColors: true,
    fogScale: 1.08,
  },
  high: {
    id: 'high',
    label: 'High',
    tagline: 'Mid laptops & modern phones · soft shadows & wider sightlines',
    pixelRatioCap: 1.35,
    viewDistance: 470,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    maxTraffic: 13,
    maxRainDrops: 760,
    foliageScale: 1.0,
    chunkRadius: 2,
    simpleColors: false,
    fogScale: 0.94,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    tagline: 'Desktop GPUs · full shadows, crisp reflections & full traffic',
    pixelRatioCap: 1.85,
    viewDistance: 640,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    maxTraffic: 16,
    maxRainDrops: 1100,
    foliageScale: 1.0,
    chunkRadius: 3,
    simpleColors: false,
    fogScale: 0.82,
  },
};

export interface DataSourceRecord {
  id: string;
  title: string;
  kind: string;
  license: string;
  attribution: string;
  scope: string;
  isApproximation: boolean;
}

export const DATA_SOURCES: DataSourceRecord[] = [
  {
    id: 'nv-osm',
    title: 'OpenStreetMap (Geofabrik Local Extract)',
    kind: 'Core Road, Building & POI Source',
    license: 'ODbL 1.0 — © OpenStreetMap contributors',
    attribution: 'Community-mapped roads, buildings, shops, hospitals, fuel stations, and POIs. Local offline routing runs in-browser with zero API keys; online tiles and OSRM are optional only.',
    scope: 'All 14 Kerala districts (coverage varies by panchayat).',
    isApproximation: false,
  },
  {
    id: 'nv-kerala-gis',
    title: 'Kerala State GIS / KSDI Reference Layers',
    kind: 'Administrative Boundaries (Verify Per Layer)',
    license: 'Layer-specific — verify download terms (38,863 km² ref)',
    attribution: 'Preview district outlines are simplified reference rings until replaced by verified locally downloaded GeoJSON polygons.',
    scope: 'Kasaragod to Thiruvananthapuram state boundaries.',
    isApproximation: true,
  },
  {
    id: 'nv-elevation-landcover',
    title: 'Copernicus DEM GLO-30 & ESA WorldCover 10m (Phase 3)',
    kind: 'Broad Relief DSM & Land-Cover Masks',
    license: 'Copernicus Open Licence / CC BY 4.0',
    attribution: 'GLO-30 is a 30m Digital Surface Model (includes trees/buildings, not bare-earth road elevation or sea-floor depth). WorldCover 10m guides broad vegetation only — not individual coconut trees or every paddy parcel.',
    scope: 'Planned Phase 3 terrain & broad land-cover pipeline.',
    isApproximation: true,
  },
  {
    id: 'nv-supplementary-buildings',
    title: 'Overture Maps & Google Open Buildings v3 (Optional)',
    kind: 'Supplementary Building Footprints',
    license: 'Overture: CDLA-Permissive-2.0 preferred (source-specific) · Open Buildings: CC BY 4.0 & ODbL',
    attribution: 'Optional supplementary roof footprints kept separate from OSM. Open Buildings provides AI roof polygons only — never shop/house/hospital subtypes.',
    scope: 'Optional Phase 1–2 rural footprint gap filling.',
    isApproximation: true,
  },
  {
    id: 'nv-blender-three',
    title: 'Three.js + Blender Asset Pipeline',
    kind: 'Primary 3D Driving Engine & Procedural Models',
    license: 'MIT (Three.js) / Project Original',
    attribution: 'Standalone Three.js WebGL2 driving renderer (WebGPU optional later) separated from map inspection viewer; reconstructed buildings are procedural regional archetypes, not exact private homes.',
    scope: 'Playable pilot corridor + tools/blender_kerala_assets.py.',
    isApproximation: true,
  },
  {
    id: 'nv-typography',
    title: 'Noto Sans Malayalam & Bricolage Grotesque',
    kind: 'Web Fonts (System Fallback Offline)',
    license: 'SIL Open Font License 1.1',
    attribution: 'Open-source web typography with Malayalam conjunct shaping and offline system-font fallback.',
    scope: 'UI & bilingual signboard canvas textures.',
    isApproximation: false,
  },
];
