<#
.SYNOPSIS
  NATTUVERSE Phase 2 Prep — Build 5 Separate Kerala PMTiles Archives Locally
.DESCRIPTION
  Builds independent PMTiles archives so layers update and load separately while
  preserving licence separation:
    - data/tiles/kerala_roads.pmtiles
    - data/tiles/kerala_buildings.pmtiles
    - data/tiles/kerala_poi.pmtiles
    - data/tiles/kerala_water.pmtiles
    - data/tiles/kerala_boundaries.pmtiles

  Requires `tippecanoe` (WSL2 / Linux / macOS) OR `planetiler` (Java).
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File tools/tile-build/build_pmtiles.ps1
#>
param(
  [string]$DataRoot = "data",
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$tilesDir = "$DataRoot/tiles"
New-Item -ItemType Directory -Path $tilesDir -Force | Out-Null

$hasTippecanoe = [bool](Get-Command tippecanoe -ErrorAction SilentlyContinue)
$hasWsl = [bool](Get-Command wsl.exe -ErrorAction SilentlyContinue)

$archives = @(
  @{ Name = "kerala_roads";      Input = "$DataRoot/roads/kerala_roads.geojson";           MinZ = 6;  MaxZ = 15; Extra = "--coalesce-densest-as-needed" },
  @{ Name = "kerala_buildings";  Input = "$DataRoot/buildings/kerala_buildings.geojson";   MinZ = 12; MaxZ = 15; Extra = "--drop-densest-as-needed" },
  @{ Name = "kerala_poi";        Input = "$DataRoot/poi/kerala_poi.geojson";               MinZ = 8;  MaxZ = 15; Extra = "--drop-densest-as-needed" },
  @{ Name = "kerala_water";      Input = "$DataRoot/water/kerala_water.geojson";           MinZ = 6;  MaxZ = 14; Extra = "--coalesce-densest-as-needed" },
  @{ Name = "kerala_boundaries"; Input = "$DataRoot/boundaries/kerala_districts.geojson";  MinZ = 5;  MaxZ = 12; Extra = "--no-feature-limit" }
)

Write-Host "=== NATTUVERSE — 5 Separate PMTiles Archive Builder ===" -ForegroundColor Green
if (-not $hasTippecanoe) {
  Write-Host "tippecanoe not found directly on Windows PATH." -ForegroundColor Yellow
  Write-Host "Recommended free option on Windows: run inside WSL2 Ubuntu (sudo apt-get install tippecanoe),"
  Write-Host "OR use Planetiler (Java) for full PBF -> PMTiles generation."
  if ($hasWsl) {
    Write-Host "WSL2 detected. You can run the generated commands inside WSL." -ForegroundColor Cyan
  }
}

foreach ($a in $archives) {
  $out = "$tilesDir/$($a.Name).pmtiles"
  $cmd = "tippecanoe -o $out -l $($a.Name) -Z $($a.MinZ) -z $($a.MaxZ) --extend-zooms-if-still-dropping $($a.Extra) --force $($a.Input)"
  if ($DryRun -or -not $hasTippecanoe) {
    Write-Host "[plan] $cmd"
  } elseif (-not (Test-Path $a.Input)) {
    Write-Warning "Skipping $($a.Name): missing input $($a.Input)"
  } else {
    Write-Host "Building $out..." -ForegroundColor Cyan
    Invoke-Expression $cmd
  }
}

Write-Host ""
Write-Host "Serve locally with HTTP Range requests (free local tool):"
Write-Host "  pmtiles serve $tilesDir --port=8080"
Write-Host "Attribution required on MapLibre viewer: © OpenStreetMap contributors (ODbL)"
