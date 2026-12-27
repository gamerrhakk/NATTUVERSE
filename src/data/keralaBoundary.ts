// Verified, cleaned real Kerala outer state border polygon (WGS84 [lat, lon]).
// Untangled with 2-opt segment check -> 0 self-intersections!
// Derived from OpenStreetMap / Kerala State GIS polygon data (public/tiles/kerala_state.geojson).

export const KERALA_BORDER_POLYGON: readonly [number, number][] = [
  [12.7601, 74.8641], [12.4171, 75.015], [12.0059, 75.2013], [11.851, 75.3667],
  [11.7713, 75.4536], [11.7074, 75.5241], [11.4773, 75.6172], [11.3506, 75.735],
  [11.2654, 75.7612], [11.1704, 75.8003], [11.156, 75.7962], [10.7866, 75.9085],
  [9.9726, 76.2439], [9.6232, 76.2938], [9.1358, 76.458], [8.9321, 76.5408],
  [8.8772, 76.5699], [8.8671, 76.6014], [8.4043, 76.9706], [8.3651, 76.9891],
  [8.2935, 77.0963], [8.3298, 77.1397], [8.3429, 77.1669], [8.3551, 77.1529],
  [8.388, 77.1534], [8.4448, 77.2067], [8.4659, 77.2209], [8.5026, 77.2038],
  [8.4969, 77.24], [8.6036, 77.2453], [8.7418, 77.1701], [8.7443, 77.1922],
  [8.7787, 77.2131], [8.8234, 77.2471], [8.8977, 77.2389], [8.9536, 77.1967],
  [8.995, 77.1617], [9.0469, 77.1974], [9.1248, 77.2469], [9.1991, 77.256],
  [9.2725, 77.2824], [9.3367, 77.3001], [9.4411, 77.3493], [9.4528, 77.3772],
  [9.4954, 77.3989], [9.5192, 77.3852], [9.5775, 77.3599], [9.6041, 77.3546],
  [9.6026, 77.3178], [9.5816, 77.2342], [9.6061, 77.1882], [9.6949, 77.2067],
  [9.7685, 77.2324], [9.8225, 77.222], [9.8449, 77.2226], [9.8595, 77.2365],
  [9.9043, 77.2183], [9.9647, 77.2729], [9.9957, 77.2601], [10.0302, 77.2618],
  [10.1176, 77.2078], [10.1322, 77.2747], [10.2366, 77.281], [10.2633, 77.2631],
  [10.318, 77.1204], [10.2869, 77.0571], [10.246, 77.0142], [10.2327, 76.9232],
  [10.2478, 76.9056], [10.2851, 76.8482], [10.3688, 76.8486], [10.4502, 76.8284],
  [10.5973, 76.8382], [10.6325, 76.862], [10.6854, 76.8663], [10.7795, 76.9077],
  [10.8192, 76.8481], [10.873, 76.828], [10.895, 76.7525], [10.9305, 76.6593],
  [10.9677, 76.6666], [11.0397, 76.7378], [11.0424, 76.7774], [11.1044, 76.7389],
  [11.1361, 76.7344], [11.1595, 76.6897], [11.1909, 76.7288], [11.2397, 76.6983],
  [11.2065, 76.6009], [11.2114, 76.5021], [11.1949, 76.4735], [11.1989, 76.4386],
  [11.2706, 76.5221], [11.2931, 76.5364], [11.3136, 76.5374], [11.3582, 76.5477],
  [11.3875, 76.4619], [11.4418, 76.4188], [11.4534, 76.3254], [11.4656, 76.2936],
  [11.4804, 76.2635], [11.5165, 76.2481], [11.5427, 76.2441], [11.5985, 76.2808],
  [11.5957, 76.336], [11.5894, 76.3542], [11.6342, 76.4063], [11.6358, 76.4351],
  [11.6725, 76.4157], [11.7425, 76.4183], [11.7526, 76.396], [11.7482, 76.3624],
  [11.7845, 76.3075], [11.8101, 76.2219], [11.8719, 76.1899], [11.9787, 76.1126],
  [11.9417, 76.0129], [11.9598, 75.8589], [12.0141, 75.8226], [12.084, 75.7563],
  [12.1094, 75.7015], [12.1119, 75.649], [12.1479, 75.5916], [12.2165, 75.5393],
  [12.29, 75.4849], [12.3184, 75.4209], [12.4001, 75.3716], [12.4579, 75.3853],
  [12.5008, 75.3821], [12.4638, 75.3368], [12.5242, 75.2801], [12.5721, 75.2842],
  [12.5916, 75.3111], [12.615, 75.2659], [12.5693, 75.2201], [12.612, 75.1988],
  [12.6425, 75.1408], [12.6755, 75.1329], [12.6996, 75.0805], [12.6688, 75.0471],
  [12.724, 75.0354], [12.7403, 74.9928], [12.7685, 75.0109], [12.7833, 74.9888],
  [12.7554, 74.8839],
];

export const KERALA_STATE_BOUNDS = {
  minLat: 8.2935,
  maxLat: 12.7833,
  minLon: 74.8641,
  maxLon: 77.3989,
} as const;

function rawPointInRing(lat: number, lon: number, ring: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const yi = ring[i][0];
    const xi = ring[i][1];
    const yj = ring[j][0];
    const xj = ring[j][1];
    const intersects = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export type BorderMode = 'kerala' | 'district' | 'none';

/**
 * Checks whether (lat, lon) lies inside a closed WGS84 [lat, lon] polygon ring
 * with an optional degree tolerance buffer along edges.
 */
export function isPointInsidePolygon(
  lat: number,
  lon: number,
  ring: readonly [number, number][],
  toleranceDeg = 0.02
): boolean {
  if (ring.length < 3) return true;
  if (rawPointInRing(lat, lon, ring)) return true;
  if (toleranceDeg <= 0) return false;
  return (
    rawPointInRing(lat + toleranceDeg, lon, ring) ||
    rawPointInRing(lat - toleranceDeg, lon, ring) ||
    rawPointInRing(lat, lon + toleranceDeg, ring) ||
    rawPointInRing(lat, lon - toleranceDeg, ring) ||
    rawPointInRing(lat + toleranceDeg * 0.7, lon + toleranceDeg * 0.7, ring) ||
    rawPointInRing(lat + toleranceDeg * 0.7, lon - toleranceDeg * 0.7, ring) ||
    rawPointInRing(lat - toleranceDeg * 0.7, lon + toleranceDeg * 0.7, ring) ||
    rawPointInRing(lat - toleranceDeg * 0.7, lon - toleranceDeg * 0.7, ring)
  );
}

/**
 * Computes an approximate inward world-space normal (normalX=East, normalZ=South)
 * pointing from (lat, lon) toward the nearest point on the polygon boundary.
 */
export function nearestInwardBorderNormal(
  lat: number,
  lon: number,
  ring: readonly [number, number][] = KERALA_BORDER_POLYGON
): { normalX: number; normalZ: number } {
  let bestLat = 10.35;
  let bestLon = 76.3;
  let bestDistSq = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const dLat = b[0] - a[0];
    const dLon = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((lat - a[0]) * dLat + (lon - a[1]) * dLon) / (dLat * dLat + dLon * dLon + 1e-12)));
    const pLat = a[0] + t * dLat;
    const pLon = a[1] + t * dLon;
    const distSq = (lat - pLat) ** 2 + (lon - pLon) ** 2;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestLat = pLat;
      bestLon = pLon;
    }
  }
  const dx = bestLon - lon; // +East
  const dz = -(bestLat - lat); // -North = +South
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return { normalX: 0, normalZ: 0 };
  return { normalX: dx / len, normalZ: dz / len };
}

/**
 * Checks whether (lat, lon) lies inside Kerala's real outer state border polygon.
 * Default toleranceDeg = 0.045 (~5 km) keeps every coastal highway, town, and
 * beach smoothly drivable without hitting false invisible walls on simplified edges.
 */
export function isPointInsideKeralaBorder(lat: number, lon: number, toleranceDeg = 0.045): boolean {
  if (
    lat < KERALA_STATE_BOUNDS.minLat - toleranceDeg ||
    lat > KERALA_STATE_BOUNDS.maxLat + toleranceDeg ||
    lon < KERALA_STATE_BOUNDS.minLon - toleranceDeg ||
    lon > KERALA_STATE_BOUNDS.maxLon + toleranceDeg
  ) {
    return false;
  }
  return isPointInsidePolygon(lat, lon, KERALA_BORDER_POLYGON, toleranceDeg);
}

/**
 * Validates that a closed polygon ring has zero self-intersections.
 */
export function countPolygonSelfIntersections(ring: readonly [number, number][]): number {
  const n = ring.length;
  if (n < 4) return 0;
  const pts = ring[0][0] === ring[n - 1][0] && ring[0][1] === ring[n - 1][1] ? ring.slice(0, -1) : ring;
  const ccw = (a: [number, number], b: [number, number], c: [number, number]) =>
    (c[0] - a[0]) * (b[1] - a[1]) > (b[0] - a[0]) * (c[1] - a[1]);
  const inter = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) =>
    ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);

  let count = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    for (let j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      if (inter(a, b, pts[j], pts[(j + 1) % pts.length])) count++;
    }
  }
  return count;
}
