# NATTUVERSE Local Data Directory (`data/`)

Raw open datasets stay **local on your machine** and are excluded from Git via `.gitignore`. Never commit multi-hundred-MB `.osm.pbf`, `.tif`, `.gpkg`, or `.pmtiles` binaries to Git.

## Folder Structure

```text
data/
├── source_manifest.json   # Provenance & licence manifest (Section 17.1 schema)
├── raw/                   # Downloaded source files (never edit originals)
├── boundaries/            # Kerala state + 14 district / taluk / LSG polygons
├── roads/                 # Clipped road graph (NH, SH, MDR, panchayat, village, track)
├── buildings/             # Clipped building footprints with source provenance
├── poi/                   # Shops, hospitals, fuel/EV, hotels, offices, tourist spots
├── water/                 # Coastline, rivers, canals, lakes, backwaters, reservoirs
├── landcover/             # Optional ESA WorldCover 10m subsets (Phase 3)
├── elevation/             # Optional Copernicus DEM GLO-30 DSM subsets (Phase 3)
├── processed/             # Cleaned EPSG:32643 GeoPackages, validation reports, 512m chunks
└── tiles/                 # 5 separate PMTiles archives (Phase 2):
                           #   - kerala_roads.pmtiles
                           #   - kerala_buildings.pmtiles
                           #   - kerala_poi.pmtiles
                           #   - kerala_water.pmtiles
                           #   - kerala_boundaries.pmtiles
```

## Estimated Local Disk Space (Before Downloading)
| Step | Estimated Download | Estimated Processed Disk |
| :--- | :--- | :--- |
| Geofabrik `southern-zone-latest.osm.pbf` | ~380–480 MB | ~0.8–1.5 GB (clipped Kerala layers + `.gpkg`) |
| 5 separate PMTiles archives (Phase 2) | Generated locally | ~180–450 MB total |
| Copernicus DEM GLO-30 (Kerala subset, Phase 3) | ~120–250 MB | ~300–500 MB |
| ESA WorldCover 10m (Kerala tiles, Phase 3) | ~100–250 MB | ~150–300 MB |
| **Minimum recommended free disk space** | — | **6–8 GB** (safe working buffer) |

## Quick Start (Windows)
See `tools/README_WINDOWS.md` for exact PowerShell commands.
