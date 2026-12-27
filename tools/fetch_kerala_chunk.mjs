#!/usr/bin/env node
/**
 * Offline OpenStreetMap (Overpass API) tile extractor for Kerala towns.
 * Fetches real roads, house/building footprints (with floor counts when mapped),
 * KSEB power poles/towers/transformers/lines, railways, level crossings, water bodies,
 * and local shop/amenity POIs, and projects them into local meter coordinates (origin = tile center).
 *
 * Usage:
 *   node tools/fetch_kerala_chunk.mjs [preset] [output.json]
 *
 * Presets:
 *   fort_kochi   (9.955, 76.230, 9.975, 76.255)
 *   alappuzha    (9.485, 76.322, 9.505, 76.348)
 *   nedumbassery (10.150, 76.378, 10.170, 76.402)
 *   munnar       (10.078, 77.048, 10.098, 77.072)
 *   thrissur     (10.518, 76.205, 10.538, 76.228)
 *   kozhikode    (11.248, 75.768, 11.268, 75.792)
 *
 * Attribution: Data © OpenStreetMap contributors (ODbL).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const EARTH_RADIUS_M = 6378137;

const PRESETS = {
  fort_kochi: { south: 9.955, west: 76.230, north: 9.975, east: 76.255, label: 'Fort Kochi' },
  alappuzha: { south: 9.485, west: 76.322, north: 9.505, east: 76.348, label: 'Alappuzha Backwaters' },
  nedumbassery: { south: 10.150, west: 76.378, north: 10.170, east: 76.402, label: 'Nedumbassery' },
  munnar: { south: 10.078, west: 77.048, north: 10.098, east: 77.072, label: 'Munnar Hills' },
  thrissur: { south: 10.518, west: 76.205, north: 10.538, east: 76.228, label: 'Thrissur Round' },
  kozhikode: { south: 11.248, west: 75.768, north: 11.268, east: 75.792, label: 'Kozhikode Beach' },
};

function latLonToLocalMeters(lat, lon, originLat, originLon) {
  const rad = Math.PI / 180;
  const x = (lon - originLon) * rad * EARTH_RADIUS_M * Math.cos(originLat * rad);
  const z = -(lat - originLat) * rad * EARTH_RADIUS_M;
  return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
}

export function buildOverpassQuery(south, west, north, east) {
  return `
    [out:json][timeout:60];
    (
      way["highway"](${south},${west},${north},${east});
      way["building"](${south},${west},${north},${east});
      node["power"~"^(pole|tower|transformer|substation)$"](${south},${west},${north},${east});
      way["power"~"^(line|minor_line|substation)$"](${south},${west},${north},${east});
      way["railway"~"^(rail|platform)$"](${south},${west},${north},${east});
      node["railway"~"^(station|level_crossing|crossing|buffer_stop)$"](${south},${west},${north},${east});
      way["natural"~"^(water|coastline)$"](${south},${west},${north},${east});
      way["waterway"~"^(river|canal|stream)$"](${south},${west},${north},${east});
      node["amenity"~"^(fuel|restaurant|cafe|bank|hospital|bus_station)$"](${south},${west},${north},${east});
      node["shop"~"^(bakery|supermarket|textiles)$"](${south},${west},${north},${east});
    );
    out body;
    >;
    out skel qt;
  `;
}

export function normalizeOverpassPayload(osmJson, bounds, label = 'Custom Tile') {
  const originLat = (bounds.south + bounds.north) * 0.5;
  const originLon = (bounds.west + bounds.east) * 0.5;
  const nodeMap = new Map();

  for (const el of osmJson.elements || []) {
    if (el.type === 'node') {
      nodeMap.set(el.id, {
        ...latLonToLocalMeters(el.lat, el.lon, originLat, originLon),
        lat: el.lat,
        lon: el.lon,
        tags: el.tags || {},
      });
    }
  }

  const projectNodes = (ids) =>
    (ids || [])
      .map((id) => nodeMap.get(id))
      .filter(Boolean)
      .map(({ x, z }) => ({ x, z }));

  const roads = [];
  const buildings = [];
  const powerLines = [];
  const powerNodes = [];
  const railways = [];
  const railNodes = [];
  const water = [];
  const pois = [];

  for (const el of osmJson.elements || []) {
    const tags = el.tags || {};
    if (el.type === 'node') {
      const n = nodeMap.get(el.id);
      if (!n) continue;
      if (tags.power) {
        powerNodes.push({ id: el.id, type: tags.power, x: n.x, z: n.z, tags });
      }
      if (tags.railway) {
        railNodes.push({ id: el.id, type: tags.railway, name: tags.name || null, x: n.x, z: n.z });
      }
      if (tags.amenity || tags.shop) {
        pois.push({
          id: el.id,
          category: tags.amenity || tags.shop,
          name: tags.name || null,
          x: n.x,
          z: n.z,
        });
      }
    } else if (el.type === 'way') {
      const pts = projectNodes(el.nodes);
      if (pts.length < 2) continue;

      if (tags.highway) {
        roads.push({
          id: el.id,
          highway: tags.highway,
          name: tags.name || null,
          surface: tags.surface || null,
          lanes: tags.lanes ? Number(tags.lanes) : null,
          points: pts,
        });
      } else if (tags.building) {
        const levels = Number(tags['building:levels'] || 0);
        const rawHeight = Number(tags.height || 0);
        const estimatedFloors = levels > 0 ? levels : rawHeight > 0 ? Math.max(1, Math.round(rawHeight / 3.2)) : 1;
        buildings.push({
          id: el.id,
          building: tags.building,
          name: tags.name || null,
          floors: estimatedFloors,
          heightM: rawHeight > 0 ? rawHeight : Number((estimatedFloors * 3.2).toFixed(1)),
          roofShape: tags['roof:shape'] || null,
          footprint: pts,
        });
      } else if (tags.power) {
        powerLines.push({ id: el.id, type: tags.power, points: pts });
      } else if (tags.railway) {
        railways.push({ id: el.id, type: tags.railway, name: tags.name || null, points: pts });
      } else if (tags.natural || tags.waterway) {
        water.push({
          id: el.id,
          type: tags.natural || tags.waterway,
          name: tags.name || null,
          points: pts,
        });
      }
    }
  }

  return {
    meta: {
      label,
      bounds,
      origin: { lat: originLat, lon: originLon },
      fetchedAt: new Date().toISOString(),
      attribution: '© OpenStreetMap contributors (ODbL)',
    },
    counts: {
      roads: roads.length,
      buildings: buildings.length,
      powerNodes: powerNodes.length,
      powerLines: powerLines.length,
      railways: railways.length,
      railNodes: railNodes.length,
      water: water.length,
      pois: pois.length,
    },
    roads,
    buildings,
    powerNodes,
    powerLines,
    railways,
    railNodes,
    water,
    pois,
  };
}

export async function fetchKeralaTile(south, west, north, east, label = 'Custom Tile') {
  const query = buildOverpassQuery(south, west, north, east);
  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
    body: new URLSearchParams({ data: query }),
  });
  if (!res.ok) {
    throw new Error(`Overpass API request failed (${res.status} ${res.statusText})`);
  }
  const osmJson = await res.json();
  return normalizeOverpassPayload(osmJson, { south, west, north, east }, label);
}

async function main() {
  const presetKey = process.argv[2] || 'fort_kochi';
  const preset = PRESETS[presetKey];
  if (!preset) {
    console.error(`Unknown preset "${presetKey}". Available: ${Object.keys(PRESETS).join(', ')}`);
    process.exit(1);
  }
  const outPath = process.argv[3] || path.join('public', 'osm', `${presetKey}.json`);
  console.log(`Fetching OpenStreetMap tile for ${preset.label}...`);
  const chunk = await fetchKeralaTile(preset.south, preset.west, preset.north, preset.east, preset.label);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(chunk, null, 2), 'utf8');
  console.log(`Saved ${outPath}`);
  console.log('Counts:', chunk.counts);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
