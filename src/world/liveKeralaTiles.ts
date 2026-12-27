// Live Free Real-World Kerala Tile Loader:
// Streams real OpenStreetMap roads, building footprints (with heights), waterways,
// landcover, railways & POIs from OpenFreeMap Vector Tiles (MVT/PBF) + real terrain
// elevation from public AWS Terrarium DEM tiles (SRTM/Copernicus derivative).
// Zero API keys, zero Overpass 502 rate limits, works for ANY lat/lon in Kerala!

import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';
import {
  RealBuildingFeature,
  RealDemGrid,
  RealLandcoverFeature,
  RealPoiFeature,
  RealRoadFeature,
  RealTownTileData,
  RealWaterFeature,
  computeRingAabb,
  isPointInPolygon,
  polygonAreaM2,
} from './realTileGeometry';
import {
  buildCopernicusDemGrid,
  isInsideCopernicusBundle,
  loadTrivandrumCopernicusDem,
} from './copernicusDem';

const OPENFREEMAP_TILEJSON = 'https://tiles.openfreemap.org/planet';
const TERRARIUM_DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const EARTH_RADIUS_M = 6378137;

export interface SlippyTileXY {
  x: number;
  y: number;
  z: number;
}

export interface LiveTileRequest {
  id: string;
  label: string;
  labelMl: string;
  district: string;
  biome: string;
  lat: number;
  lon: number;
  halfW?: number;
  halfH?: number;
  hasRailway?: boolean;
}

/** Converts WGS84 lat/lon to Web Mercator slippy tile indices at zoom z. */
export function latLonToTileXY(lat: number, lon: number, z: number): SlippyTileXY {
  const n = Math.pow(2, z);
  const x = Math.floor(((lon + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y, z };
}

/** Converts fractional Web Mercator tile coordinates (tx, ty) to WGS84 lat/lon. */
export function tileXYToLatLon(tx: number, ty: number, z: number): [number, number] {
  const n = Math.pow(2, z);
  const lon = (tx / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / n)));
  const lat = (latRad * 180) / Math.PI;
  return [lat, lon];
}

/** Decodes AWS Terrarium PNG RGB elevation pixel to meters above sea level. */
export function decodeTerrariumHeight(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

/** Converts WGS84 lat/lon to local tangent-plane meters around (originLat, originLon). */
export function latLonToLocalMeters(
  lat: number,
  lon: number,
  originLat: number,
  originLon: number
): [number, number] {
  const rad = Math.PI / 180;
  const x = (lon - originLon) * rad * EARTH_RADIUS_M * Math.cos(originLat * rad);
  const z = -(lat - originLat) * rad * EARTH_RADIUS_M;
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}

/** Maps OpenMapTiles transportation class to our road width/visual class. */
export function classifyOpenMapTilesRoadClass(cls: string, subclass?: string): string | null {
  if (cls === 'motorway' || cls === 'trunk') return 'trunk';
  if (cls === 'primary') return 'primary';
  if (cls === 'secondary') return 'secondary';
  if (cls === 'tertiary') return 'tertiary';
  if (cls === 'minor' || cls === 'residential') return 'residential';
  if (cls === 'service') return 'service';
  if (cls === 'track') return 'unclassified';
  if (cls === 'path' && subclass === 'pedestrian') return 'pedestrian';
  return null;
}

function isLineNearBox(pts: [number, number][], halfW: number, halfH: number, pad = 25): boolean {
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    if (Math.abs(x) <= halfW + pad && Math.abs(z) <= halfH + pad) return true;
  }
  return false;
}

function isRingNearBox(pts: [number, number][], halfW: number, halfH: number, pad = 18): boolean {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return maxX >= -halfW - pad && minX <= halfW + pad && maxZ >= -halfH - pad && minZ <= halfH + pad;
}

function normalizeAmenityFromPoi(cls: string, subclass: string, name = ''): string | undefined {
  const c = (cls || '').toLowerCase();
  const s = (subclass || '').toLowerCase();
  const n = name.toLowerCase();
  if (
    c === 'fuel' ||
    s === 'fuel' ||
    n.includes('petrol') ||
    n.includes('indian oil') ||
    n.includes('bharat petroleum') ||
    n.includes('hpcl') ||
    n.includes('nayara')
  ) {
    return 'fuel';
  }
  if (c === 'hospital' || s === 'hospital' || s === 'clinic' || s === 'pharmacy') return 'hospital';
  if (c === 'school' || c === 'college' || s === 'school' || s === 'college' || s === 'university') return 'school';
  if (c === 'place_of_worship' || s === 'place_of_worship' || s === 'temple' || s === 'church' || s === 'mosque') {
    return 'place_of_worship';
  }
  if (c === 'office' || s === 'office' || c === 'government' || s === 'government' || s === 'townhall' || n.includes('secretariat') || n.includes('office')) {
    return 'office';
  }
  if (c === 'lodging' || s === 'hotel' || s === 'guest_house' || s === 'resort') return 'hotel';
  if (c === 'restaurant' || s === 'restaurant' || s === 'fast_food') return 'restaurant';
  if (c === 'cafe' || s === 'cafe' || s === 'bakery') return 'cafe';
  if (c === 'bank' || s === 'bank' || s === 'atm') return 'bank';
  if (c === 'shop' || s === 'supermarket' || s === 'convenience' || s === 'clothes') return 'shop';
  return undefined;
}

export interface RawMvtTileInput {
  x: number;
  y: number;
  z: number;
  bytes: Uint8Array;
}

/**
 * Pure MVT decoder that converts one or more OpenFreeMap zoom-14 vector tiles
 * into local-meter RealTownTileData cropped cleanly around req.lat / req.lon.
 * Zero DOM dependencies — runs directly in browser AND node:test.
 */
export function parseOpenFreeMapTiles(
  inputs: RawMvtTileInput[],
  req: LiveTileRequest,
  demGrid?: RealDemGrid
): RealTownTileData {
  const halfW = req.halfW ?? 440;
  const halfH = req.halfH ?? 440;
  const originLat = req.lat;
  const originLon = req.lon;

  const roads: RealRoadFeature[] = [];
  const buildings: RealBuildingFeature[] = [];
  const water: RealWaterFeature[] = [];
  const pois: RealPoiFeature[] = [];
  const landcover: RealLandcoverFeature[] = [];
  const railways: [number, number][][] = [];

  const streetNames: { x: number; z: number; name: string }[] = [];
  const seenBldgKeys = new Set<string>();
  const seenPoiKeys = new Set<string>();
  let nextBldgId = 1;

  for (const input of inputs) {
    if (!input.bytes || input.bytes.byteLength === 0) continue;
    const vt = new VectorTile(new PbfReader(input.bytes));

    const toLocal = (px: number, py: number, extent: number): [number, number] => {
      const [lat, lon] = tileXYToLatLon(input.x + px / extent, input.y + py / extent, input.z);
      return latLonToLocalMeters(lat, lon, originLat, originLon);
    };

    // 1. Named Streets (transportation_name)
    const transNameLayer = vt.layers.transportation_name;
    if (transNameLayer) {
      for (let i = 0; i < transNameLayer.length; i++) {
        const f = transNameLayer.feature(i);
        const name = String(f.properties.name_en || f.properties.name || '').trim();
        if (!name) continue;
        const lines = f.loadGeometry();
        for (const line of lines) {
          if (line.length === 0) continue;
          const mid = line[Math.floor(line.length / 2)];
          const [lx, lz] = toLocal(mid.x, mid.y, transNameLayer.extent);
          if (Math.abs(lx) <= halfW + 40 && Math.abs(lz) <= halfH + 40) {
            streetNames.push({ x: lx, z: lz, name });
          }
        }
      }
    }

    // 2. Real POIs (shops, hotels, hospitals, fuel stations, temples, churches, mosques)
    const poiLayer = vt.layers.poi;
    if (poiLayer) {
      for (let i = 0; i < poiLayer.length; i++) {
        const f = poiLayer.feature(i);
        const props = f.properties;
        const cls = String(props.class || '');
        const sub = String(props.subclass || '');
        const name = String(props['name:en'] || props.name_en || props.name || '').trim();
        const cat = normalizeAmenityFromPoi(cls, sub, name);
        if (!cat && !name) continue;
        const geom = f.loadGeometry();
        for (const ring of geom) {
          if (!ring[0]) continue;
          const [px, pz] = toLocal(ring[0].x, ring[0].y, poiLayer.extent);
          if (Math.abs(px) > halfW + 10 || Math.abs(pz) > halfH + 10) continue;
          const key = `${Math.round(px)}:${Math.round(pz)}:${name}`;
          if (seenPoiKeys.has(key)) continue;
          seenPoiKeys.add(key);
          pois.push({
            c: cat || cls || 'place',
            n: name || undefined,
            p: [[px, pz]],
          });
        }
      }
    }

    // 3. Real Roads & Railways (transportation)
    const transLayer = vt.layers.transportation;
    if (transLayer) {
      for (let i = 0; i < transLayer.length; i++) {
        const f = transLayer.feature(i);
        if (f.type !== 2) continue; // LineString only
        const props = f.properties;
        const cls = String(props.class || '');
        const sub = String(props.subclass || '');
        const lines = f.loadGeometry();

        if (cls === 'rail' && req.hasRailway !== false) {
          for (const line of lines) {
            if (line.length < 2) continue;
            const pts = line.map((pt) => toLocal(pt.x, pt.y, transLayer.extent));
            if (isLineNearBox(pts, halfW, halfH, 30)) railways.push(pts);
          }
          continue;
        }

        const mappedClass = classifyOpenMapTilesRoadClass(cls, sub);
        if (!mappedClass) continue;
        for (const line of lines) {
          if (line.length < 2) continue;
          const pts = line.map((pt) => toLocal(pt.x, pt.y, transLayer.extent));
          if (!isLineNearBox(pts, halfW, halfH, 32)) continue;
          roads.push({
            k: mappedClass,
            s: typeof props.surface === 'string' ? props.surface : undefined,
            p: pts,
          });
        }
      }
    }

    // 4. Real Water & Waterways
    const waterLayer = vt.layers.water;
    if (waterLayer) {
      for (let i = 0; i < waterLayer.length; i++) {
        const f = waterLayer.feature(i);
        if (f.type !== 3) continue;
        const rings = f.loadGeometry();
        for (const ring of rings) {
          if (ring.length < 4) continue;
          const pts = ring.map((pt) => toLocal(pt.x, pt.y, waterLayer.extent));
          if (pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
            pts.pop();
          }
          if (pts.length >= 3 && isRingNearBox(pts, halfW, halfH, 40) && polygonAreaM2(pts) >= 40) {
            water.push({ t: 'water', n: String(f.properties.class || ''), p: pts });
          }
        }
      }
    }
    const waterwayLayer = vt.layers.waterway;
    if (waterwayLayer) {
      for (let i = 0; i < waterwayLayer.length; i++) {
        const f = waterwayLayer.feature(i);
        if (f.type !== 2) continue;
        const cls = String(f.properties.class || 'river');
        const lines = f.loadGeometry();
        for (const line of lines) {
          if (line.length < 2) continue;
          const pts = line.map((pt) => toLocal(pt.x, pt.y, waterwayLayer.extent));
          if (isLineNearBox(pts, halfW, halfH, 40)) {
            water.push({ t: cls === 'river' ? 'river' : 'canal', p: pts });
          }
        }
      }
    }

    // 5. Real Landcover / Parks / Forests / Farmland / Sand
    for (const lcName of ['landcover', 'park', 'landuse'] as const) {
      const lcLayer = vt.layers[lcName];
      if (!lcLayer) continue;
      for (let i = 0; i < lcLayer.length; i++) {
        const f = lcLayer.feature(i);
        if (f.type !== 3) continue;
        const rawCls = String(f.properties.class || lcName).toLowerCase();
        let mapped: string | null = null;
        if (lcName === 'park' || rawCls === 'park' || rawCls === 'pitch') mapped = 'park';
        else if (rawCls === 'wood' || rawCls === 'forest') mapped = 'forest';
        else if (rawCls === 'farmland' || rawCls === 'farm' || rawCls === 'orchard') mapped = 'farmland';
        else if (rawCls === 'grass' || rawCls === 'meadow') mapped = 'grass';
        else if (rawCls === 'sand' || rawCls === 'beach') mapped = 'sand';
        else if (rawCls === 'wetland') mapped = 'wetland';
        if (!mapped) continue;
        const rings = f.loadGeometry();
        for (const ring of rings) {
          if (ring.length < 4) continue;
          const pts = ring.map((pt) => toLocal(pt.x, pt.y, lcLayer.extent));
          if (pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
            pts.pop();
          }
          if (pts.length >= 3 && isRingNearBox(pts, halfW, halfH, 30) && polygonAreaM2(pts) >= 120) {
            landcover.push({ c: mapped, p: pts });
          }
        }
      }
    }

    // 6. Real Individual Building Footprints + heights
    const bldgLayer = vt.layers.building;
    if (bldgLayer) {
      for (let i = 0; i < bldgLayer.length; i++) {
        const f = bldgLayer.feature(i);
        if (f.type !== 3) continue;
        const props = f.properties;
        const rawHeight = Number(props.render_height || 0);
        const rawMinHeight = Number(props.render_min_height || 0);
        const roofShape = typeof props.roof_shape === 'string' ? props.roof_shape.toLowerCase() : undefined;
        const roofMat = typeof props.roof_material === 'string' ? props.roof_material.toLowerCase() : undefined;
        const hasExplicitHeight = Number.isFinite(rawHeight) && rawHeight >= 3.2;
        const rings = f.loadGeometry();
        for (const ring of rings) {
          if (ring.length < 4) continue;
          const pts = ring.map((pt) => toLocal(pt.x, pt.y, bldgLayer.extent));
          if (pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
            pts.pop();
          }
          if (pts.length < 3) continue;
          if (!isRingNearBox(pts, halfW, halfH, 10)) continue;
          const area = polygonAreaM2(pts);
          if (area < 14 || area > 18000) continue;

          // Deduplicate overlapping tile border footprints by centroid rounded to 2m
          const aabb = computeRingAabb(pts, 'modern_house');
          const dedupeKey = `${Math.round(aabb.cx * 0.5)}:${Math.round(aabb.cz * 0.5)}`;
          if (seenBldgKeys.has(dedupeKey)) continue;
          seenBldgKeys.add(dedupeKey);

          const isLowRiseSmall = area < 210 && rawHeight < 5;
          const floors = hasExplicitHeight
            ? Math.min(12, Math.max(1, Math.round(rawHeight / 3.2)))
            : area > 240
              ? 2
              : 1;
          const h = hasExplicitHeight
            ? Math.min(34, Math.round(rawHeight * 10) / 10)
            : Math.round(floors * 3.1 * 10) / 10;

          buildings.push({
            id: nextBldgId++,
            t: isLowRiseSmall ? 'house' : undefined,
            f: floors,
            h,
            minHeightM: rawMinHeight > 0.2 ? Math.min(28, Math.round(rawMinHeight * 10) / 10) : undefined,
            r: roofShape,
            roofMaterial: roofMat,
            dataSource: 'openfreemap',
            featureKind: rawMinHeight > 0.2 ? 'building_part' : 'building',
            floorCountBasis: null, // OpenFreeMap z14 omits explicit OSM building:levels
            heightBasis: hasExplicitHeight ? 'OpenFreeMap render_height' : null,
            p: pts,
          });
        }
      }
    }
  }

  // Cap dense town cores smoothly (prioritizing closer to center) for budget phones & 4GB laptops
  let finalBuildings = buildings;
  const MAX_BUILDINGS = halfW >= 650 ? 1150 : 880;
  if (buildings.length > MAX_BUILDINGS) {
    finalBuildings = buildings
      .map((b) => {
        const aabb = computeRingAabb(b.p, 'modern_house');
        return { b, d2: aabb.cx * aabb.cx + aabb.cz * aabb.cz };
      })
      .sort((a, b) => a.d2 - b.d2)
      .slice(0, MAX_BUILDINGS)
      .map((e) => e.b);
  }

  // Attach nearest real road name labels (lightweight proximity match)
  for (const road of roads) {
    if (road.n || road.p.length < 2) continue;
    const mid = road.p[Math.floor(road.p.length / 2)];
    let bestD = 32;
    let bestName: string | undefined;
    for (const sn of streetNames) {
      const d = Math.hypot(sn.x - mid[0], sn.z - mid[1]);
      if (d < bestD) {
        bestD = d;
        bestName = sn.name;
      }
    }
    if (bestName) road.n = bestName;
  }

  // Attach real OpenFreeMap POI amenities & names directly onto matching building footprints!
  for (const b of finalBuildings) {
    const aabb = computeRingAabb(b.p, 'modern_house');
    let bestDist = 14;
    let bestPoi: RealPoiFeature | null = null;
    for (const poi of pois) {
      const [px, pz] = poi.p[0];
      if (px < aabb.minX - 14 || px > aabb.maxX + 14 || pz < aabb.minZ - 14 || pz > aabb.maxZ + 14) continue;
      if (isPointInPolygon(px, pz, b.p)) {
        bestPoi = poi;
        break;
      }
      const d = Math.hypot(px - aabb.cx, pz - aabb.cz);
      if (d < bestDist) {
        bestDist = d;
        bestPoi = poi;
      }
    }
    if (bestPoi) {
      if (bestPoi.c && !b.a) b.a = bestPoi.c;
      if (bestPoi.n && !b.n) b.n = bestPoi.n;
    }
  }

  return {
    id: req.id,
    label: req.label,
    labelMl: req.labelMl,
    district: req.district,
    biome: req.biome,
    origin: { lat: Number(originLat.toFixed(6)), lon: Number(originLon.toFixed(6)) },
    boundsM: { halfW, halfH },
    counts: {
      roads: roads.length,
      buildings: finalBuildings.length,
      water: water.length,
      pois: pois.length,
    },
    attribution:
      demGrid?.sourceName === 'Copernicus DEM GLO-30'
        ? '© OpenFreeMap · © OpenStreetMap contributors · © ESA Copernicus DEM GLO-30'
        : '© OpenFreeMap · © OpenStreetMap contributors · AWS/Copernicus Terrarium DEM',
    source: 'openfreemap_dem',
    roads,
    buildings: finalBuildings,
    water,
    pois,
    landcover,
    railways,
    demGrid,
  };
}

let cachedTileUrlTemplate: string | null = null;
const pbfTileCache = new Map<string, Uint8Array>();
const demImageCache = new Map<string, ImageData | null>();

async function resolveOpenFreeMapTemplate(): Promise<string> {
  if (cachedTileUrlTemplate) return cachedTileUrlTemplate;
  const res = await fetch(OPENFREEMAP_TILEJSON);
  if (!res.ok) throw new Error(`OpenFreeMap TileJSON failed (${res.status})`);
  const json = (await res.json()) as { tiles?: string[] };
  const tpl = json.tiles?.[0];
  if (!tpl) throw new Error('OpenFreeMap TileJSON returned no tile URL template');
  cachedTileUrlTemplate = tpl;
  return tpl;
}

async function fetchPbfTile(template: string, x: number, y: number, z: number): Promise<RawMvtTileInput> {
  const key = `${z}/${x}/${y}`;
  const cached = pbfTileCache.get(key);
  if (cached) return { x, y, z, bytes: cached };
  const url = template.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
  const res = await fetch(url);
  if (!res.ok) return { x, y, z, bytes: new Uint8Array(0) };
  const bytes = new Uint8Array(await res.arrayBuffer());
  pbfTileCache.set(key, bytes);
  return { x, y, z, bytes };
}

function loadTerrariumTilePixels(x: number, y: number, z: number): Promise<ImageData | null> {
  const key = `${z}/${x}/${y}`;
  if (demImageCache.has(key)) return Promise.resolve(demImageCache.get(key) ?? null);
  const url = TERRARIUM_DEM_URL.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      demImageCache.set(key, null);
      resolve(null);
    }, 6000);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, img.width, img.height);
        demImageCache.set(key, data);
        resolve(data);
      } catch {
        demImageCache.set(key, null);
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      demImageCache.set(key, null);
      resolve(null);
    };
    img.src = url;
  });
}

async function fetchDemGridForOrigin(
  originLat: number,
  originLon: number,
  halfW: number,
  halfH: number,
  biome: string
): Promise<RealDemGrid | undefined> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return undefined;
  const z = 12; // ~38m/pixel at Kerala latitude — matches Copernicus GLO-30 smoothness!
  const gridHalfW = halfW * 1.45;
  const gridHalfH = halfH * 1.45;
  const size = 25;

  const isCoastalFlat = biome === 'coastal' || biome === 'backwater';
  const isHighland = biome === 'highland_ghat' || biome === 'forest_waterfall';
  const elevScale = isCoastalFlat ? 0.18 : isHighland ? 0.72 : 0.55;
  const clampMin = isCoastalFlat ? -3.5 : -42;
  const clampMax = isCoastalFlat ? 6.5 : 48;

  const rad = Math.PI / 180;
  const dLat = (gridHalfH / EARTH_RADIUS_M) / rad;
  const dLon = (gridHalfW / (EARTH_RADIUS_M * Math.cos(originLat * rad))) / rad;

  const nwTile = latLonToTileXY(originLat + dLat, originLon - dLon, z);
  const seTile = latLonToTileXY(originLat - dLat, originLon + dLon, z);

  const tilesMap = new Map<string, ImageData>();
  const jobs: Promise<void>[] = [];
  for (let ty = nwTile.y; ty <= seTile.y; ty++) {
    for (let tx = nwTile.x; tx <= seTile.x; tx++) {
      jobs.push(
        loadTerrariumTilePixels(tx, ty, z).then((px) => {
          if (px) tilesMap.set(`${tx}:${ty}`, px);
        })
      );
    }
  }
  await Promise.all(jobs);
  if (tilesMap.size === 0) return undefined;

  const n = Math.pow(2, z);
  const sampleAbs = (lat: number, lon: number): number | null => {
    const ftx = ((lon + 180) / 360) * n;
    const latRad = lat * rad;
    const fty = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    const tx = Math.floor(ftx);
    const ty = Math.floor(fty);
    const imgData = tilesMap.get(`${tx}:${ty}`);
    if (!imgData) return null;
    const px = Math.min(imgData.width - 1, Math.max(0, Math.floor((ftx - tx) * imgData.width)));
    const py = Math.min(imgData.height - 1, Math.max(0, Math.floor((fty - ty) * imgData.height)));
    const idx = (py * imgData.width + px) * 4;
    return decodeTerrariumHeight(imgData.data[idx], imgData.data[idx + 1], imgData.data[idx + 2]);
  };

  const baseRaw = sampleAbs(originLat, originLon) ?? 0;
  let current: number[] = new Array(size * size);
  for (let iz = 0; iz < size; iz++) {
    const vz = -gridHalfH + (iz / (size - 1)) * (gridHalfH * 2);
    const lat = originLat - (vz / EARTH_RADIUS_M) / rad;
    for (let ix = 0; ix < size; ix++) {
      const vx = -gridHalfW + (ix / (size - 1)) * (gridHalfW * 2);
      const lon = originLon + (vx / (EARTH_RADIUS_M * Math.cos(originLat * rad))) / rad;
      const absH = sampleAbs(lat, lon);
      const rel = absH === null ? 0 : (absH - baseRaw) * elevScale;
      current[iz * size + ix] = Math.max(clampMin, Math.min(clampMax, Math.round(rel * 100) / 100));
    }
  }

  // Smooth DSM canopy/building spikes (2 gentle passes on flat coasts, 1 pass inland)
  const passes = isCoastalFlat ? 2 : 1;
  for (let p = 0; p < passes; p++) {
    const next: number[] = new Array(size * size);
    for (let iz = 0; iz < size; iz++) {
      for (let ix = 0; ix < size; ix++) {
        let sum = 0;
        let wt = 0;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const sx = ix + dx;
            const sz = iz + dz;
            if (sx < 0 || sx >= size || sz < 0 || sz >= size) continue;
            const w = dx === 0 && dz === 0 ? 4 : dx === 0 || dz === 0 ? 2 : 1;
            sum += current[sz * size + sx] * w;
            wt += w;
          }
        }
        next[iz * size + ix] = Math.round((sum / wt) * 100) / 100;
      }
    }
    current = next;
  }

  let minR = Infinity;
  let maxR = -Infinity;
  for (let i = 0; i < current.length; i++) {
    if (current[i] < minR) minR = current[i];
    if (current[i] > maxR) maxR = current[i];
  }

  return {
    size,
    halfW: gridHalfW,
    halfH: gridHalfH,
    baseElevationM: Math.round(baseRaw),
    maxReliefM: Math.round((maxR - minR) * 10) / 10,
    heights: current,
  };
}

/**
 * Fetches REAL Kerala roads, building footprints, waterways, landcover, POIs
 * and real terrain elevation for ANY latitude/longitude in Kerala.
 */
export async function fetchLiveKeralaTile(req: LiveTileRequest): Promise<RealTownTileData> {
  const halfW = req.halfW ?? 440;
  const halfH = req.halfH ?? 440;
  const z = 14;
  const rad = Math.PI / 180;
  const dLat = (halfH / EARTH_RADIUS_M) / rad;
  const dLon = (halfW / (EARTH_RADIUS_M * Math.cos(req.lat * rad))) / rad;

  const nw = latLonToTileXY(req.lat + dLat, req.lon - dLon, z);
  const se = latLonToTileXY(req.lat - dLat, req.lon + dLon, z);

  const template = await resolveOpenFreeMapTemplate();
  const tileJobs: Promise<RawMvtTileInput>[] = [];
  for (let ty = nw.y; ty <= se.y; ty++) {
    for (let tx = nw.x; tx <= se.x; tx++) {
      tileJobs.push(fetchPbfTile(template, tx, ty, z));
    }
  }

  const [mvtTiles, copernicusBundle] = await Promise.all([
    Promise.all(tileJobs),
    loadTrivandrumCopernicusDem().catch(() => null),
  ]);

  let demGrid: RealDemGrid | undefined;
  if (copernicusBundle && isInsideCopernicusBundle(copernicusBundle, req.lat, req.lon)) {
    demGrid = buildCopernicusDemGrid(copernicusBundle, req.lat, req.lon, halfW, halfH, 33, {
      biome: req.biome,
    });
  } else {
    demGrid = await fetchDemGridForOrigin(req.lat, req.lon, halfW, halfH, req.biome).catch(() => undefined);
  }

  return parseOpenFreeMapTiles(mvtTiles, { ...req, halfW, halfH }, demGrid);
}
