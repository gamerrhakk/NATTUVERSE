@echo off
setlocal
if "%~1"=="" (
  echo Usage: run_windows.bat "C:\path\to\southern-zone-latest.osm.pbf" [west,south,east,north]
  echo Example test area: run_windows.bat "D:\maps\southern-zone-latest.osm.pbf" 76.20,10.00,76.45,10.25
  exit /b 2
)
set OSM_FILE=%~1
if "%~2"=="" (
  python nattuverse_building_audit.py --osm-pbf "%OSM_FILE%"
) else (
  python nattuverse_building_audit.py --osm-pbf "%OSM_FILE%" --bbox "%~2"
)
endlocal
