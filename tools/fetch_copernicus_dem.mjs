#!/usr/bin/env node
/**
 * NATTUVERSE — Offline Copernicus DEM GLO-30 Downloader (Kerala 1°×1° Tiles)
 * Downloads official free 30-metre Copernicus DSM GeoTIFF tiles from AWS Open Data
 * (zero API key required, CC-BY/Copernicus license) into data/dem/ for Blender
 * terrain sculpting or offline heightmap baking.
 *
 * Usage:
 *   node tools/fetch_copernicus_dem.mjs          # list & download Kerala tiles
 *   node tools/fetch_copernicus_dem.mjs N10 E077 # download Munnar / Idukki tile only
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = 'https://copernicus-dem-30m.s3.amazonaws.com';

// All 1°×1° tiles covering Kerala state (8°N–13°N, 74°E–78°E)
const KERALA_TILES = [
  ['N08', 'E076'], ['N08', 'E077'],
  ['N09', 'E076'], ['N09', 'E077'],
  ['N10', 'E075'], ['N10', 'E076'], ['N10', 'E077'],
  ['N11', 'E075'], ['N11', 'E076'],
  ['N12', 'E074'], ['N12', 'E075'],
];

async function downloadTile(latTag, lonTag, outDir) {
  const folder = `Copernicus_DSM_COG_10_${latTag}_00_${lonTag}_00_DEM`;
  const fileName = `${folder}.tif`;
  const url = `${BASE_URL}/${folder}/${fileName}`;
  const outPath = path.join(outDir, fileName);

  try {
    await fs.access(outPath);
    console.log(`[cached] ${fileName}`);
    return;
  } catch {
    // proceed to download
  }

  console.log(`[fetch]  ${url}`);
  const res = await fetch(url);
  if (!res.ok) {
    console.warn(`[skip]   ${fileName} (${res.status})`);
    return;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outPath, buf);
  console.log(`[saved]  ${fileName} (${(buf.length / (1024 * 1024)).toFixed(1)} MB)`);
}

async function main() {
  const outDir = path.join('data', 'dem');
  await fs.mkdir(outDir, { recursive: true });
  const [argLat, argLon] = process.argv.slice(2);
  const targets =
    argLat && argLon ? [[argLat.toUpperCase(), argLon.toUpperCase()]] : KERALA_TILES;
  for (const [latTag, lonTag] of targets) {
    await downloadTile(latTag, lonTag, outDir);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
