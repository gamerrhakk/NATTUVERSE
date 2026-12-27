<#
.SYNOPSIS
  NATTUVERSE Phase 1 — Zero-Cost Open Geospatial Downloader (Windows PowerShell)
.DESCRIPTION
  Checks free disk space, displays estimated file sizes, and downloads the
  Geofabrik Southern India OpenStreetMap PBF extract (ODbL) using resumable curl.exe.
  NEVER calls Google Maps APIs or any billing-required service.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/download/download_kerala_sources.ps1
  powershell -ExecutionPolicy Bypass -File tools/download/download_kerala_sources.ps1 -CheckOnly
#>
param(
  [switch]$CheckOnly,
  [string]$DataRoot = "data"
)

$ErrorActionPreference = "Stop"

$dirs = @(
  "$DataRoot/raw",
  "$DataRoot/boundaries",
  "$DataRoot/roads",
  "$DataRoot/buildings",
  "$DataRoot/poi",
  "$DataRoot/water",
  "$DataRoot/landcover",
  "$DataRoot/elevation",
  "$DataRoot/processed",
  "$DataRoot/tiles"
)

foreach ($d in $dirs) {
  if (-not (Test-Path $d)) {
    New-Item -ItemType Directory -Path $d -Force | Out-Null
  }
}

Write-Host "=== NATTUVERSE Phase 1 — Zero-Cost Source Download ===" -ForegroundColor Green
Write-Host "Policy: Rs.0 required API/subscription cost. No Google Maps data." -ForegroundColor Yellow

# Check free disk space on current drive
$driveLetter = (Get-Location).Drive.Name
$psDrive = Get-PSDrive -Name $driveLetter
$freeGb = [math]::Round($psDrive.Free / 1GB, 2)
Write-Host ("Free disk space on {0}: {1} GB (recommended >= 6.0 GB)" -f $driveLetter, $freeGb)
if ($freeGb -lt 4.0) {
  Write-Warning "Low free disk space (< 4 GB). Free up space before clipping full Kerala PBF."
}

$osmUrl = "https://download.geofabrik.de/asia/india/southern-zone-latest.osm.pbf"
$osmOut = "$DataRoot/raw/southern-zone-latest.osm.pbf"

Write-Host ""
Write-Host "Planned Phase 1 Primary Download:"
Write-Host "  Source : OpenStreetMap Southern India (Geofabrik, ODbL 1.0)"
Write-Host "  URL    : $osmUrl"
Write-Host "  Est.   : ~380 - 480 MB download | ~1.0 - 1.5 GB processed layers"
Write-Host "  Target : $osmOut"
Write-Host ""
Write-Host "Manual Verification Required for Boundaries (DO NOT use a bounding rectangle!):"
Write-Host "  Place verified Kerala state & 14 district polygons (EPSG:4326 GeoJSON) at:"
Write-Host "    - $DataRoot/boundaries/kerala_state.geojson"
Write-Host "    - $DataRoot/boundaries/kerala_districts.geojson"
Write-Host "  Official portals to verify licence & download terms first:"
Write-Host "    - Kerala State GIS : https://stategisportal.nic.in/stategisportal/Home/State/32"
Write-Host "    - KSDI Portal      : https://ksdi.kerala.gov.in/"
Write-Host "    - Kerala Data      : https://data.kerala.gov.in/"
Write-Host ""
Write-Host "Optional Later-Phase Open Sources (NOT downloaded here):"
Write-Host "  - Copernicus DEM GLO-30 (30m DSM, NOT bare-earth): https://dataspace.copernicus.eu/"
Write-Host "  - ESA WorldCover 10m (broad land cover, CC BY 4.0): https://esa-worldcover.org/en/data-access"
Write-Host "  - Overture Maps (CDLA-Permissive-2.0 preferred; source-specific terms): https://overturemaps.org/"
Write-Host "  - Google Open Buildings v3 (AI roof footprints only; CC BY 4.0 / ODbL): https://sites.research.google/gr/open-buildings/"
Write-Host ""

if ($CheckOnly) {
  Write-Host "CheckOnly mode enabled — no files downloaded." -ForegroundColor Cyan
  exit 0
}

if (-not (Get-Command curl.exe -ErrorAction SilentlyContinue)) {
  throw "curl.exe not found. Windows 10/11 includes curl.exe by default."
}

Write-Host "Starting resumable download of southern-zone-latest.osm.pbf..." -ForegroundColor Cyan
& curl.exe -L -C - --retry 4 --retry-delay 5 -o $osmOut $osmUrl
if ($LASTEXITCODE -ne 0) {
  throw "Download failed (exit $LASTEXITCODE). Re-run this script to resume automatically."
}

$fileSizeMb = [math]::Round((Get-Item $osmOut).Length / 1MB, 1)
$stamp = (Get-Date).ToString("yyyy-MM-dd")
$meta = @{
  source_id = "osm-geofabrik-south-india"
  source_url = $osmUrl
  local_file = $osmOut
  download_date = $stamp
  size_mb = $fileSizeMb
  licence = "ODbL 1.0"
  attribution = "© OpenStreetMap contributors"
} | ConvertTo-Json -Depth 3

Set-Content -Path "$DataRoot/raw/southern-zone-latest.meta.json" -Value $meta -Encoding UTF8
Write-Host "Completed: $osmOut ($fileSizeMb MB). Metadata saved." -ForegroundColor Green
Write-Host "Next step: run python tools/extract/extract_kerala_layers.py" -ForegroundColor Cyan
