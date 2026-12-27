#!/usr/bin/env node
/**
 * NATTUVERSE — Overture + OSM Building Audit -> 3D Tile Bridge
 * Converts GeoJSON layers exported from nattuverse_building_audit.py / QGIS
 * (overture_buildings.geojson, overture_building_parts.geojson, osm_buildings.geojson)
 * into a NATTUVERSE RealTownTileData JSON file with explicit floor/height provenance
 * preserved and real Copernicus DEM GLO-30 elevation attached (for Trivandrum).
 *
 * Zero paid APIs, zero guessed floor counts: NULL stays explicit basis = null!
 *
 * Usage:
 *   node tools/convert_building_audit.mjs \
 *     --input ./overture_buildings.geojson \
 *     --parts ./overture_building_parts.geojson \
 *     --id kl-tvm-audit --label "Trivandrum Audit" \
 *     --lat 8.4875 --lon 76.9495 --half 720
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const EARTH_RADIUS_M = 6378137;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      args[key] = val;
    }
  }
  return args;
}

function latLonToLocal(lat, lon, originLat, originLon) {
  const rad = Math.PI / 180;
  const x = (lon - originLon) * rad * EARTH_RADIUS_M * Math.cos(originLat * rad);
  const z = -(lat - originLat) * rad * EARTH_RADIUS_M;
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}

function parseExplicitFloor(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || n > 150 || Math.abs(n - Math.round(n)) > 1e-6) return null;
  return Math.round(n);
}

function parseExplicitHeight(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? Math.round(raw * 10) / 10 : null;
  const s = String(raw).toLowerCase().trim().replace(/,/g, '.');
  const m = s.match(/[-+]?\d+(?:\.\d+)?/);
  if (!m) return null;
  let num = Number(m[0]);
  if (!Number.isFinite(num) || num <= 0) return null;
  if (/\b(ft|feet|foot)\b|['′]/.test(s)) num *= 0.3048;
  return Math.round(num * 10) / 10;
}

function extractRings(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
    return [geom.coordinates[0]];
  }
  if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
    return geom.coordinates.map((poly) => poly?.[0]).filter((r) => Array.isArray(r) && r.length >= 4);
  }
  return [];
}

function convertGeoJsonFeatures(geojson, featureKind, originLat, originLon, halfM, startId) {
  const out = [];
  let nextId = startId;
  let explicitFloors = 0;
  let explicitHeights = 0;

  for (const f of geojson.features || []) {
    const props = f.properties || {};
    const srcRaw = String(props.source || '').toLowerCase();
    const dataSource = srcRaw.includes('overture') ? 'overture' : 'osm';

    const floorsVal = parseExplicitFloor(props.floor_count ?? props.num_floors ?? props['building:levels']);
    const heightVal = parseExplicitHeight(props.height_m ?? props.height);
    const minHeightVal = parseExplicitHeight(props.min_height_m ?? props.min_height);
    const floorBasis = floorsVal !== null ? props.floor_count_basis || (dataSource === 'overture' ? 'Overture num_floors' : 'OSM building:levels') : null;
    const heightBasis = heightVal !== null ? props.height_basis || (dataSource === 'overture' ? 'Overture height' : 'OSM height') : null;

    for (const rawRing of extractRings(f.geometry)) {
      const pts = rawRing.map(([lon, lat]) => latLonToLocal(lat, lon, originLat, originLon));
      if (pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
        pts.pop();
      }
      if (pts.length < 3) continue;
      // Filter to local tile box
      const inside = pts.some(([x, z]) => Math.abs(x) <= halfM && Math.abs(z) <= halfM);
      if (!inside) continue;

      if (floorsVal !== null) explicitFloors++;
      if (heightVal !== null) explicitHeights++;

      // Visual height fallback only — explicit basis stays null if upstream did not supply it!
      const renderFloors = floorsVal ?? (heightVal !== null ? Math.max(1, Math.round(heightVal / 3.2)) : 1);
      const renderHeight = heightVal ?? Math.round(renderFloors * 3.1 * 10) / 10;

      out.push({
        id: nextId++,
        t: props.building_class || props.building || undefined,
        f: renderFloors,
        h: Math.min(48, renderHeight),
        minHeightM: minHeightVal ?? undefined,
        r: props.roof_shape || props['roof:shape'] || undefined,
        roofMaterial: props.roof_material || props['roof:material'] || undefined,
        facadeMaterial: props.facade_material || props['building:material'] || undefined,
        dataSource,
        featureKind,
        floorCountBasis: floorBasis,
        heightBasis,
        p: pts,
      });
    }
  }

  return { buildings: out, nextId, explicitFloors, explicitHeights };
}

async function tryBuildTvmDemGrid(originLat, originLon, halfM) {
  try {
    const raw = await fs.readFile(path.join('public', 'data', 'tvm-copernicus-dem.json'), 'utf8');
    const bundle = JSON.parse(raw);
    const d = bundle.district;
    if (!d || originLat < d.minLat || originLat > d.maxLat || originLon < d.minLon || originLon > d.maxLon) {
      return undefined;
    }
    const grid = bundle.city && originLat >= bundle.city.minLat && originLat <= bundle.city.maxLat && originLon >= bundle.city.minLon && originLon <= bundle.city.maxLon ? bundle.city : d;
    const sample = (lat, lon) => {
      const u = Math.max(0, Math.min(1, (lon - grid.minLon) / (grid.maxLon - grid.minLon)));
      const v = Math.max(0, Math.min(1, (grid.maxLat - lat) / (grid.maxLat - grid.minLat)));
      const x = Math.min(grid.cols - 2, Math.floor(u * (grid.cols - 1)));
      const z = Math.min(grid.rows - 2, Math.floor(v * (grid.rows - 1)));
      const fx = u * (grid.cols - 1) - x;
      const fz = v * (grid.rows - 1) - z;
      const h00 = grid.heights[z * grid.cols + x];
      const h10 = grid.heights[z * grid.cols + x + 1];
      const h01 = grid.heights[(z + 1) * grid.cols + x];
      const h11 = grid.heights[(z + 1) * grid.cols + x + 1];
      return (h00 + (h10 - h00) * fx) + ((h01 + (h11 - h01) * fx) - (h00 + (h10 - h00) * fx)) * fz;
    };
    const size = 25;
    const rad = Math.PI / 180;
    const base = sample(originLat, originLon);
    const heights = [];
    let minR = Infinity;
    let maxR = -Infinity;
    for (let iz = 0; iz < size; iz++) {
      const vz = -halfM * 1.35 + (iz / (size - 1)) * (halfM * 2.7);
      const lat = originLat - (vz / EARTH_RADIUS_M) / rad;
      for (let ix = 0; ix < size; ix++) {
        const vx = -halfM * 1.35 + (ix / (size - 1)) * (halfM * 2.7);
        const lon = originLon + (vx / (EARTH_RADIUS_M * Math.cos(originLat * rad))) / rad;
        const rel = Math.round((sample(lat, lon) - base) * 0.55 * 100) / 100;
        heights.push(rel);
        if (rel < minR) minR = rel;
        if (rel > maxR) maxR = rel;
      }
    }
    return {
      size,
      halfW: halfM * 1.35,
      halfH: halfM * 1.35,
      baseElevationM: Math.round(base),
      maxReliefM: Math.round((maxR - minR) * 10) / 10,
      heights,
      sourceName: 'Copernicus DEM GLO-30',
    };
  } catch {
    return undefined;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.id || !args.lat || !args.lon) {
    console.log(
      'Usage: node tools/convert_building_audit.mjs --input <buildings.geojson> [--parts <parts.geojson>] --id <tile-id> --label <name> --lat <lat> --lon <lon> [--half 720]'
    );
    process.exit(2);
  }
  const originLat = Number(args.lat);
  const originLon = Number(args.lon);
  const halfM = Number(args.half || 720);

  const mainGeo = JSON.parse(await fs.readFile(args.input, 'utf8'));
  const mainRes = convertGeoJsonFeatures(mainGeo, 'building', originLat, originLon, halfM, 1);

  let allBuildings = [...mainRes.buildings];
  let explicitFloors = mainRes.explicitFloors;
  let explicitHeights = mainRes.explicitHeights;

  if (args.parts) {
    const partsGeo = JSON.parse(await fs.readFile(args.parts, 'utf8'));
    const partsRes = convertGeoJsonFeatures(partsGeo, 'building_part', originLat, originLon, halfM, mainRes.nextId);
    allBuildings = allBuildings.concat(partsRes.buildings);
    explicitFloors += partsRes.explicitFloors;
    explicitHeights += partsRes.explicitHeights;
  }

  const demGrid = await tryBuildTvmDemGrid(originLat, originLon, halfM);
  const out = {
    id: args.id,
    label: args.label || args.id,
    labelMl: args.labelMl || args.label || args.id,
    district: args.district || 'Thiruvananthapuram',
    biome: args.biome || 'midland_urban',
    origin: { lat: originLat, lon: originLon },
    boundsM: { halfW: halfM, halfH: halfM },
    counts: { roads: 0, buildings: allBuildings.length, water: 0, pois: 0 },
    attribution:
      '© Overture Maps contributors · © OpenStreetMap contributors (ODbL)' +
      (demGrid ? ' · © ESA Copernicus DEM GLO-30' : ''),
    source: 'offline_osm',
    roads: [],
    buildings: allBuildings,
    water: [],
    pois: [],
    demGrid,
  };

  const outPath = path.join('public', 'tiles', `${args.id}.json`);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(out));
  console.log(
    JSON.stringify(
      {
        wrote: outPath,
        totalFeatures: allBuildings.length,
        explicitFloors,
        explicitHeights,
        hasCopernicusDem: Boolean(demGrid),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
