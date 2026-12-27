#!/usr/bin/env node
/**
 * NATTUVERSE — Real Copernicus DEM GLO-30 Baker (Thiruvananthapuram District)
 * Streams Cloud-Optimized GeoTIFF (COG) elevation windows directly from the free
 * AWS Open Data mirror of ESA Copernicus DEM GLO-30 (no API key required).
 *
 * Writes:
 *   public/data/tvm-copernicus-dem.json   — compact real-meter height grid covering
 *   all of Thiruvananthapuram (8.34°N–8.86°N, 76.72°E–77.28°E), from Arabian Sea coast
 *   to Ponmudi & Agasthyakoodam Western Ghats peaks (1,800m+!).
 *
 * Usage:
 *   node tools/bake_copernicus_dem.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fromUrl } from 'geotiff';

const COG_BASE = 'https://copernicus-dem-30m.s3.amazonaws.com';
const TILE_W_URL = `${COG_BASE}/Copernicus_DSM_COG_10_N08_00_E076_00_DEM/Copernicus_DSM_COG_10_N08_00_E076_00_DEM.tif`;
const TILE_E_URL = `${COG_BASE}/Copernicus_DSM_COG_10_N08_00_E077_00_DEM/Copernicus_DSM_COG_10_N08_00_E077_00_DEM.tif`;

// Bounds covering the entire Thiruvananthapuram (Trivandrum) district + Ponmudi/Agasthyakoodam ridge
const MIN_LAT = 8.34;
const MAX_LAT = 8.86;
const MIN_LON = 76.72;
const MAX_LON = 77.28;

// 112x104 grid (~550m spacing district-wide -> ~30 KB JSON, real Copernicus GLO-30 elevation!)
const COLS = 112;
const ROWS = 104;

// Also bake a high-detail local city/foothills grid around Trivandrum Central (East Fort -> Kazhakkoottam -> Nedumangad)
const CITY_MIN_LAT = 8.43;
const CITY_MAX_LAT = 8.60;
const CITY_MIN_LON = 76.84;
const CITY_MAX_LON = 77.04;
const CITY_COLS = 96;
const CITY_ROWS = 84;

async function readTileWindow(url, tileLon0, tileLat0, minLon, maxLon, minLat, maxLat, outW, outH) {
  console.log(`[COG] Opening ${path.basename(url)} ...`);
  const tiff = await fromUrl(url);
  const image = await tiff.getImage();
  const imgW = image.getWidth();
  const imgH = image.getHeight();
  const [resX, resY] = image.getResolution();
  const [originX, originY] = image.getOrigin();

  // Compute pixel window inside this 1°x1° COG
  const px0 = Math.max(0, Math.min(imgW - 1, Math.floor((minLon - originX) / resX)));
  const px1 = Math.max(px0 + 1, Math.min(imgW, Math.ceil((maxLon - originX) / resX)));
  const py0 = Math.max(0, Math.min(imgH - 1, Math.floor((maxLat - originY) / resY)));
  const py1 = Math.max(py0 + 1, Math.min(imgH, Math.ceil((minLat - originY) / resY)));

  console.log(
    `[COG] Reading window [${px0},${py0}]->[${px1},${py1}] (${px1 - px0}x${py1 - py0} px -> ${outW}x${outH}) from ${tileLon0}°E/${tileLat0}°N`
  );
  const rasters = await image.readRasters({
    window: [px0, py0, px1, py1],
    width: outW,
    height: outH,
    samples: [0],
    resampleMethod: 'bilinear',
  });
  return rasters[0];
}

function stitchAndSample(gridW, gridE, lonSplit, minLon, maxLon, minLat, maxLat, cols, rows) {
  // gridW spans [minLon, lonSplit], gridE spans [lonSplit, maxLon], row 0 is maxLat (north)
  const heights = new Float32Array(cols * rows);
  let minM = Infinity;
  let maxM = -Infinity;

  const sampleSub = (arr, w, h, u, v) => {
    const cx = Math.max(0, Math.min(w - 1, u * (w - 1)));
    const cy = Math.max(0, Math.min(h - 1, v * (h - 1)));
    const x0 = Math.floor(cx);
    const y0 = Math.floor(cy);
    const x1 = Math.min(w - 1, x0 + 1);
    const y1 = Math.min(h - 1, y0 + 1);
    const fx = cx - x0;
    const fy = cy - y0;
    const a = arr[y0 * w + x0] ?? 0;
    const b = arr[y0 * w + x1] ?? 0;
    const c = arr[y1 * w + x0] ?? 0;
    const d = arr[y1 * w + x1] ?? 0;
    const top = a + (b - a) * fx;
    const bot = c + (d - c) * fx;
    return top + (bot - top) * fy;
  };

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1); // 0 = maxLat (north), 1 = minLat (south)
    for (let c = 0; c < cols; c++) {
      const lon = minLon + (c / (cols - 1)) * (maxLon - minLon);
      let val;
      if (gridE && lon >= lonSplit) {
        const u = (lon - lonSplit) / (maxLon - lonSplit);
        val = sampleSub(gridE.data, gridE.w, gridE.h, u, v);
      } else {
        const maxW = gridE ? lonSplit : maxLon;
        const u = (lon - minLon) / (maxW - minLon);
        val = sampleSub(gridW.data, gridW.w, gridW.h, u, v);
      }
      // Clean ocean nodata/negative artifacts below -2m
      if (!Number.isFinite(val) || val < -2) val = 0;
      const rounded = Math.round(val * 10) / 10;
      heights[r * cols + c] = rounded;
      if (rounded < minM) minM = rounded;
      if (rounded > maxM) maxM = rounded;
    }
  }

  return { heights: Array.from(heights), minM: Math.round(minM * 10) / 10, maxM: Math.round(maxM * 10) / 10 };
}

function sampleGrid(grid, lat, lon) {
  const u = Math.max(0, Math.min(1, (lon - grid.minLon) / (grid.maxLon - grid.minLon)));
  const v = Math.max(0, Math.min(1, (grid.maxLat - lat) / (grid.maxLat - grid.minLat)));
  const x = Math.round(u * (grid.cols - 1));
  const y = Math.round(v * (grid.rows - 1));
  return grid.heights[y * grid.cols + x];
}

async function main() {
  const outDir = path.join('public', 'data');
  await fs.mkdir(outDir, { recursive: true });

  // 1. District-wide Copernicus DEM GLO-30 (west: 76.72–77.00, east: 77.00–77.28)
  const westCols = 56;
  const eastCols = 56;
  const [westData, eastData] = await Promise.all([
    readTileWindow(TILE_W_URL, 76, 8, MIN_LON, 77.0, MIN_LAT, MAX_LAT, westCols, ROWS),
    readTileWindow(TILE_E_URL, 77, 8, 77.0, MAX_LON, MIN_LAT, MAX_LAT, eastCols, ROWS),
  ]);

  const districtGrid = stitchAndSample(
    { data: westData, w: westCols, h: ROWS },
    { data: eastData, w: eastCols, h: ROWS },
    77.0,
    MIN_LON,
    MAX_LON,
    MIN_LAT,
    MAX_LAT,
    COLS,
    ROWS
  );

  // 2. High-resolution Trivandrum city corridor Copernicus DEM GLO-30
  const cityWCols = 78;
  const cityECols = 18;
  const [cityWData, cityEData] = await Promise.all([
    readTileWindow(TILE_W_URL, 76, 8, CITY_MIN_LON, 77.0, CITY_MIN_LAT, CITY_MAX_LAT, cityWCols, CITY_ROWS),
    readTileWindow(TILE_E_URL, 77, 8, 77.0, CITY_MAX_LON, CITY_MIN_LAT, CITY_MAX_LAT, cityECols, CITY_ROWS),
  ]);

  const cityGrid = stitchAndSample(
    { data: cityWData, w: cityWCols, h: CITY_ROWS },
    { data: cityEData, w: cityECols, h: CITY_ROWS },
    77.0,
    CITY_MIN_LON,
    CITY_MAX_LON,
    CITY_MIN_LAT,
    CITY_MAX_LAT,
    CITY_COLS,
    CITY_ROWS
  );

  const payload = {
    source: 'ESA Copernicus DEM GLO-30 (COG via AWS Open Data)',
    license: 'Copernicus DEM Licence (free, attribution required)',
    districtId: 'thiruvananthapuram',
    districtName: 'Thiruvananthapuram (Trivandrum)',
    generatedAt: new Date().toISOString(),
    district: {
      minLat: MIN_LAT,
      maxLat: MAX_LAT,
      minLon: MIN_LON,
      maxLon: MAX_LON,
      cols: COLS,
      rows: ROWS,
      minM: districtGrid.minM,
      maxM: districtGrid.maxM,
      heights: districtGrid.heights,
    },
    city: {
      minLat: CITY_MIN_LAT,
      maxLat: CITY_MAX_LAT,
      minLon: CITY_MIN_LON,
      maxLon: CITY_MAX_LON,
      cols: CITY_COLS,
      rows: CITY_ROWS,
      minM: cityGrid.minM,
      maxM: cityGrid.maxM,
      heights: cityGrid.heights,
    },
  };

  const outPath = path.join(outDir, 'tvm-copernicus-dem.json');
  await fs.writeFile(outPath, JSON.stringify(payload));
  const stat = await fs.stat(outPath);

  console.log(`\nSaved ${outPath} (${(stat.size / 1024).toFixed(1)} KB)`);
  console.log(`District elevation range: ${districtGrid.minM}m -> ${districtGrid.maxM}m`);
  console.log(`City corridor elevation range: ${cityGrid.minM}m -> ${cityGrid.maxM}m`);
  console.log('Spot checks (real Copernicus GLO-30 meters):');
  const checks = [
    ['Shanghumugham Beach', 8.478, 76.912],
    ['East Fort / Padmanabhaswamy', 8.483, 76.947],
    ['Thampanoor Central Station', 8.487, 76.952],
    ['Secretariat / MG Road', 8.497, 76.947],
    ['Kowdiar Palace', 8.528, 76.961],
    ['Technopark Kazhakkoottam', 8.558, 76.881],
    ['Kovalam Lighthouse', 8.385, 76.979],
    ['Nedumangad Hills', 8.604, 77.001],
    ['Ponmudi Peak', 8.760, 77.110],
    ['Agasthyakoodam Ridge', 8.618, 77.246],
  ];
  for (const [name, lat, lon] of checks) {
    console.log(`  - ${name.padEnd(28)}: ${sampleGrid(payload.district, lat, lon)} m`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
