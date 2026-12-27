#!/usr/bin/env python3
"""
NATTUVERSE Phase 1 — Local OSM PBF Polygon Clipper & Layer Extractor
-----------------------------------------------------------------
Clips a downloaded Geofabrik `.osm.pbf` extract to Kerala's ACTUAL state
boundary polygon (NEVER a rectangular lat/lon bounding box), preserves
original OSM feature IDs/tags/licence provenance, and separates output into:
  - data/roads/kerala_roads.geojson        (highway=*)
  - data/buildings/kerala_buildings.geojson (building=*)
  - data/roads/kerala_railways.geojson     (railway=*)
  - data/water/kerala_water.geojson        (waterway=*, natural=water|coastline)
  - data/poi/kerala_poi.geojson            (shop, amenity, tourism, office, historic, public_transport)
  - data/processed/kerala_layers.gpkg      (optional GeoPackage when ogr2ogr available)

Zero-cost toolchain:
  - Osmium Tool (https://osmcode.org/osmium-tool/)
  - GDAL / OGR  (https://gdal.org/ — bundled with QGIS / OSGeo4W on Windows)

Usage:
  python tools/extract/extract_kerala_layers.py --check
  python tools/extract/extract_kerala_layers.py --pbf data/raw/southern-zone-latest.osm.pbf \
      --boundary data/boundaries/kerala_state.geojson
"""

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

REQUIRED_TOOLS = ("osmium", "ogr2ogr")
METRIC_CRS = "EPSG:32643"  # WGS 84 / UTM zone 43N (metric processing for Kerala)


def check_tools() -> dict[str, str | None]:
    return {tool: shutil.which(tool) for tool in REQUIRED_TOOLS}


def print_missing_tool_help(missing: list[str]) -> None:
    print("\nMissing local open-source GIS tool(s):", ", ".join(missing))
    print("Install free/open-source binaries on Windows:")
    print("  1. QGIS + OSGeo4W (includes ogr2ogr / GDAL): https://qgis.org/download/")
    print("  2. Osmium Tool (recommended via conda-forge or WSL2 Ubuntu):")
    print("       conda install -c conda-forge osmium-tool")
    print("       OR in WSL2: sudo apt-get install -y osmium-tool gdal-bin")
    print("Then re-run this script.\n")


def run_cmd(cmd: list[str], dry_run: bool = False) -> None:
    print(">>", " ".join(cmd))
    if dry_run:
        return
    result = subprocess.run(cmd, check=False)
    if result.returncode != 0:
        raise RuntimeError(f"Command failed (exit {result.returncode}): {' '.join(cmd)}")


def ensure_dirs(data_root: Path) -> None:
    for sub in ("raw", "boundaries", "roads", "buildings", "poi", "water", "processed"):
        (data_root / sub).mkdir(parents=True, exist_ok=True)


def annotate_geojson_provenance(path: Path, layer_name: str, dry_run: bool) -> None:
    """Attach source_id, licence, and confidence metadata without modifying original geometry."""
    if dry_run or not path.exists():
        return
    with path.open("r", encoding="utf-8") as f:
        gj = json.load(f)
    gj["metadata"] = {
        "layer": layer_name,
        "source_id": "osm-geofabrik-south-india",
        "licence": "ODbL 1.0",
        "attribution": "© OpenStreetMap contributors",
        "confidence": "mapped",
        "metric_crs_ref": METRIC_CRS,
        "notes": "Community-mapped features clipped to Kerala state polygon. Missing attributes remain null/unknown.",
    }
    for feat in gj.get("features", []):
        props = feat.setdefault("properties", {})
        props.setdefault("source_id", "osm-geofabrik-south-india")
        props.setdefault("confidence", "mapped")
        props.setdefault("licence_ref", "osm-geofabrik-south-india")
    with path.open("w", encoding="utf-8") as f:
        json.dump(gj, f, ensure_ascii=False)


def main() -> int:
    parser = argparse.ArgumentParser(description="Clip OSM PBF to Kerala polygon and extract separate layers.")
    parser.add_argument("--data-root", default="data", help="Root data directory (default: data)")
    parser.add_argument("--pbf", default="data/raw/southern-zone-latest.osm.pbf", help="Input OSM PBF extract")
    parser.add_argument("--boundary", default="data/boundaries/kerala_state.geojson", help="Kerala state polygon GeoJSON")
    parser.add_argument("--check", action="store_true", help="Only inspect required tools and input files")
    parser.add_argument("--dry-run", action="store_true", help="Print commands without executing")
    args = parser.parse_args()

    data_root = Path(args.data_root)
    ensure_dirs(data_root)

    tools = check_tools()
    print("Tool availability:", json.dumps(tools, indent=2))
    missing = [name for name, path in tools.items() if path is None]

    pbf_path = Path(args.pbf)
    boundary_path = Path(args.boundary)
    print(f"Input PBF     : {pbf_path} (exists={pbf_path.exists()})")
    print(f"State boundary: {boundary_path} (exists={boundary_path.exists()})")

    if args.check:
        if missing:
            print_missing_tool_help(missing)
        if not boundary_path.exists():
            print(
                "NOTE: Download a verified Kerala state polygon GeoJSON into data/boundaries/kerala_state.geojson.\n"
                "Do NOT substitute a rectangular lat/lon bounding box for production clipping."
            )
        return 0

    if missing and not args.dry_run:
        print_missing_tool_help(missing)
        return 2

    if not pbf_path.exists() and not args.dry_run:
        print(f"ERROR: OSM PBF not found at {pbf_path}. Run tools/download/download_kerala_sources.ps1 first.")
        return 1

    if not boundary_path.exists() and not args.dry_run:
        print(
            f"ERROR: Kerala state boundary polygon missing at {boundary_path}.\n"
            "Obtain a legally reusable Kerala state polygon (EPSG:4326) first."
        )
        return 1

    clipped_pbf = data_root / "processed" / "kerala_clipped.osm.pbf"

    # 1. Clip Southern India PBF to Kerala's REAL state polygon (complete_ways strategy)
    run_cmd(
        [
            "osmium",
            "extract",
            "--polygon",
            str(boundary_path),
            "--strategy=complete_ways",
            "--overwrite",
            "-o",
            str(clipped_pbf),
            str(pbf_path),
        ],
        dry_run=args.dry_run,
    )

    # 2. Extract independent thematic PBFs & GeoJSON layers (low RAM sequential batches)
    layer_specs = [
        ("roads", "w/highway", "lines", data_root / "roads" / "kerala_roads.geojson"),
        ("buildings", "a/building", "multipolygons", data_root / "buildings" / "kerala_buildings.geojson"),
        ("railways", "nwr/railway", "lines", data_root / "roads" / "kerala_railways.geojson"),
        ("water", "nwr/waterway nwr/natural=water,coastline", "multipolygons", data_root / "water" / "kerala_water.geojson"),
        (
            "poi",
            "n/amenity n/shop n/tourism n/office n/historic n/public_transport",
            "points",
            data_root / "poi" / "kerala_poi.geojson",
        ),
    ]

    for name, osm_filter, geom_layer, out_geojson in layer_specs:
        temp_pbf = data_root / "processed" / f"kerala_{name}.osm.pbf"
        run_cmd(
            ["osmium", "tags-filter", "--overwrite", "-o", str(temp_pbf), str(clipped_pbf), *osm_filter.split()],
            dry_run=args.dry_run,
        )
        run_cmd(
            [
                "ogr2ogr",
                "-f",
                "GeoJSON",
                str(out_geojson),
                str(temp_pbf),
                geom_layer,
                "-skipfailures",
            ],
            dry_run=args.dry_run,
        )
        annotate_geojson_provenance(out_geojson, name, dry_run=args.dry_run)

    print("\nPhase 1 extraction complete. Next step:")
    print("  python tools/validate/validate_phase1.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
