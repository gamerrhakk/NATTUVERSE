// Centralized Coordinate Projection, Kerala Terrain Heightmap, Water/Canal & Road Network
// Single source of truth used by Rendering, Vehicle Physics, Building Clearance, Poles, and Traffic AI.

export const KERALA_ORIGIN = {
  lat: 9.9658, // Fort Kochi reference latitude
  lon: 76.2421, // Fort Kochi reference longitude
};

const METRES_PER_DEG_LAT = 110574;
const METRES_PER_DEG_LON = 111320 * Math.cos((KERALA_ORIGIN.lat * Math.PI) / 180);

// 1:100 compressed pilot coordinate mapping for regional display
export function latLonToWorld(lat: number, lon: number, scale = 1): { x: number; z: number } {
  return {
    x: ((lon - KERALA_ORIGIN.lon) * METRES_PER_DEG_LON) / scale,
    z: -((lat - KERALA_ORIGIN.lat) * METRES_PER_DEG_LAT) / scale,
  };
}

export function worldToLatLon(x: number, z: number, scale = 1): { lat: number; lon: number } {
  return {
    lat: KERALA_ORIGIN.lat - (z * scale) / METRES_PER_DEG_LAT,
    lon: KERALA_ORIGIN.lon + (x * scale) / METRES_PER_DEG_LON,
  };
}

export const WATER_LEVEL = -0.4;
export const RAIL_X = 78;
export const CROSSING_Z_MAIN = 10;
export const CROSSING_Z_SOUTH = 108;
export const STATION_Z = 44; // Kerala Railway Station centered cleanly between main and south crossings

export const WORLD_BOUNDS = {
  minX: -138,
  maxX: 152,
  minZ: -136,
  maxZ: 132,
};

export interface RoadPoint {
  x: number;
  y: number;
  z: number;
}

export type SurfaceType = 'asphalt' | 'gravel' | 'cobble' | 'bridge' | 'sand';
export type RoadClass = 'nh' | 'sh' | 'shortcut' | 'village';

export interface RoadSegment {
  id: string;
  name: string;
  width: number;
  surface: SurfaceType;
  roadClass?: RoadClass;
  points: RoadPoint[];
  isClosedLoop?: boolean;
  isBridge?: boolean;
  hasGuardrail?: boolean;
  hasPoles?: boolean;
}

function sampleCatmull(pts: RoadPoint[], subdivisions: number): RoadPoint[] {
  const out: RoadPoint[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const interp = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({
        x: interp(p0.x, p1.x, p2.x, p3.x),
        y: interp(p0.y, p1.y, p2.y, p3.y),
        z: interp(p0.z, p1.z, p2.z, p3.z),
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Backwater canal centerline z(x)
export function canalCenterZ(x: number): number {
  return 76 + 6 * Math.sin(x * 0.028);
}

export function canalHalfWidth(): number {
  return 10.5;
}

// Authoritative road network (flat/smoothly sloped splines)
export const ROAD_SEGMENTS: RoadSegment[] = [
  {
    id: 'nh-main-ew',
    name: 'Malabar Coastal–Market Avenue',
    width: 11,
    surface: 'asphalt',
    roadClass: 'nh',
    hasPoles: true,
    points: sampleCatmull(
      [
        { x: -112, y: 0.06, z: 10 },
        { x: -64, y: 0.06, z: 10 },
        { x: -10, y: 0.06, z: 10 },
        { x: 42, y: 0.06, z: 10 },
        { x: 78, y: 0.06, z: 10 },
        { x: 126, y: 0.06, z: 10 },
      ],
      6
    ),
  },
  {
    id: 'fort-kochi-promenade',
    name: 'Fort Kochi Coastal Promenade',
    width: 9.5,
    surface: 'cobble',
    roadClass: 'sh',
    hasPoles: true,
    points: sampleCatmull(
      [
        { x: -112, y: 0.08, z: -48 },
        { x: -112, y: 0.08, z: -12 },
        { x: -112, y: 0.08, z: 10 },
        { x: -112, y: 0.08, z: 36 },
        { x: -112, y: 0.08, z: 72 },
        { x: -100, y: 0.08, z: 106 },
        { x: -58, y: 0.08, z: 112 },
        { x: -10, y: 0.08, z: 108 },
      ],
      5
    ),
  },
  {
    id: 'market-waterfall-spur',
    name: 'Athirappilly Forest Approach',
    width: 9,
    surface: 'asphalt',
    roadClass: 'sh',
    hasPoles: true,
    points: sampleCatmull(
      [
        { x: -36, y: 0.06, z: 10 },
        { x: -36, y: 0.1, z: -28 },
        { x: -36, y: 0.35, z: -64 },
        { x: -36, y: 1.0, z: -96 },
        { x: -36, y: 1.4, z: -116 },
      ],
      5
    ),
  },
  {
    id: 'kochi-north-connector',
    name: 'Cherai Backroad',
    width: 8,
    surface: 'asphalt',
    roadClass: 'sh',
    points: sampleCatmull(
      [
        { x: -112, y: 0.08, z: -48 },
        { x: -78, y: 0.1, z: -64 },
        { x: -36, y: 0.35, z: -64 },
      ],
      5
    ),
  },
  {
    id: 'alleppey-bund-loop',
    name: 'Alappuzha Backwater Bund Road',
    width: 8.6,
    surface: 'bridge',
    roadClass: 'sh',
    hasGuardrail: true,
    points: sampleCatmull(
      [
        { x: -10, y: 0.06, z: 10 },
        { x: -10, y: 0.08, z: 46 },
        { x: -10, y: 0.08, z: 108 },
        { x: 18, y: 0.12, z: 108 },
        { x: 42, y: 0.25, z: 108 },
        { x: 78, y: 0.08, z: 108 },
        { x: 118, y: 0.1, z: 108 },
        { x: 126, y: 0.12, z: 74 },
        { x: 126, y: 0.1, z: 42 },
        { x: 126, y: 0.06, z: 10 },
      ],
      6
    ),
  },
  {
    id: 'alleppey-bridge-span',
    name: 'Kuttanad Canal Arch Bridge',
    width: 8.8,
    surface: 'bridge',
    roadClass: 'nh',
    isBridge: true,
    hasGuardrail: true,
    points: sampleCatmull(
      [
        { x: 42, y: 0.06, z: 10 },
        { x: 42, y: 0.12, z: 42 },
        { x: 42, y: 0.55, z: 62 },
        { x: 42, y: 2.85, z: 82 },
        { x: 42, y: 0.55, z: 100 },
        { x: 42, y: 0.15, z: 108 },
      ],
      6
    ),
  },
  {
    id: 'munnar-hairpin-climb',
    name: 'Munnar Tea-Estate Hairpin Ridge',
    width: 8.8,
    surface: 'asphalt',
    roadClass: 'sh',
    hasGuardrail: true,
    points: sampleCatmull(
      [
        { x: 126, y: 0.06, z: 10 },
        { x: 126, y: 0.8, z: -18 },
        { x: 124, y: 2.4, z: -42 },
        { x: 96, y: 4.1, z: -52 },
        { x: 88, y: 5.8, z: -72 },
        { x: 120, y: 7.8, z: -84 },
        { x: 118, y: 9.2, z: -98 },
        { x: 96, y: 8.6, z: -116 },
        { x: 54, y: 6.2, z: -118 },
        { x: 10, y: 3.6, z: -118 },
        { x: -36, y: 1.4, z: -116 },
      ],
      7
    ),
  },
  {
    id: 'estate-gravel-loop',
    name: 'Cardamom Estate Track',
    width: 7.0,
    surface: 'gravel',
    roadClass: 'shortcut',
    points: sampleCatmull(
      [
        { x: -10, y: 0.06, z: 10 },
        { x: -10, y: 0.15, z: -26 },
        { x: 24, y: 0.45, z: -42 },
        { x: 52, y: 0.3, z: -20 },
        { x: 52, y: 0.08, z: 10 },
      ],
      5
    ),
  },
  {
    id: 'muzhappilangad-drivein-beach',
    name: 'Muzhappilangad Drive-in Beach',
    width: 11.5,
    surface: 'sand',
    roadClass: 'sh',
    points: sampleCatmull(
      [
        { x: -112, y: 0.08, z: -44 },
        { x: -124, y: 0.05, z: -24 },
        { x: -126, y: 0.04, z: 0 },
        { x: -126, y: 0.04, z: 24 },
        { x: -126, y: 0.04, z: 48 },
        { x: -124, y: 0.05, z: 70 },
        { x: -112, y: 0.08, z: 88 },
      ],
      5
    ),
  },
  {
    id: 'market-shortcut-alley',
    name: 'Market Bypass Shortcut',
    width: 6.2,
    surface: 'asphalt',
    roadClass: 'shortcut',
    points: sampleCatmull(
      [
        { x: -36, y: 0.06, z: 10 },
        { x: -44, y: 0.07, z: 34 },
        { x: -44, y: 0.07, z: 66 },
        { x: -34, y: 0.07, z: 88 },
        { x: -10, y: 0.08, z: 96 },
      ],
      5
    ),
  },
  {
    id: 'village-panchayat-road',
    name: 'Coconut Grove Panchayat Road',
    width: 5.6,
    surface: 'cobble',
    roadClass: 'village',
    points: sampleCatmull(
      [
        { x: -68, y: 0.06, z: 10 },
        { x: -68, y: 0.08, z: -24 },
        { x: -64, y: 0.14, z: -38 },
        { x: -36, y: 0.18, z: -34 },
      ],
      5
    ),
  },
  {
    id: 'highland-shortcut-pass',
    name: 'Ghat Forest Shortcut Pass',
    width: 6.0,
    surface: 'gravel',
    roadClass: 'shortcut',
    points: sampleCatmull(
      [
        { x: 52, y: 0.3, z: -20 },
        { x: 66, y: 1.4, z: -34 },
        { x: 78, y: 2.6, z: -42 },
        { x: 96, y: 4.1, z: -52 },
      ],
      5
    ),
  },
  {
    id: 'south-coastal-village-lane',
    name: 'Panchayat Backwater Village Lane',
    width: 5.6,
    surface: 'cobble',
    roadClass: 'village',
    points: sampleCatmull(
      [
        { x: -112, y: 0.08, z: 52 },
        { x: -78, y: 0.08, z: 52 },
        { x: -44, y: 0.07, z: 52 },
        { x: -10, y: 0.08, z: 50 },
      ],
      5
    ),
  },
];

// Traffic circuit loop (left-hand Kerala driving loop across flat/gentle avenues)
export const TRAFFIC_LOOP_MAIN: RoadPoint[] = sampleCatmull(
  [
    { x: -112, y: 0.08, z: 10 },
    { x: -64, y: 0.06, z: 10 },
    { x: -10, y: 0.06, z: 10 },
    { x: 42, y: 0.06, z: 10 },
    { x: 78, y: 0.06, z: 10 },
    { x: 126, y: 0.06, z: 10 },
    { x: 126, y: 0.1, z: 60 },
    { x: 126, y: 0.1, z: 108 },
    { x: 78, y: 0.08, z: 108 },
    { x: 42, y: 0.15, z: 108 },
    { x: -10, y: 0.08, z: 108 },
    { x: -58, y: 0.08, z: 112 },
    { x: -100, y: 0.08, z: 106 },
    { x: -112, y: 0.08, z: 68 },
    { x: -112, y: 0.08, z: 10 },
  ],
  8
);

export const TRAFFIC_LOOP_INNER: RoadPoint[] = sampleCatmull(
  [
    { x: -36, y: 0.06, z: 10 },
    { x: -10, y: 0.06, z: 10 },
    { x: 42, y: 0.06, z: 10 },
    { x: 42, y: 0.55, z: 62 },
    { x: 42, y: 2.85, z: 82 },
    { x: 42, y: 0.15, z: 108 },
    { x: -10, y: 0.08, z: 108 },
    { x: -10, y: 0.08, z: 54 },
    { x: -10, y: 0.06, z: 10 },
    { x: -36, y: 0.06, z: 10 },
  ],
  7
);

export interface RoadQueryResult {
  distance: number;
  height: number;
  surface: SurfaceType;
  segmentId: string;
  onRoad: boolean;
  roadHalfWidth: number;
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { distSq: number; t: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ez = pz - az;
    return { distSq: ex * ex + ez * ez, t: 0 };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  const ex = px - cx;
  const ez = pz - cz;
  return { distSq: ex * ex + ez * ez, t };
}

export function queryNearestRoad(x: number, z: number): RoadQueryResult {
  let bestDistSq = Infinity;
  let bestHeight = 0;
  let bestSurface: SurfaceType = 'asphalt';
  let bestId = '';
  let bestHalfWidth = 5;

  for (let s = 0; s < ROAD_SEGMENTS.length; s++) {
    const seg = ROAD_SEGMENTS[s];
    const pts = seg.points;
    const hw = seg.width * 0.5;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const r = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z);
      // Slight preference for active bridge deck when inside its footprint
      const margin = r.distSq < (hw + 1.5) * (hw + 1.5) && seg.isBridge ? -0.5 : 0;
      if (r.distSq + margin < bestDistSq) {
        bestDistSq = r.distSq + margin;
        bestHeight = a.y + (b.y - a.y) * r.t;
        bestSurface = seg.surface;
        bestId = seg.id;
        bestHalfWidth = hw;
      }
    }
  }

  const distance = Math.sqrt(Math.max(0, bestDistSq));
  return {
    distance,
    height: bestHeight,
    surface: bestSurface,
    segmentId: bestId,
    onRoad: distance <= bestHalfWidth + 0.6,
    roadHalfWidth: bestHalfWidth,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Raw natural terrain height (before flattening directly under roads)
export function naturalTerrainHeightAt(x: number, z: number): number {
  let h = 0;

  // 1. Arabian Sea sloping shoreline on the West (leaves firm golden drive-in beach shelf around x = -118..-131)
  if (x < -129) {
    const seaT = smoothstep(-129, -152, x);
    h -= seaT * 3.2;
  }

  // 2. Western Ghats / Munnar hill mass in North-East quadrant
  const dxHill = (x - 118) / 72;
  const dzHill = (z + 96) / 68;
  const hillDistSq = dxHill * dxHill + dzHill * dzHill;
  if (hillDistSq < 2.5) {
    h += Math.exp(-hillDistSq * 1.15) * 10.5;
  }

  // Secondary waterfall cliff ridge North-West
  const dxCliff = (x + 36) / 56;
  const dzCliff = (z + 138) / 30;
  const cliffSq = dxCliff * dxCliff + dzCliff * dzCliff;
  if (cliffSq < 3.0) {
    h += Math.exp(-cliffSq * 1.4) * 14.0;
  }

  // Distant Western Ghats mountain backdrop ring on North & East horizon (smooth continuous ridge)
  const northT = smoothstep(-105, -235, z);
  const eastT = smoothstep(125, 255, x);
  const ridgeMask = Math.max(northT, eastT);
  if (ridgeMask > 0.001) {
    const wave =
      0.68 +
      0.22 * Math.sin(x * 0.022 + z * 0.018) +
      0.14 * Math.cos(x * 0.041 - z * 0.029) +
      0.08 * Math.sin(x * 0.07 + 1.2);
    h += ridgeMask * ridgeMask * 48 * wave;
  }

  // Gentle organic Kerala midland undulation
  h += 0.35 * Math.sin(x * 0.032) * Math.cos(z * 0.028) * (1 - smoothstep(-105, -125, x));

  // Keep central town market area flat and crisp
  const marketMask = 1 - smoothstep(45, 78, Math.hypot(x + 10, z - 10));
  h *= 1 - marketMask * 0.95;

  // 3. Backwater canal depression (Alappuzha East/South)
  if (x > -24) {
    const cZ = canalCenterZ(x);
    const cDist = Math.abs(z - cZ);
    const canalFade = smoothstep(-24, -4, x);
    const hw = canalHalfWidth();
    if (cDist < hw + 8) {
      const bankT = 1 - smoothstep(hw - 2, hw + 7, cDist);
      h = h * (1 - bankT * canalFade) + (-2.2) * (bankT * canalFade);
    }
  }

  return h;
}

// Unified ground height used for both vehicles (smooth across bridges!) and grounded props
export function groundHeightAt(x: number, z: number): number {
  const road = queryNearestRoad(x, z);
  const nat = naturalTerrainHeightAt(x, z);

  // On bridge span, return bridge deck height cleanly
  if (road.segmentId === 'alleppey-bridge-span' && road.distance <= road.roadHalfWidth + 1.0) {
    return road.height;
  }

  const blendStart = road.roadHalfWidth + 0.8;
  const blendEnd = road.roadHalfWidth + 10.5;
  const t = smoothstep(blendStart, blendEnd, road.distance);
  return road.height * (1 - t) + nat * t;
}

export function surfaceTypeAt(x: number, z: number): SurfaceType | 'earth' {
  const road = queryNearestRoad(x, z);
  if (road.onRoad) return road.surface;
  return 'earth';
}

export interface BuildingExclusionBox {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY?: number;
}

export function isInsideExclusionBoxes(
  x: number,
  z: number,
  boxes: BuildingExclusionBox[],
  pad = 0
): boolean {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const dx = x - b.x;
    const dz = z - b.z;
    let lx = dx;
    let lz = dz;
    if (b.rotY) {
      const c = Math.cos(-b.rotY);
      const s = Math.sin(-b.rotY);
      lx = dx * c - dz * s;
      lz = dx * s + dz * c;
    }
    if (Math.abs(lx) <= b.halfW + pad && Math.abs(lz) <= b.halfD + pad) {
      return true;
    }
  }
  return false;
}

export function isPointOnAnyRoad(x: number, z: number, margin = 0.6): boolean {
  for (let s = 0; s < ROAD_SEGMENTS.length; s++) {
    const seg = ROAD_SEGMENTS[s];
    const pts = seg.points;
    const threshold = seg.width * 0.5 + margin;
    const threshSq = threshold * threshold;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z).distSq <= threshSq) {
        return true;
      }
    }
  }
  return false;
}

export function isPointOnOtherRoad(
  x: number,
  z: number,
  excludeSegId: string,
  margin = 0.7
): boolean {
  for (let s = 0; s < ROAD_SEGMENTS.length; s++) {
    const seg = ROAD_SEGMENTS[s];
    if (seg.id === excludeSegId) continue;
    const pts = seg.points;
    const threshold = seg.width * 0.5 + margin;
    const threshSq = threshold * threshold;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z).distSq <= threshSq) {
        return true;
      }
    }
  }
  return false;
}

export function queryNearestRoadTangent(
  x: number,
  z: number
): { tx: number; tz: number; cx: number; cz: number; halfWidth: number; segmentId: string } {
  let bestDistSq = Infinity;
  let bestTx = 1;
  let bestTz = 0;
  let bestCx = x;
  let bestCz = z;
  let bestHw = 5.5;
  let bestId = '';
  for (let s = 0; s < ROAD_SEGMENTS.length; s++) {
    const seg = ROAD_SEGMENTS[s];
    const pts = seg.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const r = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z);
      if (r.distSq < bestDistSq) {
        bestDistSq = r.distSq;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.max(1e-5, Math.hypot(dx, dz));
        bestTx = dx / len;
        bestTz = dz / len;
        bestCx = a.x + dx * r.t;
        bestCz = a.z + dz * r.t;
        bestHw = seg.width * 0.5;
        bestId = seg.id;
      }
    }
  }
  return { tx: bestTx, tz: bestTz, cx: bestCx, cz: bestCz, halfWidth: bestHw, segmentId: bestId };
}

// Used by procedural buildings/trees to stay cleanly off all roads, canal & sea
export function isClearForProp(
  x: number,
  z: number,
  minRoadMargin = 5.5,
  exclusionBoxes?: BuildingExclusionBox[],
  buildingPad = 2.5
): boolean {
  if (x < -118) return false; // Arabian sea & beach edge
  if (Math.abs(x - RAIL_X) < 9.5) return false; // Railway corridor clearance
  if (x > -20 && Math.abs(z - canalCenterZ(x)) < canalHalfWidth() + 4.5) return false; // Canal water
  if (exclusionBoxes && isInsideExclusionBoxes(x, z, exclusionBoxes, buildingPad)) return false;
  const road = queryNearestRoad(x, z);
  return road.distance > road.roadHalfWidth + minRoadMargin;
}

// Deterministic seeded PRNG (Mulberry32) so every procedural asset is reproducible
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
