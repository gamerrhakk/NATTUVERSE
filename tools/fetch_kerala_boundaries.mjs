#!/usr/bin/env node
import fs from 'node:fs/promises';

const RELATIONS = [
  { id: 2018151, kind: 'state', districtId: 'kerala', name: 'Kerala', nameMl: 'കേരളം' },
  { id: 2018248, kind: 'district', districtId: 'kasaragod', name: 'Kasaragod', nameMl: 'കാസർഗോഡ്' },
  { id: 2018247, kind: 'district', districtId: 'kannur', name: 'Kannur', nameMl: 'കണ്ണൂർ' },
  { id: 2018203, kind: 'district', districtId: 'wayanad', name: 'Wayanad', nameMl: 'വയനാട്' },
  { id: 2018249, kind: 'district', districtId: 'kozhikode', name: 'Kozhikode', nameMl: 'കോഴിക്കോട്' },
  { id: 2018186, kind: 'district', districtId: 'malappuram', name: 'Malappuram', nameMl: 'മലപ്പുറം' },
  { id: 1819321, kind: 'district', districtId: 'palakkad', name: 'Palakkad', nameMl: 'പാലക്കാട്' },
  { id: 2018177, kind: 'district', districtId: 'thrissur', name: 'Thrissur', nameMl: 'തൃശ്ശൂർ' },
  { id: 3740342, kind: 'district', districtId: 'ernakulam', name: 'Ernakulam', nameMl: 'എറണാകുളം' },
  { id: 1819274, kind: 'district', districtId: 'idukki', name: 'Idukki', nameMl: 'ഇടുക്കി' },
  { id: 3743996, kind: 'district', districtId: 'kottayam', name: 'Kottayam', nameMl: 'കോട്ടയം' },
  { id: 3743889, kind: 'district', districtId: 'alappuzha', name: 'Alappuzha', nameMl: 'ആലപ്പുഴ' },
  { id: 2018176, kind: 'district', districtId: 'pathanamthitta', name: 'Pathanamthitta', nameMl: 'പത്തനംതിട്ട' },
  { id: 2018154, kind: 'district', districtId: 'kollam', name: 'Kollam', nameMl: 'കൊല്ലം' },
  { id: 1818784, kind: 'district', districtId: 'thiruvananthapuram', name: 'Thiruvananthapuram', nameMl: 'തിരുവനന്തപുരം' },
];

const DISTRICT_COLORS = {
  kasaragod: '#c48358',
  kannur: '#d46b59',
  wayanad: '#69b86c',
  kozhikode: '#e07b55',
  malappuram: '#d98f4f',
  palakkad: '#e0b34c',
  thrissur: '#f0c95d',
  ernakulam: '#38ba8f',
  idukki: '#5ec96f',
  kottayam: '#4cb8a0',
  alappuzha: '#3cc0de',
  pathanamthitta: '#78b068',
  kollam: '#58aad1',
  thiruvananthapuram: '#de855f',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchOsmPolygon(relId) {
  // Primary: polygons.openstreetmap.fr (pre-built simplified OSM relation polygons)
  const polyUrl = `https://polygons.openstreetmap.fr/get_geojson.py?id=${relId}&params=0.005-0.001-0.001`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(polyUrl, {
        headers: { 'User-Agent': 'NattuverseKeralaMapBuilder/1.0' },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const text = await res.text();
        if (text.trim().startsWith('{')) {
          return JSON.parse(text);
        }
      }
    } catch {}
    await sleep(600);
  }

  // Fallback: Nominatim lookup
  const nomUrl = `https://nominatim.openstreetmap.org/lookup?osm_ids=R${relId}&polygon_geojson=1&polygon_threshold=0.004&format=geojson`;
  const res = await fetch(nomUrl, {
    headers: { 'User-Agent': 'NattuverseKeralaMapBuilder/1.0 (contact@nattuverse.local)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status} for R${relId}`);
  const fc = await res.json();
  const geom = fc.features?.[0]?.geometry;
  if (!geom) throw new Error(`No geometry returned for R${relId}`);
  return geom;
}

function perpDist(pt, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const mag2 = dx * dx + dy * dy;
  if (mag2 < 1e-16) return Math.hypot(pt[0] - a[0], pt[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / mag2));
  return Math.hypot(pt[0] - (a[0] + t * dx), pt[1] - (a[1] + t * dy));
}

function simplifyDP(points, epsilon) {
  if (points.length <= 4) return points;
  let maxDist = 0;
  let idx = 0;
  const first = points[0];
  const last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpDist(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      idx = i;
    }
  }
  if (maxDist > epsilon) {
    const left = simplifyDP(points.slice(0, idx + 1), epsilon);
    const right = simplifyDP(points.slice(idx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

function simplifyLonLatRing(lonLatRing, epsilon) {
  if (lonLatRing.length <= 6) {
    return lonLatRing.map(([lon, lat]) => [Number(lon.toFixed(4)), Number(lat.toFixed(4))]);
  }
  const mid = Math.floor(lonLatRing.length / 2);
  const h1 = simplifyDP(lonLatRing.slice(0, mid + 1), epsilon);
  const h2 = simplifyDP(lonLatRing.slice(mid), epsilon);
  const merged = [...h1.slice(0, -1), ...h2];
  return merged.map(([lon, lat]) => [Number(lon.toFixed(4)), Number(lat.toFixed(4))]);
}

function ringBBoxArea(ring) {
  let minX = 999, maxX = -999, minY = 999, maxY = -999;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return (maxX - minX) * (maxY - minY);
}

function extractMainLonLatRing(geometry) {
  if (geometry.type === 'Polygon') {
    return geometry.coordinates[0];
  }
  if (geometry.type === 'MultiPolygon') {
    const outers = geometry.coordinates.map((poly) => poly[0]).filter(Boolean);
    outers.sort((a, b) => ringBBoxArea(b) - ringBBoxArea(a));
    return outers[0];
  }
  return [];
}

async function main() {
  const districtFeatures = [];
  const tsBoundaries = [];
  let stateGeo = null;
  let stateOutline = null;

  for (const rel of RELATIONS) {
    const geom = await fetchOsmPolygon(rel.id);
    const mainLonLat = extractMainLonLatRing(geom);
    if (!mainLonLat.length) {
      throw new Error(`Empty ring for ${rel.districtId}`);
    }

    if (rel.kind === 'state') {
      const geoLonLat = simplifyLonLatRing(mainLonLat, 0.004);
      const tsLonLat = simplifyLonLatRing(mainLonLat, 0.01);
      stateGeo = {
        type: 'FeatureCollection',
        attribution: 'OpenStreetMap contributors (ODbL)',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Kerala', name_ml: rel.nameMl, osm_id: rel.id, admin_level: 4 },
            geometry: { type: 'Polygon', coordinates: [geoLonLat] },
          },
        ],
      };
      stateOutline = tsLonLat.map(([lon, lat]) => [lat, lon]);
      console.log(`Kerala State: ${mainLonLat.length} -> ${geoLonLat.length} geo / ${stateOutline.length} ts pts`);
    } else {
      const geoLonLat = simplifyLonLatRing(mainLonLat, 0.004);
      const tsLonLat = simplifyLonLatRing(mainLonLat, 0.012);
      districtFeatures.push({
        type: 'Feature',
        properties: {
          districtId: rel.districtId,
          name: rel.name,
          name_ml: rel.nameMl,
          osm_id: rel.id,
          color: DISTRICT_COLORS[rel.districtId],
        },
        geometry: {
          type: 'Polygon',
          coordinates: [geoLonLat],
        },
      });
      tsBoundaries.push({
        districtId: rel.districtId,
        name: rel.name,
        color: DISTRICT_COLORS[rel.districtId],
        ring: tsLonLat.map(([lon, lat]) => [lat, lon]),
      });
      console.log(`  -> ${rel.name}: ${mainLonLat.length} -> ${geoLonLat.length} geo / ${tsLonLat.length} ts pts`);
    }
    await sleep(180);
  }

  await fs.mkdir('data/boundaries', { recursive: true });
  await fs.mkdir('public/tiles', { recursive: true });

  const distFc = {
    type: 'FeatureCollection',
    attribution: 'OpenStreetMap contributors (ODbL)',
    features: districtFeatures,
  };

  await fs.writeFile('data/boundaries/kerala_districts.geojson', JSON.stringify(distFc));
  await fs.writeFile('public/tiles/kerala_districts.geojson', JSON.stringify(distFc));
  if (stateGeo) {
    await fs.writeFile('data/boundaries/kerala_state.geojson', JSON.stringify(stateGeo));
    await fs.writeFile('public/tiles/kerala_state.geojson', JSON.stringify(stateGeo));
  }
  await fs.writeFile(
    'data/boundaries/kerala_ts_summary.json',
    JSON.stringify({ stateOutline, districtBoundaries: tsBoundaries })
  );

  // Clean up temporary Overpass query cache if it exists
  await fs.rm('data/boundaries/.cache', { recursive: true, force: true });
  console.log(`SUCCESS! Saved Kerala state + ${districtFeatures.length} district GIS polygons.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
