// Shared Floating-Origin Coordinate & 512m / 256m Spatial Chunk Grid Module
// Decoupled pure math module shared between MapLibre/Leaflet GIS inspection,
// offline Python chunk manifests, Three.js streaming, traffic, and physics.
// NEVER mix raw degrees, metres, and Web Mercator without explicit conversion here.

export type ChunkGridSizeM = 128 | 256 | 512;

export interface GeoCoord {
  lat: number;
  lon: number;
}

export interface LocalMeters {
  x: number; // East (+) / West (-) metres from floating origin
  z: number; // South (+) / North (-) metres from floating origin (Three.js ground plane)
}

export interface ChunkKey {
  gx: number;
  gz: number;
  gridSizeM: ChunkGridSizeM;
  chunkId: string;
}

export interface ChunkBoundsMeters {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

export const KERALA_REF_ORIGIN: GeoCoord = {
  lat: 10.45,
  lon: 76.25,
};

const M_PER_DEG_LAT = 110574.0;

function metersPerDegLonAt(latDeg: number): number {
  return 111320.0 * Math.cos((latDeg * Math.PI) / 180);
}

/** Converts WGS84 lat/lon into floating-origin local ground-plane metres (Three.js X east, Z south) */
export function wgs84ToLocalMeters(coord: GeoCoord, origin: GeoCoord = KERALA_REF_ORIGIN): LocalMeters {
  const mPerLon = metersPerDegLonAt(origin.lat);
  return {
    x: (coord.lon - origin.lon) * mPerLon,
    z: -(coord.lat - origin.lat) * M_PER_DEG_LAT,
  };
}

/** Inverse conversion from local floating-origin metres back to WGS84 lat/lon */
export function localMetersToWgs84(pos: LocalMeters, origin: GeoCoord = KERALA_REF_ORIGIN): GeoCoord {
  const mPerLon = metersPerDegLonAt(origin.lat);
  return {
    lat: origin.lat - pos.z / M_PER_DEG_LAT,
    lon: origin.lon + pos.x / mPerLon,
  };
}

export function formatChunkId(gx: number, gz: number, gridSizeM: ChunkGridSizeM = 512): string {
  return `c_${gridSizeM}m_${gx}_${gz}`;
}

export function localMetersToChunk(pos: LocalMeters, gridSizeM: ChunkGridSizeM = 512): ChunkKey {
  const gx = Math.floor(pos.x / gridSizeM);
  const gz = Math.floor(pos.z / gridSizeM);
  return { gx, gz, gridSizeM, chunkId: formatChunkId(gx, gz, gridSizeM) };
}

export function chunkBoundsMeters(key: ChunkKey): ChunkBoundsMeters {
  return {
    minX: key.gx * key.gridSizeM,
    minZ: key.gz * key.gridSizeM,
    maxX: (key.gx + 1) * key.gridSizeM,
    maxZ: (key.gz + 1) * key.gridSizeM,
  };
}

/** Returns square ring of active chunks around player (e.g., radius 1 => 3x3 = 9 chunks) */
export function getActiveChunkRing(center: ChunkKey, radiusChunks: number): ChunkKey[] {
  const r = Math.max(0, Math.floor(radiusChunks));
  const out: ChunkKey[] = [];
  for (let dz = -r; dz <= r; dz++) {
    for (let dx = -r; dx <= r; dx++) {
      const gx = center.gx + dx;
      const gz = center.gz + dz;
      out.push({
        gx,
        gz,
        gridSizeM: center.gridSizeM,
        chunkId: formatChunkId(gx, gz, center.gridSizeM),
      });
    }
  }
  return out;
}

/** Returns extra chunks to prefetch ahead along the vehicle travel direction vector */
export function getPrefetchChunkIds(
  center: ChunkKey,
  radiusChunks: number,
  velX: number,
  velZ: number
): string[] {
  const speed = Math.hypot(velX, velZ);
  if (speed < 1.5) return [];
  const activeSet = new Set(getActiveChunkRing(center, radiusChunks).map((c) => c.chunkId));
  const nx = velX / speed;
  const nz = velZ / speed;
  const stepX = Math.abs(nx) >= 0.35 ? Math.sign(nx) : 0;
  const stepZ = Math.abs(nz) >= 0.35 ? Math.sign(nz) : 0;
  const prefetched = new Set<string>();
  const ring = radiusChunks + 1;

  for (let offset = -radiusChunks; offset <= radiusChunks; offset++) {
    if (stepX !== 0) {
      prefetched.add(formatChunkId(center.gx + stepX * ring, center.gz + offset, center.gridSizeM));
    }
    if (stepZ !== 0) {
      prefetched.add(formatChunkId(center.gx + offset, center.gz + stepZ * ring, center.gridSizeM));
    }
  }
  return Array.from(prefetched).filter((id) => !activeSet.has(id));
}

/** Planar local metric shoelace area in km² from WGS84 [lat, lon] ring */
export function computeRingAreaKm2(ringLatLon: [number, number][]): number {
  if (ringLatLon.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < ringLatLon.length; i++) {
    const a = wgs84ToLocalMeters({ lat: ringLatLon[i][0], lon: ringLatLon[i][1] });
    const next = ringLatLon[(i + 1) % ringLatLon.length];
    const b = wgs84ToLocalMeters({ lat: next[0], lon: next[1] });
    sum += a.x * (-b.z) - b.x * (-a.z);
  }
  return Math.abs(sum) * 0.5 / 1_000_000;
}
