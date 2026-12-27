#!/usr/bin/env python3
"""
NATTUVERSE Phase 1 — Geographic, Provenance & Coverage Validator
---------------------------------------------------------------
Checks:
  1. Source manifest (`data/source_manifest.json`) completeness and zero Google Maps extraction.
  2. Polygon coordinate axis sanity (WGS84 [lon, lat] inside Kerala region — never swapped).
  3. Metric area estimate via equal-area/local UTM Zone 43N approximation vs 38,863 km² reference.
  4. Duplicate feature ID detection on extracted GeoJSON layers.
  5. Missing-data & confidence breakdown report written to `data/processed/phase1_coverage_report.json`.

Usage:
  python tools/validate/validate_phase1.py
"""

import json
import math
import sys
from pathlib import Path

KERALA_REF_AREA_KM2 = 38863.0
LON_MIN, LON_MAX = 74.5, 77.8
LAT_MIN, LAT_MAX = 8.0, 13.1
FORBIDDEN_TERMS = ("maps.google", "googleapis.com/maps", "streetview", "photorealistic 3d tiles")


def ring_area_km2(ring: list[list[float]]) -> float:
    """Fast local metric planar shoelace area estimate around Kerala center (10.45°N)."""
    if len(ring) < 3:
        return 0.0
    km_per_lat = 110.574
    km_per_lon = 111.320 * math.cos(math.radians(10.45))
    area = 0.0
    for i in range(len(ring) - 1):
        x1, y1 = ring[i][0] * km_per_lon, ring[i][1] * km_per_lat
        x2, y2 = ring[i + 1][0] * km_per_lon, ring[i + 1][1] * km_per_lat
        area += x1 * y2 - x2 * y1
    return abs(area) * 0.5


def validate_manifest(manifest_path: Path) -> dict:
    if not manifest_path.exists():
        return {"ok": False, "error": f"Missing {manifest_path}", "entries": 0, "issues": ["manifest_missing"]}
    entries = json.loads(manifest_path.read_text(encoding="utf-8"))
    issues = []
    required_keys = {
        "source_id",
        "source_name",
        "source_url",
        "licence",
        "attribution_text",
        "coordinate_reference_system",
    }
    for entry in entries:
        missing = [k for k in required_keys if not entry.get(k)]
        if missing:
            issues.append(f"{entry.get('source_id', 'unknown')}: missing {missing}")
        blob = json.dumps(entry).lower()
        for term in FORBIDDEN_TERMS:
            if term in blob:
                issues.append(f"{entry.get('source_id')}: forbidden term '{term}'")
    return {"ok": len(issues) == 0, "entries": len(entries), "issues": issues}


def inspect_geojson_layer(path: Path, expected_polygon: bool = False) -> dict:
    if not path.exists():
        return {"present": False, "path": str(path), "feature_count": 0, "status": "missing"}
    data = json.loads(path.read_text(encoding="utf-8"))
    features = data.get("features", [])
    seen_ids = set()
    duplicates = 0
    axis_swaps = 0
    area_km2 = 0.0
    missing_confidence = 0

    for feat in features:
        props = feat.get("properties") or {}
        fid = feat.get("id") or props.get("osm_id") or props.get("id")
        if fid is not None:
            if fid in seen_ids:
                duplicates += 1
            seen_ids.add(fid)
        if not props.get("confidence"):
            missing_confidence += 1

        geom = feat.get("geometry") or {}
        gtype = geom.get("type")
        coords = geom.get("coordinates")
        sample = None
        if gtype == "Point" and isinstance(coords, list) and len(coords) >= 2:
            sample = coords
        elif gtype == "LineString" and coords:
            sample = coords[0]
        elif gtype == "Polygon" and coords and coords[0]:
            sample = coords[0][0]
            if expected_polygon:
                area_km2 += ring_area_km2(coords[0])
        elif gtype == "MultiPolygon" and coords and coords[0] and coords[0][0]:
            sample = coords[0][0][0]
            if expected_polygon:
                for poly in coords:
                    if poly and poly[0]:
                        area_km2 += ring_area_km2(poly[0])

        if sample and (not (LON_MIN <= sample[0] <= LON_MAX) or not (LAT_MIN <= sample[1] <= LAT_MAX)):
            axis_swaps += 1

    return {
        "present": True,
        "path": str(path),
        "feature_count": len(features),
        "duplicate_ids": duplicates,
        "out_of_bounds_or_axis_swapped": axis_swaps,
        "missing_confidence_tags": missing_confidence,
        "estimated_area_km2": round(area_km2, 1) if expected_polygon else None,
        "status": "ok" if axis_swaps == 0 and duplicates == 0 else "warnings",
    }


def main() -> int:
    data_root = Path("data")
    manifest_report = validate_manifest(data_root / "source_manifest.json")

    layers = {
        "state_boundary": inspect_geojson_layer(data_root / "boundaries" / "kerala_state.geojson", expected_polygon=True),
        "district_boundaries": inspect_geojson_layer(data_root / "boundaries" / "kerala_districts.geojson", expected_polygon=True),
        "roads": inspect_geojson_layer(data_root / "roads" / "kerala_roads.geojson"),
        "buildings": inspect_geojson_layer(data_root / "buildings" / "kerala_buildings.geojson"),
        "railways": inspect_geojson_layer(data_root / "roads" / "kerala_railways.geojson"),
        "water": inspect_geojson_layer(data_root / "water" / "kerala_water.geojson"),
        "poi": inspect_geojson_layer(data_root / "poi" / "kerala_poi.geojson"),
    }

    missing_data = [name for name, info in layers.items() if not info["present"]]
    report = {
        "phase": "Phase 1 — Kerala Geographic Foundation",
        "reference_area_km2": KERALA_REF_AREA_KM2,
        "metric_crs": "EPSG:32643",
        "zero_cost_manifest": manifest_report,
        "layers": layers,
        "missing_layers": missing_data,
        "known_limitations": [
            "OSM is community-mapped and incomplete for rural houses, road widths, and interior details.",
            "No live traffic feed is included; simulated traffic uses road class and locality profiles.",
            "Copernicus GLO-30 is a 30m DSM (vegetation + buildings), not bare-earth road-level elevation.",
            "ESA WorldCover 10m cannot locate individual coconut trees or distinguish all paddy fields.",
            "Google Open Buildings v3 provides AI roof footprints only (no shop/house/hospital subtype).",
        ],
    }

    out_path = data_root / "processed" / "phase1_coverage_report.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"Wrote coverage report: {out_path}")
    print(f"Manifest OK: {manifest_report['ok']} ({manifest_report['entries']} sources)")
    print(f"Missing local GIS layers: {missing_data or 'None'}")
    return 0 if manifest_report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
