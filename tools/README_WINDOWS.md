# NATTUVERSE — Windows Local Setup & Exact Commands (Phase 0 & Phase 1)

All steps obey the **₹0 zero-cost contract** — no API keys, no credit card, no paid cloud service, and no Google Maps extraction.

## 1. Free Open-Source Tools to Install Once
1. **QGIS + OSGeo4W** (includes `ogr2ogr` / GDAL): `https://qgis.org/download/`
2. **Python 3.11+**: `winget install Python.Python.3.12`
3. **Osmium Tool** (via conda-forge or WSL2 Ubuntu):
   - Option A (WSL2 Ubuntu): `sudo apt-get update && sudo apt-get install -y osmium-tool gdal-bin tippecanoe`
   - Option B (Miniforge/Conda): `conda install -c conda-forge osmium-tool gdal`
4. **PMTiles CLI** (Phase 2 local server & archive inspection): `https://github.com/protomaps/go-pmtiles/releases`

## 2. Phase 1 Commands (Run Sequentially on 8 GB RAM PCs)
Do **not** run GIS extraction, Blender export, and the 3D browser game at the same time.

```powershell
# 1. Inspect disk space, folder structure, and download URLs (dry check first)
powershell -ExecutionPolicy Bypass -File tools/download/download_kerala_sources.ps1 -CheckOnly

# 2. Download Geofabrik Southern India OSM PBF (~380-480 MB, resumable)
powershell -ExecutionPolicy Bypass -File tools/download/download_kerala_sources.ps1

# 3. Verify tools and input boundary polygon before clipping
python tools/extract/extract_kerala_layers.py --check

# 4. Clip PBF to Kerala's REAL state polygon (data/boundaries/kerala_state.geojson)
python tools/extract/extract_kerala_layers.py

# 5. Validate axis order, duplicate IDs, metric area, licences & missing layers
python tools/validate/validate_phase1.py

# 6. Build the 5 separate PMTiles archives (Phase 2)
powershell -ExecutionPolicy Bypass -File tools/tile-build/build_pmtiles.ps1 -DryRun

# 7. Generate offline 512m x 512m chunk manifests for Three.js streaming
python tools/tile-build/generate_chunks.py --grid-size 512 --out data/processed/chunks
```

## 3. Running the Local App Without Internet or API Keys
```powershell
npm install
npm run dev
# OR static production preview:
npm run build
npm run preview
```
- Serve `.pmtiles` locally with HTTP Range request support via:
  ```powershell
  pmtiles serve data/tiles --port=8080
  ```
- Never open ES module / `.glb` / `.pmtiles` builds via `file://`.
