#!/usr/bin/env node
/**
 * NATTUVERSE — Offline Pre-built Real Kerala Town Tile Generator
 * Fetches compact real street, building-footprint, water, and POI tiles
 * sequentially from OpenStreetMap Overpass API (polite single requests) and
 * writes lightweight, local-meter 128m-chunk-ready JSON files into public/tiles/.
 *
 * Usage:
 *   node tools/build_real_tiles.mjs [townId]
 *   node tools/build_real_tiles.mjs --bbox south,west,north,east --id my_town --label "My Town"
 *
 * Attribution: Data © OpenStreetMap contributors (ODbL).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'NattuverseKeralaOfflineTileBuilder/1.0 (+https://nattuverse.local)';
const EARTH_RADIUS_M = 6378137;

export const REAL_TILE_PRESETS = [
  {
    id: 'kl-ekm-fortkochi',
    label: 'Fort Kochi',
    labelMl: 'ഫോർട്ട് കൊച്ചി',
    district: 'Ernakulam',
    biome: 'coastal',
    south: 9.9630,
    west: 76.2385,
    north: 9.9690,
    east: 76.2455,
  },
  {
    id: 'kl-alp-alappuzha',
    label: 'Alappuzha Town',
    labelMl: 'ആലപ്പുഴ',
    district: 'Alappuzha',
    biome: 'backwater',
    south: 9.4955,
    west: 76.3340,
    north: 9.5015,
    east: 76.3410,
  },
  {
    id: 'kl-idk-munnar',
    label: 'Munnar Town',
    labelMl: 'മൂന്നാർ',
    district: 'Idukki',
    biome: 'highland_ghat',
    south: 10.0860,
    west: 77.0560,
    north: 10.0920,
    east: 77.0630,
  },
  {
    id: 'kl-tsr-round',
    label: 'Thrissur Round',
    labelMl: 'തൃശ്ശൂർ റൗണ്ട്',
    district: 'Thrissur',
    biome: 'midland_urban',
    south: 10.5245,
    west: 76.2110,
    north: 10.5305,
    east: 76.2180,
  },
  {
    id: 'kl-pkd-fort',
    label: 'Palakkad Fort',
    labelMl: 'പാലക്കാട് കോട്ട',
    district: 'Palakkad',
    biome: 'palakkad_plain',
    south: 10.7610,
    west: 76.6525,
    north: 10.7670,
    east: 76.6595,
  },
  {
    id: 'kl-kzd-smstreet',
    label: 'Kozhikode SM Street',
    labelMl: 'കോഴിക്കോട് മിഠായിത്തെരുവ്',
    district: 'Kozhikode',
    biome: 'malabar_heritage',
    south: 11.2485,
    west: 75.7790,
    north: 11.2545,
    east: 75.7860,
  },
];

function round1(n) {
  return Math.round(n * 10) / 10;
}

function latLonToLocalMeters(lat, lon, originLat, originLon) {
  const rad = Math.PI / 180;
  const x = (lon - originLon) * rad * EARTH_RADIUS_M * Math.cos(originLat * rad);
  const z = -(lat - originLat) * rad * EARTH_RADIUS_M;
  return [round1(x), round1(z)];
}

function buildQuery(south, west, north, east) {
  return `[out:json][timeout:35];
(
  way["highway"~"^(trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|pedestrian)$"](${south},${west},${north},${east});
  way["building"](${south},${west},${north},${east});
  way["natural"="water"](${south},${west},${north},${east});
  way["waterway"~"^(river|canal|stream)$"](${south},${west},${north},${east});
  node["amenity"~"^(fuel|restaurant|cafe|bank|hospital|clinic|school|pharmacy|bus_station|place_of_worship|marketplace)$"](${south},${west},${north},${east});
  node["shop"~"^(bakery|supermarket|convenience|textiles|clothes|electronics|chemist|hardware)$"](${south},${west},${north},${east});
  node["tourism"~"^(hotel|guest_house|attraction|museum|viewpoint)$"](${south},${west},${north},${east});
);
out body;
>;
out skel qt;`;
}

function normalizeCompactTile(osmJson, meta) {
  const originLat = (meta.south + meta.north) * 0.5;
  const originLon = (meta.west + meta.east) * 0.5;
  const nodeMap = new Map();

  for (const el of osmJson.elements || []) {
    if (el.type === 'node') {
      nodeMap.set(el.id, latLonToLocalMeters(el.lat, el.lon, originLat, originLon));
    }
  }

  const roads = [];
  const buildings = [];
  const water = [];
  const pois = [];

  for (const el of osmJson.elements || []) {
    const tags = el.tags || {};
    if (el.type === 'node') {
      const cat = tags.amenity || tags.shop || tags.tourism;
      if (!cat) continue;
      const pt = nodeMap.get(el.id);
      if (!pt) continue;
      pois.push({
        c: cat,
        n: tags.name || undefined,
        p: pt,
      });
    } else if (el.type === 'way' && Array.isArray(el.nodes)) {
      const pts = el.nodes.map((id) => nodeMap.get(id)).filter(Boolean);
      if (pts.length < 2) continue;
      if (tags.highway) {
        roads.push({
          k: tags.highway,
          n: tags.name || undefined,
          s: tags.surface || undefined,
          p: pts,
        });
      } else if (tags.building) {
        if (pts.length < 4) continue;
        // Close ring if needed & trim duplicate last vertex for compact storage
        const ring = pts.slice();
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (first[0] === last[0] && first[1] === last[1]) {
          ring.pop();
        }
        if (ring.length < 3) continue;
        const levelsRaw = Number(tags['building:levels'] || 0);
        const heightRaw = Number(tags.height || 0);
        const floors =
          levelsRaw > 0
            ? Math.min(14, Math.round(levelsRaw))
            : heightRaw > 0
              ? Math.min(14, Math.max(1, Math.round(heightRaw / 3.2)))
              : 1;
        buildings.push({
          id: el.id,
          t: tags.building !== 'yes' ? tags.building : undefined,
          a: tags.amenity || tags.shop || tags.tourism || undefined,
          n: tags.name || undefined,
          f: floors,
          h: heightRaw > 0 ? round1(heightRaw) : round1(floors * 3.1),
          r: tags['roof:shape'] || undefined,
          p: ring,
        });
      } else if (tags.natural === 'water' || tags.waterway) {
        water.push({
          t: tags.natural === 'water' ? 'water' : tags.waterway,
          n: tags.name || undefined,
          p: pts,
        });
      }
    }
  }

  return {
    id: meta.id,
    label: meta.label,
    labelMl: meta.labelMl || meta.label,
    district: meta.district || '',
    biome: meta.biome || 'midland_urban',
    origin: { lat: Number(originLat.toFixed(6)), lon: Number(originLon.toFixed(6)) },
    boundsM: {
      halfW: round1(Math.abs(latLonToLocalMeters(originLat, meta.east, originLat, originLon)[0])),
      halfH: round1(Math.abs(latLonToLocalMeters(meta.north, originLon, originLat, originLon)[1])),
    },
    counts: {
      roads: roads.length,
      buildings: buildings.length,
      water: water.length,
      pois: pois.length,
    },
    attribution: '© OpenStreetMap contributors (ODbL)',
    roads,
    buildings,
    water,
    pois,
  };
}

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
];

async function fetchTile(meta) {
  const query = buildQuery(meta.south, meta.west, meta.north, meta.east);
  let lastErr;
  for (let attempt = 0; attempt < OVERPASS_MIRRORS.length; attempt++) {
    const url = OVERPASS_MIRRORS[attempt];
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': USER_AGENT,
        },
        body: new URLSearchParams({ data: query }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        lastErr = new Error(`Overpass failed (${res.status}) at ${url} for ${meta.id}`);
        await sleep(2500);
        continue;
      }
      const json = await res.json();
      return normalizeCompactTile(json, meta);
    } catch (err) {
      lastErr = err;
      await sleep(2500);
    }
  }
  throw lastErr || new Error(`All Overpass mirrors failed for ${meta.id}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rebuildIndex(outDir) {
  const files = await fs.readdir(outDir);
  const list = [];
  for (const preset of REAL_TILE_PRESETS) {
    const f = `${preset.id}.json`;
    if (!files.includes(f)) continue;
    try {
      const tile = JSON.parse(await fs.readFile(path.join(outDir, f), 'utf8'));
      list.push({
        id: tile.id,
        label: tile.label,
        labelMl: tile.labelMl,
        district: tile.district,
        biome: tile.biome,
        origin: tile.origin,
        boundsM: tile.boundsM,
        counts: tile.counts,
      });
    } catch {
      // skip corrupt partial file
    }
  }
  await fs.writeFile(path.join(outDir, 'index.json'), JSON.stringify(list, null, 2), 'utf8');
  return list;
}

async function main() {
  const args = process.argv.slice(2);
  const outDir = path.join('public', 'tiles');
  await fs.mkdir(outDir, { recursive: true });

  // Custom bbox mode for users adding their own Kerala town offline
  const bboxIdx = args.indexOf('--bbox');
  if (bboxIdx >= 0 && args[bboxIdx + 1]) {
    const [south, west, north, east] = args[bboxIdx + 1].split(',').map(Number);
    const idIdx = args.indexOf('--id');
    const lblIdx = args.indexOf('--label');
    const id = idIdx >= 0 ? args[idIdx + 1] : 'custom_kerala_town';
    const label = lblIdx >= 0 ? args[lblIdx + 1] : id;
    const tile = await fetchTile({ id, label, south, west, north, east });
    const file = path.join(outDir, `${id}.json`);
    await fs.writeFile(file, JSON.stringify(tile), 'utf8');
    console.log(`Saved ${file}`, tile.counts);
    return;
  }

  const force = args.includes('--force');
  const filterId = args.find((a) => !a.startsWith('--'));
  const targets = filterId
    ? REAL_TILE_PRESETS.filter((p) => p.id === filterId)
    : REAL_TILE_PRESETS;

  if (targets.length === 0) {
    console.error(`Unknown tile id "${filterId}". Available: ${REAL_TILE_PRESETS.map((p) => p.id).join(', ')}`);
    process.exit(1);
  }

  for (let i = 0; i < targets.length; i++) {
    const preset = targets[i];
    const outPath = path.join(outDir, `${preset.id}.json`);
    if (!force) {
      try {
        await fs.access(outPath);
        const existing = JSON.parse(await fs.readFile(outPath, 'utf8'));
        console.log(`[${i + 1}/${targets.length}] Cached ${preset.label} (buildings=${existing.counts?.buildings ?? 0})`);
        continue;
      } catch {
        // not cached yet
      }
    }
    console.log(`[${i + 1}/${targets.length}] Fetching ${preset.label} (${preset.id})...`);
    try {
      const tile = await fetchTile(preset);
      const raw = JSON.stringify(tile);
      await fs.writeFile(outPath, raw, 'utf8');
      console.log(
        `  -> ${Math.round(raw.length / 1024)} KB | roads=${tile.counts.roads} buildings=${tile.counts.buildings} water=${tile.counts.water} pois=${tile.counts.pois}`
      );
    } catch (err) {
      console.warn(`  ! Skipped ${preset.id}: ${err.message}`);
    }
    if (i < targets.length - 1) await sleep(2200);
  }

  const indexList = await rebuildIndex(outDir);
  console.log(`Wrote public/tiles/index.json (${indexList.length} real Kerala town tiles).`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
