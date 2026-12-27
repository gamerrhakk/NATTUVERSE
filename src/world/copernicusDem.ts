// Copernicus DEM GLO-30 Elevation Integration for NATTUVERSE 3D Terrain Chunks
// Loads the real baked ESA Copernicus DSM GLO-30 elevation dataset (public/data/tvm-copernicus-dem.json)
// and provides exact bilinear elevation sampling + seamless world-aligned chunk height grids
// for Thiruvananthapuram (Trivandrum) district — from Arabian Sea coast (0m) to Ponmudi &
// Agasthyakoodam Western Ghats peaks (1,700m+).

import type { RealDemGrid } from './realTileGeometry';

const EARTH_RADIUS_M = 6378137;

export interface CopernicusDemSubgrid {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
  cols: number;
  rows: number;
  minM: number;
  maxM: number;
  heights: number[]; // row-major from maxLat (north) down to minLat (south)
}

export interface CopernicusDemBundle {
  source: string;
  license: string;
  districtId: string;
  districtName: string;
  generatedAt: string;
  district: CopernicusDemSubgrid;
  city?: CopernicusDemSubgrid;
}

export function isPointInSubgrid(grid: CopernicusDemSubgrid, lat: number, lon: number): boolean {
  return lat >= grid.minLat && lat <= grid.maxLat && lon >= grid.minLon && lon <= grid.maxLon;
}

export function isInsideCopernicusBundle(bundle: CopernicusDemBundle | null | undefined, lat: number, lon: number): boolean {
  if (!bundle) return false;
  return isPointInSubgrid(bundle.district, lat, lon);
}

/** Bilinearly samples a Copernicus DEM subgrid in real meters above sea level. */
export function sampleCopernicusSubgrid(grid: CopernicusDemSubgrid, lat: number, lon: number): number {
  const u = Math.max(0, Math.min(1, (lon - grid.minLon) / Math.max(1e-9, grid.maxLon - grid.minLon)));
  const v = Math.max(0, Math.min(1, (grid.maxLat - lat) / Math.max(1e-9, grid.maxLat - grid.minLat)));
  const gx = u * (grid.cols - 1);
  const gz = v * (grid.rows - 1);
  const x0 = Math.min(grid.cols - 2, Math.floor(gx));
  const z0 = Math.min(grid.rows - 2, Math.floor(gz));
  const fx = gx - x0;
  const fz = gz - z0;
  const h00 = grid.heights[z0 * grid.cols + x0] ?? 0;
  const h10 = grid.heights[z0 * grid.cols + (x0 + 1)] ?? 0;
  const h01 = grid.heights[(z0 + 1) * grid.cols + x0] ?? 0;
  const h11 = grid.heights[(z0 + 1) * grid.cols + (x0 + 1)] ?? 0;
  const top = h00 + (h10 - h00) * fx;
  const bot = h01 + (h11 - h01) * fx;
  return top + (bot - top) * fz;
}

/** Samples real Copernicus GLO-30 meters using the high-res city grid when inside Trivandrum metro. */
export function sampleCopernicusElevationM(
  bundle: CopernicusDemBundle,
  lat: number,
  lon: number
): number {
  if (bundle.city && isPointInSubgrid(bundle.city, lat, lon)) {
    return sampleCopernicusSubgrid(bundle.city, lat, lon);
  }
  return sampleCopernicusSubgrid(bundle.district, lat, lon);
}

/** Converts local world meters (x=east, z=south) around an origin back to WGS84 lat/lon. */
export function localMetersToLatLon(
  x: number,
  z: number,
  originLat: number,
  originLon: number
): [number, number] {
  const rad = Math.PI / 180;
  const lat = originLat - (z / EARTH_RADIUS_M) / rad;
  const lon = originLon + (x / (EARTH_RADIUS_M * Math.cos(originLat * rad))) / rad;
  return [lat, lon];
}

export interface CopernicusDemGridOptions {
  /** Vertical scale multiplier for drivable hills vs dramatic mountains (default auto from relief). */
  reliefScale?: number;
  /** Clamp min/max relative height in scene meters so roads stay drivable while peaks look heroic. */
  clampMinM?: number;
  clampMaxM?: number;
  /** Optional biome hint to soften coastal DSM noise. */
  biome?: string;
}

/**
 * Generates a RealDemGrid centered on (originLat, originLon) straight from real
 * ESA Copernicus DEM GLO-30 elevation data.
 */
export function buildCopernicusDemGrid(
  bundle: CopernicusDemBundle,
  originLat: number,
  originLon: number,
  halfW: number,
  halfH: number,
  size = 33,
  options: CopernicusDemGridOptions = {}
): RealDemGrid {
  const gridHalfW = halfW * 1.35;
  const gridHalfH = halfH * 1.35;
  const baseRaw = sampleCopernicusElevationM(bundle, originLat, originLon);

  const isCoastal = options.biome === 'coastal' || options.biome === 'backwater' || baseRaw < 8;
  const isMountain = baseRaw > 180 || options.biome === 'highland_ghat' || options.biome === 'forest_waterfall';
  const scale = options.reliefScale ?? (isMountain ? 0.38 : isCoastal ? 0.45 : 0.62);
  const clampMin = options.clampMinM ?? (isCoastal ? -14 : -95);
  const clampMax = options.clampMaxM ?? (isMountain ? 120 : 100);

  const heights = new Array<number>(size * size);
  let minR = Infinity;
  let maxR = -Infinity;

  for (let iz = 0; iz < size; iz++) {
    const vz = -gridHalfH + (iz / (size - 1)) * (gridHalfH * 2);
    for (let ix = 0; ix < size; ix++) {
      const vx = -gridHalfW + (ix / (size - 1)) * (gridHalfW * 2);
      const [lat, lon] = localMetersToLatLon(vx, vz, originLat, originLon);
      const absH = sampleCopernicusElevationM(bundle, lat, lon);
      const rel = Math.max(clampMin, Math.min(clampMax, (absH - baseRaw) * scale));
      const rounded = Math.round(rel * 100) / 100;
      heights[iz * size + ix] = rounded;
      if (rounded < minR) minR = rounded;
      if (rounded > maxR) maxR = rounded;
    }
  }

  return {
    size,
    halfW: gridHalfW,
    halfH: gridHalfH,
    baseElevationM: Math.round(baseRaw),
    maxReliefM: Math.round((maxR - minR) * 10) / 10,
    heights,
    sourceName: 'Copernicus DEM GLO-30',
  } as RealDemGrid & { sourceName?: string };
}

/**
 * Computes the seamless world-space terrain Y height at local (x, z) from Copernicus DEM GLO-30
 * relative to originElevationM so every 512m×512m chunk stitches flush with zero border cracks!
 */
export function sampleSeamlessCopernicusY(
  bundle: CopernicusDemBundle,
  originLat: number,
  originLon: number,
  originBaseM: number,
  x: number,
  z: number,
  reliefScale = 0.55
): number {
  const [lat, lon] = localMetersToLatLon(x, z, originLat, originLon);
  const absH = sampleCopernicusElevationM(bundle, lat, lon);
  return Math.max(-18, Math.min(340, (absH - originBaseM) * reliefScale));
}

let cachedBundle: CopernicusDemBundle | null = null;
let loadPromise: Promise<CopernicusDemBundle | null> | null = null;

/** Browser loader for baked real Copernicus DEM GLO-30 data (/data/tvm-copernicus-dem.json). */
export async function loadTrivandrumCopernicusDem(): Promise<CopernicusDemBundle | null> {
  if (cachedBundle) return cachedBundle;
  if (typeof fetch === 'undefined') return null;
  if (!loadPromise) {
    loadPromise = fetch('/data/tvm-copernicus-dem.json')
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as CopernicusDemBundle;
        if (!json?.district?.heights?.length) return null;
        cachedBundle = json;
        return json;
      })
      .catch(() => null);
  }
  return loadPromise;
}

export function getCachedCopernicusDem(): CopernicusDemBundle | null {
  return cachedBundle;
}
