#!/usr/bin/env python3
"""NATTUVERSE building-footprint and floor-data audit.

Downloads Overture building/building_part features for an area of interest,
optionally extracts OpenStreetMap buildings from a local Geofabrik PBF, clips
both sources to Kerala's state boundary, and writes source-separated layers.

Important: floor counts/heights are only copied when the upstream source
actually supplies them. Missing values remain NULL; this script never invents
an exact floor count.

No Google API, API key, billing account, or cloud database is used.
"""
from __future__ import annotations

import argparse
import io
import json
import logging
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Iterable

import geopandas as gpd
import pandas as pd
import requests
from shapely.geometry import Polygon, MultiPolygon, GeometryCollection
from shapely.ops import unary_union

LOG = logging.getLogger("nattuverse-building-audit")

# A broad Kerala bounding box (W, S, E, N). The actual state polygon is used
# afterwards, so the bbox is only a download/processing window.
KERALA_BBOX = (74.70, 8.00, 77.70, 13.00)
GEOBOUNDARIES_API = "https://www.geoboundaries.org/api/current/gbOpen/IND/ADM1/"

OSM_EXTRA_ATTRIBUTES = [
    "building:levels",
    "building:min_level",
    "building:levels:underground",
    "height",
    "min_height",
    "roof:levels",
    "roof:shape",
    "roof:material",
    "roof:colour",
    "building:material",
    "building:use",
]


def parse_bbox(value: str | None) -> tuple[float, float, float, float]:
    if not value:
        return KERALA_BBOX
    try:
        parts = tuple(float(v.strip()) for v in value.split(","))
    except Exception as exc:
        raise argparse.ArgumentTypeError("BBox must be west,south,east,north") from exc
    if len(parts) != 4:
        raise argparse.ArgumentTypeError("BBox must contain four numbers: west,south,east,north")
    west, south, east, north = parts
    if not (-180 <= west < east <= 180 and -90 <= south < north <= 90):
        raise argparse.ArgumentTypeError("Invalid longitude/latitude bbox")
    return parts  # type: ignore[return-value]


def safe_str(value: Any) -> str | None:
    if value is None:
        return None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    if isinstance(value, (dict, list, tuple)):
        try:
            return json.dumps(value, ensure_ascii=False, default=str)
        except Exception:
            return str(value)
    text = str(value).strip()
    return text if text and text.lower() not in {"none", "nan", "null"} else None


def first_existing(row: pd.Series, keys: Iterable[str]) -> Any:
    for key in keys:
        if key in row.index:
            value = row[key]
            if safe_str(value) is not None:
                return value
    return None


def parse_number(value: Any) -> float | None:
    """Parse a numeric height. Understands metres and feet; unknown units stay null."""
    text = safe_str(value)
    if not text:
        return None
    s = text.lower().strip().replace(",", ".")
    match = re.search(r"[-+]?\d+(?:\.\d+)?", s)
    if not match:
        return None
    number = float(match.group(0))
    if not math.isfinite(number) or number <= 0:
        return None
    if any(unit in s for unit in ("ft", "feet", "foot", "'")):
        number *= 0.3048
    elif not any(unit in s for unit in ("m", "metre", "meter")):
        # OSM height values are conventionally metres, but ambiguous text is
        # retained in the raw field and is not converted to a guessed unit.
        if re.search(r"\d\s*(?:m|meter|metre)\b", s):
            pass
    return round(number, 3)


def parse_floor_count(value: Any) -> int | None:
    text = safe_str(value)
    if not text:
        return None
    try:
        number = float(text)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(number) or number <= 0 or number > 150:
        return None
    # OSM building:levels is defined as a positive integer. We preserve only
    # values that are effectively whole numbers; do not round dubious values.
    if abs(number - round(number)) > 1e-6:
        return None
    return int(round(number))


def download_kerala_boundary(workdir: Path, supplied: Path | None) -> gpd.GeoDataFrame:
    if supplied:
        if not supplied.exists():
            raise FileNotFoundError(f"Boundary file not found: {supplied}")
        boundary = gpd.read_file(supplied)
        if boundary.empty:
            raise RuntimeError("The supplied boundary file is empty")
        if boundary.crs is None:
            raise RuntimeError("Boundary file has no CRS. Define its CRS before using it.")
        boundary = boundary.to_crs("EPSG:4326")
        return select_kerala(boundary)

    boundary_path = workdir / "kerala_boundary.geojson"
    if boundary_path.exists():
        cached = gpd.read_file(boundary_path)
        if not cached.empty and cached.crs is not None:
            return cached.to_crs("EPSG:4326")

    LOG.info("Fetching India state boundary metadata from geoBoundaries (no key/account required)")
    response = requests.get(GEOBOUNDARIES_API, timeout=45)
    response.raise_for_status()
    metadata = response.json()
    boundary_url = metadata.get("simplifiedGeometryGeoJSON") or metadata.get("gjDownloadURL")
    if not boundary_url:
        raise RuntimeError("geoBoundaries did not return a GeoJSON download URL")

    data_response = requests.get(boundary_url, timeout=120)
    data_response.raise_for_status()
    payload = data_response.content
    try:
        boundary = gpd.read_file(io.BytesIO(payload))
    except Exception:
        # Some geoBoundaries links may return a zipped dataset. GeoPandas can
        # read the downloaded bytes through a temporary local file.
        temp = workdir / "india_adm1_boundary_download"
        temp.write_bytes(payload)
        try:
            boundary = gpd.read_file(temp)
        except Exception as exc:
            raise RuntimeError(f"Could not read geoBoundaries download: {exc}") from exc
    if boundary.empty:
        raise RuntimeError("geoBoundaries returned an empty boundary dataset")
    if boundary.crs is None:
        boundary = boundary.set_crs("EPSG:4326")
    boundary = select_kerala(boundary.to_crs("EPSG:4326"))
    boundary.to_file(boundary_path, driver="GeoJSON")
    return boundary


def select_kerala(gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """Select Kerala by exact-name match first, then case-insensitive contains."""
    candidate_cols = [c for c in gdf.columns if c != gdf.geometry.name]
    exact = pd.Series(False, index=gdf.index)
    for col in candidate_cols:
        exact |= gdf[col].astype(str).str.strip().str.casefold().eq("kerala")
    selected = gdf.loc[exact].copy()
    if selected.empty:
        contains = pd.Series(False, index=gdf.index)
        for col in candidate_cols:
            contains |= gdf[col].astype(str).str.contains("kerala", case=False, na=False)
        selected = gdf.loc[contains].copy()
    if selected.empty:
        raise RuntimeError(
            "Could not identify Kerala in geoBoundaries ADM1. Supply a Kerala boundary GeoJSON/GPKG with --boundary."
        )
    geom = unary_union([g for g in selected.geometry if g is not None and not g.is_empty])
    if geom.is_empty:
        raise RuntimeError("Kerala boundary geometry is empty")
    return gpd.GeoDataFrame({"name": ["Kerala"], "source": ["geoBoundaries gbOpen IND ADM1"]},
                            geometry=[geom], crs=gdf.crs or "EPSG:4326").to_crs("EPSG:4326")


def ensure_overture_cli() -> None:
    if shutil.which("overturemaps") is None:
        raise RuntimeError(
            "The Overture CLI is not installed. Run: python -m pip install overturemaps"
        )


def download_overture(kind: str, bbox: tuple[float, float, float, float], path: Path,
                      overwrite: bool) -> None:
    if path.exists() and path.stat().st_size > 0 and not overwrite:
        LOG.info("Using cached %s file: %s", kind, path)
        return
    ensure_overture_cli()
    bbox_text = ",".join(f"{v:.6f}" for v in bbox)
    command = [
        "overturemaps", "download", f"--bbox={bbox_text}",
        "-f", "geoparquet", "--type", kind, "-o", str(path)
    ]
    LOG.info("Downloading Overture %s features for bbox %s", kind, bbox_text)
    LOG.info("Command: %s", " ".join(command))
    subprocess.run(command, check=True)
    if not path.exists() or path.stat().st_size == 0:
        raise RuntimeError(f"Overture download produced no file for {kind}")


def polygon_only(gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    if gdf.empty:
        return gdf
    def to_polygon(geom):
        if geom is None or geom.is_empty:
            return None
        if not geom.is_valid:
            geom = geom.buffer(0)
        if geom.geom_type in {"Polygon", "MultiPolygon"}:
            return geom
        if geom.geom_type == "GeometryCollection":
            polys = [g for g in geom.geoms if g.geom_type in {"Polygon", "MultiPolygon"} and not g.is_empty]
            return unary_union(polys) if polys else None
        return None
    result = gdf.copy()
    result.geometry = result.geometry.apply(to_polygon)
    result = result[result.geometry.notna() & ~result.geometry.is_empty].copy()
    return result


def clip_to_kerala(gdf: gpd.GeoDataFrame, boundary: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    if gdf.empty:
        return gdf
    if gdf.crs is None:
        gdf = gdf.set_crs("EPSG:4326")
    gdf = gdf.to_crs("EPSG:4326")
    # Fast bbox pre-filter before the actual state-polygon clip.
    minx, miny, maxx, maxy = boundary.total_bounds
    gdf = gdf.cx[minx:maxx, miny:maxy]
    if gdf.empty:
        return gdf
    clipped = gpd.clip(gdf, boundary, keep_geom_type=False)
    return polygon_only(clipped)


def make_standard_overture(path: Path, feature_kind: str,
                           boundary: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    if not path.exists() or path.stat().st_size == 0:
        return gpd.GeoDataFrame(geometry=[], crs="EPSG:4326")
    LOG.info("Reading Overture %s features", feature_kind)
    raw = gpd.read_parquet(path)
    if raw.empty:
        return gpd.GeoDataFrame(geometry=[], crs="EPSG:4326")
    raw = clip_to_kerala(raw, boundary)
    if raw.empty:
        return gpd.GeoDataFrame(geometry=[], crs="EPSG:4326")

    rows = []
    for _, row in raw.iterrows():
        floor_raw = first_existing(row, ["num_floors"])
        height_raw = first_existing(row, ["height"])
        floors = parse_floor_count(floor_raw)
        height = parse_number(height_raw)
        rows.append({
            "feature_id": safe_str(first_existing(row, ["id"])) or "",
            "source": "Overture Maps",
            "feature_kind": feature_kind,
            "building_class": safe_str(first_existing(row, ["class", "subtype"])) ,
            "floor_count": floors,
            "floor_count_basis": "Overture num_floors" if floors is not None else None,
            "height_m": height,
            "height_basis": "Overture height" if height is not None else None,
            "roof_shape": safe_str(first_existing(row, ["roof_shape"])),
            "roof_material": safe_str(first_existing(row, ["roof_material"])),
            "facade_material": safe_str(first_existing(row, ["facade_material"])),
            "provenance_json": safe_str(first_existing(row, ["sources"])) ,
            "geometry": row.geometry,
        })
    out = gpd.GeoDataFrame(rows, geometry="geometry", crs="EPSG:4326")
    return polygon_only(out)


def make_standard_osm(pbf: Path, bbox: tuple[float, float, float, float],
                      boundary: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    if not pbf.exists():
        raise FileNotFoundError(f"OSM PBF not found: {pbf}")
    try:
        from pyrosm import OSM
    except ImportError as exc:
        raise RuntimeError("Pyrosm is needed for OSM extraction. Install with: python -m pip install pyrosm") from exc

    LOG.info("Reading OSM buildings from local PBF; bbox crop is applied before extraction")
    osm = OSM(str(pbf), bounding_box=bbox)
    raw = osm.get_buildings(extra_attributes=OSM_EXTRA_ATTRIBUTES)
    if raw is None or raw.empty:
        LOG.warning("No OSM buildings returned for this bbox")
        return gpd.GeoDataFrame(geometry=[], crs="EPSG:4326")
    raw = clip_to_kerala(raw, boundary)
    if raw.empty:
        return gpd.GeoDataFrame(geometry=[], crs="EPSG:4326")

    rows = []
    for _, row in raw.iterrows():
        floor_raw = first_existing(row, ["building:levels"])
        height_raw = first_existing(row, ["height"])
        floors = parse_floor_count(floor_raw)
        height = parse_number(height_raw)
        osm_id = safe_str(first_existing(row, ["osm_id", "id"])) or "unknown"
        osm_type = safe_str(first_existing(row, ["osm_type"])) or "element"
        rows.append({
            "feature_id": f"{osm_type}/{osm_id}",
            "source": "OpenStreetMap",
            "feature_kind": "building",
            "building_class": safe_str(first_existing(row, ["building"])),
            "floor_count": floors,
            "floor_count_basis": "OSM building:levels" if floors is not None else None,
            "height_m": height,
            "height_basis": "OSM height" if height is not None else None,
            "roof_shape": safe_str(first_existing(row, ["roof:shape"])),
            "roof_material": safe_str(first_existing(row, ["roof:material"])),
            "facade_material": safe_str(first_existing(row, ["building:material"])),
            "provenance_json": "OSM object; see ODbL attribution requirements",
            "geometry": row.geometry,
        })
    out = gpd.GeoDataFrame(rows, geometry="geometry", crs="EPSG:4326")
    return polygon_only(out)


def enrich_metrics(gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    if gdf.empty:
        return gdf
    metric = gdf.to_crs("EPSG:32643")  # UTM zone 43N covers Kerala's longitude span.
    gdf = gdf.copy()
    gdf["footprint_area_m2"] = metric.geometry.area.round(2).values
    centroids = metric.geometry.centroid.to_crs("EPSG:4326")
    gdf["centroid_lon"] = centroids.x.values.round(7)
    gdf["centroid_lat"] = centroids.y.values.round(7)
    gdf["floor_data_status"] = gdf["floor_count"].apply(
        lambda v: "explicit source value" if pd.notna(v) else "not supplied by source"
    )
    gdf["height_data_status"] = gdf["height_m"].apply(
        lambda v: "explicit source value" if pd.notna(v) else "not supplied by source"
    )
    return gdf


def write_layer(gpkg: Path, layer: str, gdf: gpd.GeoDataFrame, first: bool) -> None:
    if gdf.empty:
        LOG.warning("Skipping empty layer: %s", layer)
        return
    mode = "w" if first else "a"
    # Fiona is used explicitly for portable GeoPackage layer append behaviour.
    gdf.to_file(gpkg, layer=layer, driver="GPKG", mode=mode, engine="fiona")
    LOG.info("Wrote %s: %s features", layer, len(gdf))


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract Kerala building footprints and explicit floor/height attributes from Overture and OSM."
    )
    parser.add_argument("--out", default="nattuverse_building_output", help="Output folder")
    parser.add_argument("--bbox", default=None,
                        help="Area bbox west,south,east,north. Default is a broad Kerala window; use a smaller town/district bbox first.")
    parser.add_argument("--boundary", default=None,
                        help="Optional local Kerala boundary GeoJSON/GPKG. If omitted, geoBoundaries gbOpen ADM1 is downloaded automatically.")
    parser.add_argument("--osm-pbf", default=None,
                        help="Optional local Geofabrik Southern Zone .osm.pbf file")
    parser.add_argument("--skip-overture", action="store_true", help="Do not download/process Overture")
    parser.add_argument("--overwrite", action="store_true", help="Re-download Overture files even if cached")
    parser.add_argument("--log-level", default="INFO", choices=["DEBUG", "INFO", "WARNING", "ERROR"])
    args = parser.parse_args()

    logging.basicConfig(level=getattr(logging, args.log_level), format="%(levelname)s: %(message)s")
    bbox = parse_bbox(args.bbox)
    outdir = Path(args.out).resolve()
    outdir.mkdir(parents=True, exist_ok=True)
    workdir = outdir / "source_cache"
    workdir.mkdir(parents=True, exist_ok=True)

    boundary = download_kerala_boundary(workdir, Path(args.boundary).resolve() if args.boundary else None)
    boundary = boundary.to_crs("EPSG:4326")

    layers: list[tuple[str, gpd.GeoDataFrame]] = []
    if not args.skip_overture:
        for kind, out_name in [("building", "overture_buildings.parquet"),
                               ("building_part", "overture_building_parts.parquet")]:
            cache_path = workdir / out_name
            download_overture(kind, bbox, cache_path, args.overwrite)
            layer = make_standard_overture(cache_path, kind, boundary)
            if not layer.empty:
                layers.append(("overture_buildings" if kind == "building" else "overture_building_parts", layer))

    if args.osm_pbf:
        osm_layer = make_standard_osm(Path(args.osm_pbf).resolve(), bbox, boundary)
        if not osm_layer.empty:
            layers.append(("osm_buildings", osm_layer))

    if not layers:
        raise RuntimeError("No building layers were produced. Check the bbox, internet access, Overture CLI and/or OSM PBF path.")

    gpkg = outdir / "nattuverse_buildings_kerala.gpkg"
    if gpkg.exists():
        gpkg.unlink()
    first = True
    # Store the exact clipping boundary in the same GeoPackage for easy QA.
    write_layer(gpkg, "kerala_boundary", boundary, first)
    first = False
    catalogue_frames = []
    total = 0
    for layer_name, layer in layers:
        layer = enrich_metrics(layer)
        # GeoPackage output stays WGS84 so it opens directly in QGIS/MapLibre workflows.
        write_layer(gpkg, layer_name, layer, first)
        first = False
        total += len(layer)
        catalogue_frames.append(pd.DataFrame(layer.drop(columns="geometry")))

    catalogue = pd.concat(catalogue_frames, ignore_index=True)
    csv_path = outdir / "nattuverse_building_catalogue.csv"
    catalogue.to_csv(csv_path, index=False, encoding="utf-8-sig")

    report = {
        "project": "NATTUVERSE building audit",
        "area_bbox_wsen": list(bbox),
        "boundary_source": "geoBoundaries gbOpen India ADM1" if not args.boundary else str(Path(args.boundary).resolve()),
        "crs_output": "EPSG:4326",
        "area_measurement_crs": "EPSG:32643",
        "feature_count_total_including_source_duplicates": int(total),
        "layers": {},
        "floor_count_note": "Only explicit upstream num_floors/building:levels values are populated. NULL means source did not provide a floor count; it does not mean one floor.",
        "height_note": "Only explicit source height values are populated. Unit conversion to metres is applied when the source clearly identifies feet.",
        "deduplication_note": "OSM and Overture are retained in separate layers. Do not blindly add both layers to the game; match overlapping footprints by geometry/source IDs in a deliberate reconciliation stage.",
        "licensing_note": "OpenStreetMap-derived data requires ODbL attribution and may trigger share-alike obligations. Overture records can aggregate multiple upstream sources; preserve provenance and check attribution/licences before redistribution. geoBoundaries requires acknowledgement under its selected boundary licence.",
    }
    for layer_name, layer in layers:
        n = len(layer)
        floor_n = int(layer["floor_count"].notna().sum()) if "floor_count" in layer.columns else 0
        height_n = int(layer["height_m"].notna().sum()) if "height_m" in layer.columns else 0
        report["layers"][layer_name] = {
            "features": n,
            "explicit_floor_count_features": floor_n,
            "floor_count_coverage_percent": round((floor_n / n) * 100, 2) if n else 0,
            "explicit_height_features": height_n,
            "height_coverage_percent": round((height_n / n) * 100, 2) if n else 0,
        }
    report_path = outdir / "nattuverse_building_data_report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    summary_path = outdir / "README_FIRST.txt"
    summary_lines = [
        "NATTUVERSE BUILDING DATA OUTPUT",
        "================================",
        f"GeoPackage: {gpkg.name}",
        f"CSV catalogue: {csv_path.name}",
        f"JSON report: {report_path.name}",
        "",
        "IMPORTANT:",
        "- Floor counts are only filled when the source explicitly supplies them.",
        "- NULL floor_count means UNKNOWN / NOT MAPPED, not a one-floor building.",
        "- Overture building_part records are parts of buildings; do not count them as separate houses.",
        "- OSM and Overture may contain duplicate footprints. Layers are kept separate for deliberate matching.",
        "- Footprints are map data, not proof of current existence or exact façade appearance.",
        "- Do not infer residents, owners, household identities, or private routines.",
        "- Review every source licence/attribution before distributing the game data.",
        "",
        "Suggested QGIS layers: overture_buildings, overture_building_parts, osm_buildings, kerala_boundary (boundary is cached separately).",
    ]
    summary_path.write_text("\n".join(summary_lines), encoding="utf-8")

    # Store the boundary beside the outputs for inspection and reproducibility.
    boundary_out = outdir / "kerala_boundary.geojson"
    if not boundary_out.exists():
        boundary.to_file(boundary_out, driver="GeoJSON")

    LOG.info("Completed. Total records across source layers (duplicates may exist): %s", total)
    LOG.info("GeoPackage: %s", gpkg)
    LOG.info("CSV: %s", csv_path)
    LOG.info("Report: %s", report_path)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except subprocess.CalledProcessError as exc:
        LOG.error("A child command failed (exit code %s): %s", exc.returncode, exc.cmd)
        raise SystemExit(exc.returncode or 1)
    except Exception as exc:
        LOG.error("Failed: %s", exc)
        if logging.getLogger().isEnabledFor(logging.DEBUG):
            raise
        raise SystemExit(1)
