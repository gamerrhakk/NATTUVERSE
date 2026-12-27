// 100% Free-First MapLibre GL JS + OpenFreeMap (OSM 3D Buildings) + Kerala State GIS View
// Zero API keys required. Renders live OpenFreeMap vector tiles + 3D buildings over Kerala,
// overlaid with verified OSM 14-district GIS borders, NH/SH/Shortcut/Village roads,
// and offline Dijkstra routing — with automatic fallback to local Kerala GeoJSON if offline.
import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { KERALA_DISTRICTS } from '../data/districts';
import { KERALA_OUTLINE_WGS84, PlaceRecord, getPlaceById } from '../data/gazetteer';
import {
  KERALA_DISTRICT_BOUNDARIES,
  KERALA_ROAD_LINKS,
  KeralaRoadClass,
  ROAD_CLASS_META,
  findKeralaRoadRoute,
} from '../data/keralaRoadNetwork';
import { LanguageCode } from '../data/missions';
import { Box, Layers, MapPin, RotateCcw, Route } from 'lucide-react';

export interface RouteStepSummary {
  instruction: string;
  distanceText: string;
  durationText: string;
  roadClass?: KeralaRoadClass;
  roadCode?: string;
}

export interface LiveRouteResult {
  distanceKm: number;
  distanceText: string;
  durationText: string;
  steps: RouteStepSummary[];
  source: 'osrm_osm' | 'kerala_graph';
}

export interface KeralaOSMMapViewProps {
  language: LanguageCode;
  places: PlaceRecord[];
  originPlace: PlaceRecord;
  destinationPlace: PlaceRecord;
  activePlaceId: string;
  routePreference: 'fastest' | 'shortcut';
  onSelectPlace: (placeId: string) => void;
  onDriveCoordinates?: (lat: number, lon: number, label?: string) => void;
  onRouteComputed?: (result: LiveRouteResult | null) => void;
}

const OPENFREEMAP_LIBERTY_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

const OFFLINE_VECTOR_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  name: 'Kerala Offline Atlas',
  sources: {},
  layers: [
    {
      id: 'offline-ocean-bg',
      type: 'background',
      paint: {
        'background-color': '#0b2229',
      },
    },
  ],
};

function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km <= 0) return '0 km';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

function formatDurationMin(totalMin: number): string {
  if (!Number.isFinite(totalMin) || totalMin <= 0) return '—';
  const rounded = Math.max(1, Math.round(totalMin));
  if (rounded < 60) return `${rounded} min`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

interface GeoFeature {
  type: 'Feature';
  properties: Record<string, string | number | boolean | null>;
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'LineString'; coordinates: number[][] }
    | { type: 'Point'; coordinates: number[] };
}

interface GeoFeatureCollection {
  type: 'FeatureCollection';
  features: GeoFeature[];
}

function buildFallbackDistrictGeoJson(): GeoFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: KERALA_DISTRICT_BOUNDARIES.map((b) => {
      const d = KERALA_DISTRICTS.find((x) => x.id === b.districtId);
      return {
        type: 'Feature',
        properties: {
          districtId: b.districtId,
          name: d?.name ?? b.name,
          name_ml: d?.nameMl ?? '',
          color: b.color,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [b.ring.map(([lat, lon]) => [lon, lat])],
        },
      };
    }),
  };
}

function buildFallbackStateGeoJson(): GeoFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { name: 'Kerala' },
        geometry: {
          type: 'Polygon',
          coordinates: [KERALA_OUTLINE_WGS84.map(([lat, lon]) => [lon, lat])],
        },
      },
    ],
  };
}

function buildRoadsGeoJson(): GeoFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: KERALA_ROAD_LINKS.map((link) => {
      const a = getPlaceById(link.fromId);
      const b = getPlaceById(link.toId);
      const pts: [number, number][] = [[a.lat, a.lon], ...(link.via ?? []), [b.lat, b.lon]];
      return {
        type: 'Feature',
        properties: {
          id: link.id,
          code: link.code,
          name: link.name,
          roadClass: link.roadClass,
        },
        geometry: {
          type: 'LineString',
          coordinates: pts.map(([lat, lon]) => [lon, lat]),
        },
      };
    }),
  };
}

export function KeralaOSMMapView({
  language,
  places,
  originPlace,
  destinationPlace,
  activePlaceId,
  routePreference,
  onSelectPlace,
  onDriveCoordinates,
  onRouteComputed,
}: KeralaOSMMapViewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const overlaysReadyRef = useRef(false);
  const districtDataRef = useRef<GeoFeatureCollection>(buildFallbackDistrictGeoJson());
  const stateDataRef = useRef<GeoFeatureCollection>(buildFallbackStateGeoJson());

  const onSelectRef = useRef(onSelectPlace);
  const onDriveCoordRef = useRef(onDriveCoordinates);
  const onComputedRef = useRef(onRouteComputed);

  const [showBoundaries, setShowBoundaries] = useState(false);
  const [is3D, setIs3D] = useState(true);
  const [mapSourceMode, setMapSourceMode] = useState<'openfreemap' | 'offline'>('openfreemap');
  const [visibleClasses, setVisibleClasses] = useState<Record<KeralaRoadClass, boolean>>({
    nh: true,
    sh: true,
    shortcut: true,
    village: true,
  });
  const [routeBadge, setRouteBadge] = useState<'idle' | 'graph'>('idle');

  const showBoundariesRef = useRef(showBoundaries);
  const visibleClassesRef = useRef(visibleClasses);
  const placesGeoJson = useMemo<GeoFeatureCollection>(() => {
    return {
      type: 'FeatureCollection',
      features: places.map((p) => {
        const isOrigin = p.place_id === originPlace.place_id;
        const isDest = p.place_id === destinationPlace.place_id;
        const isActive = p.place_id === activePlaceId;
        const role = isOrigin ? 'origin' : isDest ? 'dest' : isActive ? 'active' : 'normal';
        return {
          type: 'Feature',
          properties: {
            place_id: p.place_id,
            label: language === 'ml' ? p.name_ml : p.name_en,
            districtId: p.districtId,
            elevationM: p.elevationM,
            role,
          },
          geometry: {
            type: 'Point',
            coordinates: [p.lon, p.lat],
          },
        };
      }),
    };
  }, [places, originPlace.place_id, destinationPlace.place_id, activePlaceId, language]);
  const placesDataRef = useRef<GeoFeatureCollection>(placesGeoJson);
  const routeGeoJsonRef = useRef<GeoFeatureCollection>({ type: 'FeatureCollection', features: [] });

  useEffect(() => {
    onSelectRef.current = onSelectPlace;
    onDriveCoordRef.current = onDriveCoordinates;
    onComputedRef.current = onRouteComputed;
    showBoundariesRef.current = showBoundaries;
    visibleClassesRef.current = visibleClasses;
    placesDataRef.current = placesGeoJson;
  });

  // Load local simplified OSM GeoJSON boundaries once for instant crisp borders
  useEffect(() => {
    let active = true;
    fetch('/tiles/kerala_districts.geojson')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.features?.length) return;
        districtDataRef.current = data;
        const map = mapRef.current;
        const src = map?.getSource('kerala-districts') as maplibregl.GeoJSONSource | undefined;
        src?.setData(data);
      })
      .catch(() => {});

    fetch('/tiles/kerala_state.geojson')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.features?.length) return;
        stateDataRef.current = data;
        const map = mapRef.current;
        const src = map?.getSource('kerala-state') as maplibregl.GeoJSONSource | undefined;
        src?.setData(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Initialize MapLibre GL JS + OpenFreeMap once
  useEffect(() => {
    if (!hostRef.current || mapRef.current) return;

    let disposed = false;
    let fallbackTriggered = false;

    if (typeof window !== 'undefined' && typeof maplibregl.setWorkerUrl === 'function') {
      maplibregl.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.mjs`);
    }

    const map = new maplibregl.Map({
      container: hostRef.current,
      style: OPENFREEMAP_LIBERTY_STYLE,
      center: [76.34, 10.22],
      zoom: 7.4,
      minZoom: 6.2,
      maxZoom: 18,
      pitch: 42,
      bearing: -8,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    const syncOverlays = (offlineLandmass: boolean) => {
      if (disposed || !map.getStyle()) return;

      if (!map.getSource('kerala-state')) {
        map.addSource('kerala-state', {
          type: 'geojson',
          data: stateDataRef.current as never,
        });
      }
      if (!map.getLayer('kerala-state-fill')) {
        map.addLayer({
          id: 'kerala-state-fill',
          type: 'fill',
          source: 'kerala-state',
          paint: {
            'fill-color': '#183829',
            'fill-opacity': offlineLandmass ? 0.92 : 0.08,
          },
        });
      }
      if (!map.getLayer('kerala-state-line')) {
        map.addLayer({
          id: 'kerala-state-line',
          type: 'line',
          source: 'kerala-state',
          paint: {
            'line-color': '#38ba8f',
            'line-width': 2.2,
            'line-opacity': 0.9,
          },
        });
      }

      // Free public AWS Terrarium DEM 3D terrain relief (zero API key)
      if (!offlineLandmass && !map.getSource('kerala-dem')) {
        try {
          map.addSource('kerala-dem', {
            type: 'raster-dem',
            tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
            tileSize: 256,
            encoding: 'terrarium',
            maxzoom: 13,
          });
          map.setTerrain({ source: 'kerala-dem', exaggeration: 1.45 });
        } catch {
          // Graceful fallback if terrain unsupported in restricted WebGL context
        }
      }

      if (!map.getSource('kerala-districts')) {
        map.addSource('kerala-districts', {
          type: 'geojson',
          data: districtDataRef.current as never,
        });
      }
      if (!map.getLayer('kerala-districts-fill')) {
        map.addLayer({
          id: 'kerala-districts-fill',
          type: 'fill',
          source: 'kerala-districts',
          layout: {
            visibility: showBoundariesRef.current ? 'visible' : 'none',
          },
          paint: {
            'fill-color': ['coalesce', ['get', 'color'], '#38ba8f'],
            'fill-opacity': offlineLandmass ? 0.24 : 0.14,
          },
        });
      }
      if (!map.getLayer('kerala-districts-line')) {
        map.addLayer({
          id: 'kerala-districts-line',
          type: 'line',
          source: 'kerala-districts',
          layout: {
            visibility: showBoundariesRef.current ? 'visible' : 'none',
          },
          paint: {
            'line-color': ['coalesce', ['get', 'color'], '#38ba8f'],
            'line-width': 1.8,
            'line-opacity': 0.9,
          },
        });
      }

      if (!map.getSource('kerala-roads')) {
        map.addSource('kerala-roads', {
          type: 'geojson',
          data: buildRoadsGeoJson() as never,
        });
      }

      const roadConfigs: { id: string; cls: KeralaRoadClass; width: number; dash?: number[] }[] = [
        { id: 'kerala-roads-village', cls: 'village', width: 1.8, dash: [2, 2] },
        { id: 'kerala-roads-shortcut', cls: 'shortcut', width: 2.2, dash: [4, 2] },
        { id: 'kerala-roads-sh', cls: 'sh', width: 2.6 },
        { id: 'kerala-roads-nh', cls: 'nh', width: 3.4 },
      ];
      for (const rc of roadConfigs) {
        if (!map.getLayer(rc.id)) {
          map.addLayer({
            id: rc.id,
            type: 'line',
            source: 'kerala-roads',
            filter: ['==', ['get', 'roadClass'], rc.cls],
            layout: {
              'line-cap': 'round',
              'line-join': 'round',
              visibility: visibleClassesRef.current[rc.cls] ? 'visible' : 'none',
            },
            paint: {
              'line-color': ROAD_CLASS_META[rc.cls].color,
              'line-width': rc.width,
              'line-opacity': 0.9,
              ...(rc.dash ? { 'line-dasharray': rc.dash } : {}),
            },
          });
        }
      }

      if (!map.getSource('kerala-route')) {
        map.addSource('kerala-route', {
          type: 'geojson',
          data: routeGeoJsonRef.current as never,
        });
      }
      if (!map.getLayer('kerala-route-casing')) {
        map.addLayer({
          id: 'kerala-route-casing',
          type: 'line',
          source: 'kerala-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#0b1814', 'line-width': 8, 'line-opacity': 0.78 },
        });
      }
      if (!map.getLayer('kerala-route-line')) {
        map.addLayer({
          id: 'kerala-route-line',
          type: 'line',
          source: 'kerala-route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#f4c95d', 'line-width': 4.4, 'line-opacity': 0.98 },
        });
      }

      if (!map.getSource('kerala-places')) {
        map.addSource('kerala-places', {
          type: 'geojson',
          data: placesDataRef.current as never,
        });
      }
      if (!map.getLayer('kerala-places-circle')) {
        map.addLayer({
          id: 'kerala-places-circle',
          type: 'circle',
          source: 'kerala-places',
          paint: {
            'circle-radius': [
              'match',
              ['get', 'role'],
              'origin',
              8,
              'dest',
              8,
              'active',
              6.5,
              4.4,
            ],
            'circle-color': [
              'match',
              ['get', 'role'],
              'origin',
              '#2ea87e',
              'dest',
              '#f4c95d',
              'active',
              '#38bdf8',
              '#1b4d3e',
            ],
            'circle-stroke-color': '#081410',
            'circle-stroke-width': ['match', ['get', 'role'], 'origin', 2.2, 'dest', 2.2, 1.2],
          },
        });
      }

      overlaysReadyRef.current = true;
    };

    const switchToOffline = () => {
      if (disposed || fallbackTriggered) return;
      fallbackTriggered = true;
      overlaysReadyRef.current = false;
      setMapSourceMode('offline');
      map.setStyle(OFFLINE_VECTOR_STYLE);
    };

    const styleTimeout = window.setTimeout(() => {
      if (!overlaysReadyRef.current && !disposed) {
        switchToOffline();
      }
    }, 6000);

    map.on('style.load', () => {
      window.clearTimeout(styleTimeout);
      syncOverlays(fallbackTriggered);
      const activeFeatures = routeGeoJsonRef.current.features;
      if (activeFeatures.length > 0 && activeFeatures[0].geometry.type === 'LineString') {
        const coords = activeFeatures[0].geometry.coordinates as [number, number][];
        if (coords.length >= 2) {
          const bounds = coords.reduce(
            (b, c) => b.extend(c),
            new maplibregl.LngLatBounds(coords[0], coords[0])
          );
          map.fitBounds(bounds, { padding: 48, maxZoom: 12, duration: 400 });
        }
      }
    });

    map.on('load', () => {
      window.clearTimeout(styleTimeout);
      if (!overlaysReadyRef.current) {
        syncOverlays(fallbackTriggered);
      }
    });

    map.on('load', () => {
      window.clearTimeout(styleTimeout);
      if (!overlaysReadyRef.current) {
        syncOverlays(fallbackTriggered);
      }
    });

    map.on('error', (ev: maplibregl.ErrorEvent) => {
      // Only fall back cleanly if the remote OpenFreeMap style itself failed before loading
      const errMsg = String(ev?.error?.message ?? '');
      if (!overlaysReadyRef.current && errMsg && !fallbackTriggered) {
        switchToOffline();
      }
    });

    map.on('click', 'kerala-places-circle', (e: maplibregl.MapLayerMouseEvent) => {
      const feat = e.features?.[0];
      const placeId = feat?.properties?.place_id as string | undefined;
      if (placeId) {
        onSelectRef.current(placeId);
      }
    });

    map.on('click', 'kerala-districts-fill', (e: maplibregl.MapLayerMouseEvent) => {
      // Avoid overriding click directly on a place marker
      const hitPlace = map.queryRenderedFeatures(e.point, { layers: ['kerala-places-circle'] });
      if (hitPlace.length > 0) return;
      const distId = e.features?.[0]?.properties?.districtId as string | undefined;
      const d = KERALA_DISTRICTS.find((x) => x.id === distId);
      if (!d) return;

      popupRef.current?.remove();
      const lat = e.lngLat.lat;
      const lon = e.lngLat.lng;
      const container = document.createElement('div');
      container.style.cssText = 'color:#101c18;font-size:12px;line-height:1.4;';
      container.innerHTML = `
        <strong>${d.name} (${d.nameMl})</strong><br/>
        <span>HQ: ${d.hq} · ${d.areaKm2.toLocaleString()} km²</span><br/>
        <span><strong>Railway:</strong> ${d.hasRailway ? d.railheadNote : 'No rail line (Highlands)'}</span><br/>
        <span><strong>Coast:</strong> ${d.hasSeaCoast ? 'Arabian Sea Coast' : 'Inland / No sea beach'}</span><br/>
        <span><strong>Trees:</strong> ${d.dominantTrees.join(', ')}</span><br/>
        <span style="color:#466058;font-size:10px;">${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E</span>
      `;
      if (onDriveCoordRef.current) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Drive This Spot in 3D';
        btn.style.cssText =
          'margin-top:6px;width:100%;padding:5px 8px;border-radius:4px;border:none;background:#184e3b;color:#f4ece0;font-weight:700;font-size:11px;cursor:pointer;';
        btn.onclick = () => {
          popupRef.current?.remove();
          onDriveCoordRef.current?.(lat, lon, `${d.name} (${lat.toFixed(3)}°N)`);
        };
        container.appendChild(btn);
      }
      popupRef.current = new maplibregl.Popup({ closeButton: true, maxWidth: '280px' })
        .setLngLat(e.lngLat)
        .setDOMContent(container)
        .addTo(map);
    });

    map.on('mouseenter', 'kerala-places-circle', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'kerala-places-circle', () => {
      map.getCanvas().style.cursor = '';
    });

    mapRef.current = map;
    const resizeTimer = window.setTimeout(() => map.resize(), 140);

    return () => {
      disposed = true;
      window.clearTimeout(styleTimeout);
      window.clearTimeout(resizeTimer);
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
      overlaysReadyRef.current = false;
    };
  }, []);

  // Sync 2D/3D pitch toggle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      pitch: is3D ? 48 : 0,
      bearing: is3D ? -10 : 0,
      duration: 500,
    });
  }, [is3D]);

  // Sync 14-District GIS visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !overlaysReadyRef.current) return;
    const vis = showBoundaries ? 'visible' : 'none';
    if (map.getLayer('kerala-districts-fill')) map.setLayoutProperty('kerala-districts-fill', 'visibility', vis);
    if (map.getLayer('kerala-districts-line')) map.setLayoutProperty('kerala-districts-line', 'visibility', vis);
  }, [showBoundaries]);

  // Sync Road Class layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !overlaysReadyRef.current) return;
    (['nh', 'sh', 'shortcut', 'village'] as KeralaRoadClass[]).forEach((cls) => {
      const layerId = `kerala-roads-${cls}`;
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visibleClasses[cls] ? 'visible' : 'none');
      }
    });
  }, [visibleClasses]);

  // Sync places source data when origin/dest/language changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !overlaysReadyRef.current) return;
    const src = map.getSource('kerala-places') as maplibregl.GeoJSONSource | undefined;
    src?.setData(placesGeoJson as never);
  }, [placesGeoJson]);

  // Compute route using built-in Kerala Road Graph Dijkstra router
  const originId = originPlace.place_id;
  const destId = destinationPlace.place_id;

  useEffect(() => {
    const map = mapRef.current;
    if (originId === destId) {
      routeGeoJsonRef.current = { type: 'FeatureCollection', features: [] };
      const src = map?.getSource('kerala-route') as maplibregl.GeoJSONSource | undefined;
      src?.setData(routeGeoJsonRef.current as never);
      setRouteBadge('idle');
      onComputedRef.current?.(null);
      return;
    }

    const graphRoute = findKeralaRoadRoute(originId, destId, routePreference);
    if (graphRoute) {
      const coordsLonLat = graphRoute.coordinates.map(([lat, lon]) => [lon, lat]);
      const routeFc: GeoFeatureCollection = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: coordsLonLat,
            },
          },
        ],
      };
      routeGeoJsonRef.current = routeFc;

      if (map && overlaysReadyRef.current) {
        const src = map.getSource('kerala-route') as maplibregl.GeoJSONSource | undefined;
        src?.setData(routeFc as never);
        const bounds = coordsLonLat.reduce(
          (b, c) => b.extend(c as [number, number]),
          new maplibregl.LngLatBounds(coordsLonLat[0] as [number, number], coordsLonLat[0] as [number, number])
        );
        map.fitBounds(bounds, { padding: 48, maxZoom: 12, duration: 600 });
      }

      const result: LiveRouteResult = {
        distanceKm: graphRoute.distanceKm,
        distanceText: formatDistanceKm(graphRoute.distanceKm),
        durationText: formatDurationMin(graphRoute.durationMin),
        steps: graphRoute.steps.map((s) => ({
          instruction: s.instruction,
          distanceText: formatDistanceKm(s.distanceKm),
          durationText: formatDurationMin(s.durationMin),
          roadClass: s.roadClass,
          roadCode: s.roadCode,
        })),
        source: 'kerala_graph',
      };
      setRouteBadge('graph');
      onComputedRef.current?.(result);
    }
  }, [originId, destId, routePreference]);

  const toggleClass = (cls: KeralaRoadClass) => {
    setVisibleClasses((prev) => ({ ...prev, [cls]: !prev[cls] }));
  };

  const resetView = () => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      center: [76.34, 10.22],
      zoom: 7.4,
      pitch: is3D ? 48 : 0,
      bearing: is3D ? -10 : 0,
      duration: 600,
    });
  };

  return (
    <div className="flex flex-col gap-2 min-w-0">
      {/* MapLibre + OpenFreeMap Header */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
        <div className="flex items-center gap-1.5 text-[var(--nv-cream)] font-semibold">
          <Layers className="w-3.5 h-3.5 text-[var(--nv-gold)]" />
          <span>
            MapLibre + {mapSourceMode === 'openfreemap' ? 'OpenFreeMap 3D + DEM' : 'Kerala Vector GIS'} · Click map to drive
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIs3D((v) => !v)}
            className={`px-2 py-0.5 rounded border cursor-pointer flex items-center gap-1 font-semibold ${
              is3D
                ? 'border-[var(--nv-gold)] bg-[var(--nv-gold)]/20 text-[var(--nv-gold)]'
                : 'border-[var(--nv-border)] bg-[#0b1814] text-[var(--nv-muted)]'
            }`}
          >
            <Box className="w-3 h-3" />
            <span>{is3D ? '3D Pitch' : '2D Top'}</span>
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset Kerala View"
            className="px-2 py-0.5 rounded border border-[var(--nv-border)] bg-[#0b1814] text-[var(--nv-muted)] hover:text-white cursor-pointer flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Kerala</span>
          </button>
          <div className="flex items-center gap-1 text-[var(--nv-emerald)] font-semibold">
            <Route className="w-3 h-3" />
            <span>{routeBadge === 'graph' ? 'Route Ready' : 'Road Network'}</span>
          </div>
        </div>
      </div>

      {/* Interactive MapLibre GL JS Host */}
      <div className="relative w-full h-[370px] sm:h-[420px] rounded border border-[var(--nv-border)] overflow-hidden bg-[#0b2229]">
        <div ref={hostRef} data-testid="osm-map-container" className="w-full h-full z-0" />
      </div>

      {/* Road Class & District Boundary Toggles */}
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <button
          type="button"
          onClick={() => setShowBoundaries((prev) => !prev)}
          className={`px-2 py-1 rounded border cursor-pointer flex items-center gap-1 ${
            showBoundaries
              ? 'border-[#38ba8f] bg-[#122e24] text-[var(--nv-cream)] font-semibold'
              : 'border-[var(--nv-border)] bg-[#0b1814] text-[var(--nv-muted)]'
          }`}
        >
          <MapPin className="w-3 h-3 text-[#38ba8f]" />
          14 District GIS
        </button>

        {(['nh', 'sh', 'shortcut', 'village'] as KeralaRoadClass[]).map((cls) => {
          const meta = ROAD_CLASS_META[cls];
          const active = visibleClasses[cls];
          return (
            <button
              key={cls}
              type="button"
              onClick={() => toggleClass(cls)}
              className={`px-2 py-1 rounded border cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'border-white/30 bg-[#12241d] text-[var(--nv-cream)] font-semibold'
                  : 'border-[var(--nv-border)] bg-[#0b1814] text-[var(--nv-muted)] opacity-65'
              }`}
            >
              <span
                className="w-3 h-0.5 inline-block rounded"
                style={{
                  backgroundColor: meta.color,
                  borderTop: meta.dashArray ? `2px dashed ${meta.color}` : undefined,
                }}
              />
              <span>
                {cls === 'nh' ? 'NH Highways' : cls === 'sh' ? 'State Hwy' : cls === 'shortcut' ? 'Shortcuts' : 'Village Roads'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
