// Pure math & classification helpers for offline pre-built Kerala real-footprint tiles.
// Zero Three.js dependencies so everything runs directly under node:test.

export type RealBuildingFamily =
  | 'tiled_house'
  | 'modern_house'
  | 'commercial'
  | 'office'
  | 'hotel'
  | 'hospital'
  | 'school'
  | 'worship'
  | 'fuel'
  | 'apartment';

export interface RealTileMeta {
  id: string;
  label: string;
  labelMl: string;
  district: string;
  biome: string;
  origin: { lat: number; lon: number };
  boundsM: { halfW: number; halfH: number };
  counts: { roads: number; buildings: number; water: number; pois: number };
}

export interface RealRoadFeature {
  k: string;
  n?: string;
  s?: string;
  p: [number, number][];
}

export interface RealBuildingFeature {
  id: number;
  t?: string;
  a?: string;
  n?: string;
  f: number;
  h: number;
  minHeightM?: number;
  r?: string;
  roofMaterial?: string;
  facadeMaterial?: string;
  dataSource?: 'overture' | 'osm' | 'openfreemap';
  featureKind?: 'building' | 'building_part';
  floorCountBasis?: string | null;
  heightBasis?: string | null;
  p: [number, number][];
}

export interface RealWaterFeature {
  t: string;
  n?: string;
  p: [number, number][];
}

export interface RealPoiFeature {
  c: string;
  n?: string;
  p: [number, number][];
}

export interface RealDemGrid {
  size: number;
  halfW: number;
  halfH: number;
  baseElevationM: number;
  maxReliefM: number;
  heights: number[]; // row-major size x size, relative meters from baseElevationM
  sourceName?: string;
}

export interface RealLandcoverFeature {
  c: string; // 'forest' | 'wood' | 'grass' | 'farmland' | 'park' | 'sand' | 'wetland'
  p: [number, number][];
}

export interface RealTownTileData extends RealTileMeta {
  attribution: string;
  source?: 'openfreemap_dem' | 'offline_osm';
  roads: RealRoadFeature[];
  buildings: RealBuildingFeature[];
  water: RealWaterFeature[];
  pois: RealPoiFeature[];
  landcover?: RealLandcoverFeature[];
  railways?: [number, number][][];
  demGrid?: RealDemGrid;
}

/** Bilinearly samples a real terrain elevation grid in local meters (0 if absent). */
export function sampleDemGrid(dem: RealDemGrid | undefined, x: number, z: number): number {
  if (!dem || dem.size < 2 || dem.heights.length < dem.size * dem.size) return 0;
  const n = dem.size;
  const u = Math.max(0, Math.min(1, (x + dem.halfW) / (dem.halfW * 2)));
  const v = Math.max(0, Math.min(1, (z + dem.halfH) / (dem.halfH * 2)));
  const gx = u * (n - 1);
  const gz = v * (n - 1);
  const ix = Math.min(n - 2, Math.floor(gx));
  const iz = Math.min(n - 2, Math.floor(gz));
  const fx = gx - ix;
  const fz = gz - iz;
  const h00 = dem.heights[iz * n + ix] ?? 0;
  const h10 = dem.heights[iz * n + (ix + 1)] ?? 0;
  const h01 = dem.heights[(iz + 1) * n + ix] ?? 0;
  const h11 = dem.heights[(iz + 1) * n + (ix + 1)] ?? 0;
  const top = h00 + (h10 - h00) * fx;
  const bot = h01 + (h11 - h01) * fx;
  return top + (bot - top) * fz;
}

export interface BuildingAabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  family: RealBuildingFamily;
}

export interface RoadSpawnPoint {
  x: number;
  z: number;
  heading: number;
  roadName?: string;
}

export const ROAD_WIDTH_BY_CLASS: Record<string, number> = {
  trunk: 12.0,
  primary: 10.5,
  secondary: 9.0,
  tertiary: 7.8,
  unclassified: 6.4,
  residential: 5.8,
  living_street: 5.0,
  service: 4.4,
  pedestrian: 5.2,
};

export function roadWidthForClass(highwayClass: string): number {
  return ROAD_WIDTH_BY_CLASS[highwayClass] ?? 5.6;
}

export function polygonCentroid(ring: [number, number][]): [number, number] {
  if (ring.length === 0) return [0, 0];
  let sx = 0;
  let sz = 0;
  for (const pt of ring) {
    sx += pt[0];
    sz += pt[1];
  }
  return [sx / ring.length, sz / ring.length];
}

export function polygonAreaM2(ring: [number, number][]): number {
  if (ring.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(sum) * 0.5;
}

export function computeRingAabb(ring: [number, number][], family: RealBuildingFamily): BuildingAabb {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    cx: (minX + maxX) * 0.5,
    cz: (minZ + maxZ) * 0.5,
    halfW: (maxX - minX) * 0.5,
    halfD: (maxZ - minZ) * 0.5,
    family,
  };
}

export function isPointInPolygon(px: number, pz: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    const intersect = zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const dx = px - (ax + t * vx);
  const dz = pz - (az + t * vz);
  return dx * dx + dz * dz;
}

export function isPointOnRealRoad(
  px: number,
  pz: number,
  roads: RealRoadFeature[],
  extraPad = 1.5
): boolean {
  for (const r of roads) {
    const hw = roadWidthForClass(r.k) * 0.5 + extraPad;
    const hwSq = hw * hw;
    const pts = r.p;
    for (let i = 0; i < pts.length - 1; i++) {
      if (pointToSegmentDistSq(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= hwSq) {
        return true;
      }
    }
  }
  return false;
}

export function isPointInsideAnyBuildingBox(
  px: number,
  pz: number,
  boxes: BuildingAabb[],
  pad = 0
): boolean {
  for (const b of boxes) {
    if (px >= b.minX - pad && px <= b.maxX + pad && pz >= b.minZ - pad && pz <= b.maxZ + pad) {
      return true;
    }
  }
  return false;
}

export function classifyRealBuildingFamily(
  b: RealBuildingFeature,
  areaM2: number
): RealBuildingFamily {
  const typeTag = (b.t || '').toLowerCase();
  const amenity = (b.a || '').toLowerCase();
  const name = (b.n || '').toLowerCase();

  if (amenity === 'fuel' || name.includes('fuel') || name.includes('petrol') || name.includes('hp ') || name.includes('indian oil')) {
    return 'fuel';
  }
  if (
    typeTag === 'hospital' ||
    amenity === 'hospital' ||
    amenity === 'clinic' ||
    amenity === 'pharmacy' ||
    name.includes('hospital')
  ) {
    return 'hospital';
  }
  if (typeTag === 'school' || typeTag === 'college' || typeTag === 'university' || amenity === 'school') {
    return 'school';
  }
  if (
    typeTag === 'church' ||
    typeTag === 'temple' ||
    typeTag === 'mosque' ||
    typeTag === 'chapel' ||
    amenity === 'place_of_worship'
  ) {
    return 'worship';
  }
  if (typeTag === 'hotel' || amenity === 'hotel' || amenity === 'guest_house' || name.includes('hotel') || name.includes('residency')) {
    return 'hotel';
  }
  if (typeTag === 'apartments' || (b.f >= 4 && areaM2 >= 180)) {
    return 'apartment';
  }
  if (
    typeTag === 'office' ||
    typeTag === 'government' ||
    amenity === 'office' ||
    amenity === 'government' ||
    name.includes('secretariat') ||
    name.includes('office') ||
    name.includes('technopark') ||
    name.includes('corporation') ||
    name.includes('department') ||
    name.includes('ministry')
  ) {
    return 'office';
  }
  if (
    typeTag === 'commercial' ||
    typeTag === 'retail' ||
    typeTag === 'shop' ||
    amenity === 'restaurant' ||
    amenity === 'cafe' ||
    amenity === 'bank' ||
    amenity === 'bakery' ||
    amenity === 'supermarket'
  ) {
    return 'commercial';
  }
  if (b.f >= 2 || (b.r && b.r === 'flat') || areaM2 > 210) {
    return 'modern_house';
  }
  // Classic single-storey Kerala tiled house heuristic for smaller residential footprints
  return Math.abs(b.id) % 5 <= 3 ? 'tiled_house' : 'modern_house';
}

/**
 * Picks the clearest main road segment closest to the center of the tile so the
 * player's autorickshaw spawns cleanly ON an actual road aligned with its heading.
 */
export function selectRealRoadSpawn(
  roads: RealRoadFeature[],
  buildingBoxes?: BuildingAabb[]
): RoadSpawnPoint {
  const rank = (k: string): number => {
    switch (k) {
      case 'trunk':
      case 'primary':
        return 5;
      case 'secondary':
        return 4;
      case 'tertiary':
        return 3;
      case 'residential':
      case 'unclassified':
        return 2;
      default:
        return 1;
    }
  };

  let bestScore = -Infinity;
  let best: RoadSpawnPoint = { x: 0, z: 0, heading: 0 };

  for (const r of roads) {
    if (r.p.length < 2) continue;
    const priority = rank(r.k);
    for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, az] = r.p[i];
      const [bx, bz] = r.p[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      if (segLen < 8) continue;
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      const distCenter = Math.hypot(mx, mz);
      let clearanceBonus = 0;
      if (buildingBoxes && buildingBoxes.length > 0) {
        let minBoxDist = Infinity;
        for (const b of buildingBoxes) {
          const dx = Math.max(b.minX - mx, 0, mx - b.maxX);
          const dz = Math.max(b.minZ - mz, 0, mz - b.maxZ);
          const d = Math.hypot(dx, dz);
          if (d < minBoxDist) minBoxDist = d;
        }
        if (minBoxDist < 4.5) clearanceBonus = -180;
        else if (minBoxDist < 7.5) clearanceBonus = -75;
        else clearanceBonus = Math.min(35, minBoxDist * 2);
      }
      const score = priority * 65 + Math.min(40, segLen) + clearanceBonus - distCenter * 0.65;
      if (score > bestScore) {
        bestScore = score;
        // Vehicle local forward is -Z, so heading angle satisfies (-sin(h), -cos(h)) = dir
        const dx = bx - ax;
        const dz = bz - az;
        best = {
          x: mx,
          z: mz,
          heading: Math.atan2(-dx, -dz),
          roadName: r.n,
        };
      }
    }
  }
  return best;
}

/** Maps a placeId or district name to a pre-built real Kerala street tile id if available */
export function matchRealTileId(placeId: string, tileIndex: RealTileMeta[]): string | null {
  if (tileIndex.some((t) => t.id === placeId)) return placeId;
  const lower = placeId.toLowerCase();
  if (lower.includes('fortkochi') || lower.includes('kochi')) {
    return tileIndex.find((t) => t.id === 'kl-ekm-fortkochi')?.id ?? null;
  }
  if (lower.includes('alappuzha') || lower.includes('alleppey') || lower.includes('punnamada')) {
    return tileIndex.find((t) => t.id === 'kl-alp-alappuzha')?.id ?? null;
  }
  if (lower.includes('munnar')) {
    return tileIndex.find((t) => t.id === 'kl-idk-munnar')?.id ?? null;
  }
  if (lower.includes('thrissur') || lower.includes('round') || lower.includes('vadakkunnathan')) {
    return tileIndex.find((t) => t.id === 'kl-tsr-round')?.id ?? null;
  }
  if (lower.includes('palakkad') || lower.includes('pkd')) {
    return tileIndex.find((t) => t.id === 'kl-pkd-fort')?.id ?? null;
  }
  if (lower.includes('kozhikode') || lower.includes('calicut') || lower.includes('mittayi')) {
    return tileIndex.find((t) => t.id === 'kl-kzd-smstreet')?.id ?? null;
  }
  return null;
}
