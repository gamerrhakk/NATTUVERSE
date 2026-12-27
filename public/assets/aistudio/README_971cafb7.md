# NATTUVERSE Building Footprint + Floor Data Audit

This toolkit extracts source-grounded building polygons and any explicit floor/height attributes from:

- **Overture Maps**: `building` and `building_part` themes. The official Overture CLI downloads only a requested bounding box and can output GeoParquet.
- **OpenStreetMap**: building polygons plus tags such as `building:levels`, `height`, roof shape/material and building material, read locally from a Geofabrik `.osm.pbf` using Pyrosm.
- **geoBoundaries**: an India ADM1 boundary is fetched from its public API to clip outputs to Kerala. You can supply your own state boundary file instead.

No Google API, API key, Google billing account, credit card or hosted database is required. Internet is needed only for initial public-data downloads. The extracted files can then be used locally.

## Important accuracy rule

`floor_count` is populated only when the source explicitly supplies `num_floors` (Overture) or `building:levels` (OSM). A blank/NULL floor count means **unknown/not mapped**, not a one-floor house. A footprint's position is source geometry; it does not prove the building still exists or describe its exact facade.

Overture building parts are parts of a larger building. Do not count a building part as a separate house. OSM and Overture can include overlapping footprints, so the script writes separate source layers instead of silently merging records.

## Windows setup

Use Python 3.11 in a separate virtual environment. The script is intended for Windows 10/11. With 8 GB RAM, start with one town/locality or a small district rectangle; do not begin with the entire Kerala bbox.

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks activation, run the script with the venv interpreter directly:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

## Get the OSM file

Download the **Southern Zone** `.osm.pbf` from the Geofabrik India page:

https://download.geofabrik.de/asia/india.html

The Southern Zone covers more than Kerala. Pyrosm crops to the requested bbox, and the script then clips the result to the Kerala state polygon. The file is large (the current page lists it at roughly 536 MB); keep adequate disk space.

## Run a first test

Choose a small rectangle around one locality. Replace the sample bbox with the coordinates of your chosen test area, in this order: west,south,east,north.

```powershell
python nattuverse_building_audit.py `
  --osm-pbf "D:\GIS\southern-zone-latest.osm.pbf" `
  --bbox "76.20,10.00,76.45,10.25" `
  --out "D:\NATTUVERSE\building_test"
```

That sample bbox is only an example rectangle, not an assertion that it contains a complete or verified locality. Choose your own AOI.

To use Overture only (no OSM PBF):

```powershell
python nattuverse_building_audit.py --bbox "76.20,10.00,76.45,10.25" --out "D:\NATTUVERSE\overture_test"
```

To use OSM only after you already have the PBF:

```powershell
python nattuverse_building_audit.py --skip-overture --osm-pbf "D:\GIS\southern-zone-latest.osm.pbf" --bbox "76.20,10.00,76.45,10.25"
```

The Overture CLI automatically resolves the latest public release. It fetches `building` and `building_part` GeoParquet for the bbox without an API key:

```powershell
python -m pip install overturemaps
```

## Output files

- `nattuverse_buildings_kerala.gpkg`
  - `kerala_boundary`
  - `overture_buildings`
  - `overture_building_parts`
  - `osm_buildings`
- `nattuverse_building_catalogue.csv`: normalized attributes and centroid coordinates for inspection.
- `nattuverse_building_data_report.json`: per-source feature counts and explicit floor/height coverage.
- `kerala_boundary.geojson`: state boundary used for clipping.
- `source_cache/`: downloaded Overture GeoParquet and cached boundary inputs.

Open the GeoPackage in QGIS. Style `overture_buildings` and `osm_buildings` separately while checking duplicates. Use the CSV report to understand where floor and height fields actually exist.

## What the sources can and cannot tell you

- OSM `building:levels` means above-ground non-roof levels. It is often absent. `height` describes height in metres where supplied. Sources: https://wiki.openstreetmap.org/wiki/Key:building:levels and https://wiki.openstreetmap.org/wiki/Key:height
- Overture building features can include `height` and `num_floors`; building parts can also contain vertical placement and floor attributes. Fields are optional and coverage varies. Sources: https://docs.overturemaps.org/schema/reference/buildings/building/ and https://docs.overturemaps.org/schema/reference/buildings/building_part/
- Google Open Buildings V3 supplies building footprints and confidence scores, not a reliable per-building floor count. It is not required by this toolkit.
- Microsoft Global ML Building Footprints is another optional footprint source; do not assume its global file has floor counts for Kerala.
- No open global dataset guarantees every house, exact current floor count or exact roof/facade for every property in Kerala.

## Licensing and attribution

- OpenStreetMap data is ODbL 1.0. Provide clear attribution to OpenStreetMap contributors and review share-alike requirements for derived databases before distribution: https://www.openstreetmap.org/copyright
- Overture Maps is an aggregated dataset. Preserve provenance and follow the attribution/licence details for included source datasets: https://docs.overturemaps.org/getting-data/attribution/
- geoBoundaries licensing/attribution varies by product and boundary metadata; this script uses gbOpen and retains the boundary source in its report: https://www.geoboundaries.org/api

Do not add residents' names, phone numbers, household routines, door codes or private personal information to NATTUVERSE. Building footprints and public geographic attributes are sufficient for the visual game world.
