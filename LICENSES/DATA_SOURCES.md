# NATTUVERSE — Data Sources, Licences & Known Limitations

> Every geographic layer keeps its original source identifier, licence, and confidence level (`verified`, `mapped`, `inferred`, `procedural`, `unknown`). Never silently merge incompatible licences into one redistributed database.

## 1. OpenStreetMap (OSM) — Geofabrik Regional Extract
- **Role**: Roads, tracks, footpaths, railways, waterways, coastlines, mapped building footprints, shops, hospitals, fuel stations, hotels, restaurants, public offices, and tourist POIs.
- **Primary download**: `https://download.geofabrik.de/asia/india/southern-zone-latest.osm.pbf` (verify size & date before downloading; clip locally with Osmium to Kerala's real polygon).
- **Licence**: **ODbL (Open Database License)** — `https://www.openstreetmap.org/copyright`
- **Attribution**: `© OpenStreetMap contributors` (must remain visible in map UI and game credits).
- **Share-alike note**: Adapted OSM-derived databases distributed publicly must comply with ODbL share-alike terms.
- **Operational rule**: Do **not** bulk-download `tile.openstreetmap.org` tiles or overload public Overpass/Nominatim/OSRM endpoints.
- **Known limits**: Community-mapped coverage varies heavily by district and panchayat. Missing road widths, floor counts, rural houses, and live traffic are normal and must be marked `unknown` or `inferred` — never fabricated.

## 2. Kerala State GIS / KSDI / Official State Portals
- **Role**: State, 14 district, taluk, and local self-government boundaries; rivers, reservoirs, protected areas, and civic reference layers where publicly downloadable.
- **Portals**:
  - Kerala State GIS Portal: `https://stategisportal.nic.in/stategisportal/Home/State/32`
  - Kerala Spatial Data Infrastructure (KSDI): `https://ksdi.kerala.gov.in/`
  - Kerala Open Data Portal: `https://data.kerala.gov.in/`
- **Licence**: **Layer-specific** — inspect the exact download page, department, CRS, date, and reuse licence before bundling or redistributing. If terms are unclear, mark the layer unavailable and fall back to openly licensed alternatives.
- **Known limits**: Not every portal layer offers public downloads or clear redistribution licences.

## 3. Copernicus DEM GLO-30 (30m) — Broad Terrain
- **Role**: Broad hill, valley, Western Ghats, Idukki, Wayanad, and coastal-lowland relief.
- **Official starting point**: `https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM`
- **Licence**: Copernicus DEM Free & Open Access licence (check current terms & attribution at download time).
- **Critical data correction**: **GLO-30 is a Digital Surface Model (DSM)** — it includes vegetation canopy and buildings, **not** bare-earth ground only.
  - Use it for Kerala's broad mountain and valley relief.
  - Do **not** treat it as exact street-level road elevation, camber, culverts, or embankment heights.
  - It does **not** provide underwater Arabian Sea bathymetry (use a flat coastal water-level plane).
- **Alternative reference**: NASA SRTM (30m) where needed for cross-checking.

## 4. ESA WorldCover (10m) — Broad Land Cover
- **Role**: Broad placement masks for tree cover, cropland, built-up ground, grassland, wetlands, water, and bare/sandy coast.
- **Official starting point**: `https://esa-worldcover.org/en/data-access`
- **Licence**: **CC BY 4.0** (include ESA WorldCover consortium acknowledgement).
- **Critical data correction**: **10-metre pixels are NOT individual tree coordinates.**
  - It cannot pinpoint individual coconut palms, rubber trees, or tea bushes.
  - It cannot reliably separate paddy fields from every other cropland type.
  - Use regional vegetation rules and local references for species placement, and label placed trees `procedural`.

## 5. Overture Maps Foundation *(Optional Supplementary Layer)*
- **Role**: Supplementary buildings, places, addresses, transportation, and water themes where OSM coverage is sparse.
- **Official starting point**: `https://overturemaps.org/`
- **Critical licence correction**: **Licensing is NOT universally CC-BY or ODbL.** Overture prefers **CDLA-Permissive-2.0** where possible, and **source-specific licences apply per theme and record** (e.g., OSM-derived features carry ODbL). Check every theme's exact manifest terms before bundling.
- **Storage rule**: Keep Overture layers separate from OSM until deduplication and licence compatibility are checked.

## 6. Google Open Buildings v3 *(Optional Supplementary Footprints)*
- **Role**: AI-detected roof footprints to fill missing rural Kerala residential footprints.
- **Official starting point**: `https://sites.research.google/gr/open-buildings/`
- **Critical data & licence correction**:
  - Contains **AI-detected building footprints only**. It does **not** tell you whether a footprint is a shop, luxury villa, hospital, temple, or traditional Kerala house.
  - Published licensing includes **CC BY 4.0 and ODbL** (verify dataset release terms & attribution before redistribution).
  - Never label an Open Buildings footprint as an exact real private home's architecture; mark appearance `procedural` / reconstructed.

## 7. Prohibited Sources
- **Google Maps** (tiles, Street View, satellite imagery, Photorealistic 3D Tiles, or scraped business listings) are **strictly excluded** from NATTUVERSE databases and 3D assets.
