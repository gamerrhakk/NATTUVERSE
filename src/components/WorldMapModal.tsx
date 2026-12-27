import { useMemo, useState } from 'react';
import { KERALA_DISTRICTS, KERALA_TOTAL_AREA_KM2 } from '../data/districts';
import {
  BIOME_LABELS,
  KERALA_BOUNDS,
  KERALA_HIGHWAYS,
  KERALA_KM_SPAN,
  KERALA_OUTLINE_WGS84,
  KERALA_PLACES,
  KM_PER_DEG_LON,
  PLACE_CATEGORY_LABELS,
  PlaceCategory,
  PlaceRecord,
  getDistrictCoverageStats,
  getNearestPlaces,
  getPlaceById,
  haversineKm,
  searchPlaces,
} from '../data/gazetteer';
import { LANDMARK_POIS, MISSIONS, LanguageCode } from '../data/missions';
import { TripEntry } from '../systems/saveSystem';
import { ROAD_SEGMENTS, RAIL_X, WORLD_BOUNDS, canalCenterZ } from '../world/coordinates';
import {
  KeralaOSMMapView,
  LiveRouteResult,
} from './KeralaOSMMapView';
import { KeralaGoogleMapView } from './KeralaGoogleMapView';
import { ROAD_CLASS_META } from '../data/keralaRoadNetwork';
import {
  X,
  Navigation,
  CheckCircle2,
  Search,
  MapPin,
  Compass,
  Star,
  ArrowLeftRight,
  Clock,
  Trash2,
  Route,
} from 'lucide-react';

interface WorldMapModalProps {
  language: LanguageCode;
  playerX: number;
  playerZ: number;
  activePlaceId: string;
  discoveredIds: string[];
  completedMissionIds: string[];
  activeMissionId: string | null;
  favoritePlaceIds: string[];
  tripHistory: TripEntry[];
  onSelectMission: (id: string) => void;
  onFastTravel: (x: number, z: number) => void;
  onTravelToPlace: (placeId: string) => void;
  onDriveCoordinates: (lat: number, lon: number, label?: string) => void;
  onToggleFavorite: (placeId: string) => void;
  onRecordRoute: (fromId: string, toId: string, distanceKm: number, durationText?: string) => void;
  onClearTripHistory: () => void;
  onClose: () => void;
}

function projectCorridor(x: number, z: number, w: number, h: number) {
  const padX = 56;
  const padY = 44;
  return {
    x: padX + ((x - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * (w - padX * 2),
    y: padY + ((z - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * (h - padY * 2),
  };
}

// Accurate real-km aspect-preserving projection for Kerala WGS84 -> SVG
const ATLAS_W = 420;
const ATLAS_H = 540;
const ATLAS_PAD = 28;
const SPAN_KM_X = KERALA_KM_SPAN.widthKm;
const SPAN_KM_Y = KERALA_KM_SPAN.heightKm;
const SCALE_PX_PER_KM = Math.min((ATLAS_W - ATLAS_PAD * 2) / SPAN_KM_X, (ATLAS_H - ATLAS_PAD * 2) / SPAN_KM_Y);
const OFFSET_X = (ATLAS_W - SPAN_KM_X * SCALE_PX_PER_KM) * 0.5;
const OFFSET_Y = (ATLAS_H - SPAN_KM_Y * SCALE_PX_PER_KM) * 0.5;

function projectKerala(lat: number, lon: number): { x: number; y: number } {
  const kmEast = (lon - KERALA_BOUNDS.minLon) * KM_PER_DEG_LON;
  const kmNorth = (lat - KERALA_BOUNDS.minLat) * 110.574;
  return {
    x: OFFSET_X + kmEast * SCALE_PX_PER_KM,
    y: ATLAS_H - OFFSET_Y - kmNorth * SCALE_PX_PER_KM,
  };
}

const FEATURED_CHIPS = [
  { id: 'kl-knr-muzhappilangad', label: 'Muzhappilangad Beach' },
  { id: 'kl-ekm-aluva', label: 'Aluva' },
  { id: 'kl-ekm-perumbavoor', label: 'Perumbavoor' },
  { id: 'kl-pkd-town', label: 'Palakkad' },
  { id: 'kl-mlp-town', label: 'Malappuram' },
  { id: 'kl-kkd-beach', label: 'Kozhikode' },
  { id: 'kl-kkd-kuttichira', label: 'Kuttichira' },
  { id: 'kl-idk-munnar', label: 'Munnar' },
  { id: 'kl-ksd-bekal', label: 'Bekal' },
];

const CATEGORY_COLORS: Record<PlaceCategory, string> = {
  town: '#f4c95d',
  tourist: '#52cfa0',
  nature_hill: '#6edb7a',
  water_beach: '#4ec4e8',
  heritage_faith: '#f0945d',
  offroad: '#e06d5b',
  civic_transit: '#c2b0ff',
};

export function WorldMapModal({
  language,
  playerX,
  playerZ,
  activePlaceId,
  discoveredIds,
  completedMissionIds,
  activeMissionId,
  favoritePlaceIds,
  tripHistory,
  onSelectMission,
  onFastTravel,
  onTravelToPlace,
  onDriveCoordinates,
  onToggleFavorite,
  onRecordRoute,
  onClearTripHistory,
  onClose,
}: WorldMapModalProps) {
  const [tab, setTab] = useState<'atlas' | 'live' | 'google' | 'corridor' | 'trips' | 'districts'>('atlas');
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState<PlaceCategory | 'all'>('all');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string>(activePlaceId);
  const [routeOriginId, setRouteOriginId] = useState<string>(activePlaceId);
  const [routeDestId, setRouteDestId] = useState<string>(
    activePlaceId === 'kl-knr-muzhappilangad' ? 'kl-idk-munnar' : 'kl-knr-muzhappilangad'
  );
  const [routePreference, setRoutePreference] = useState<'fastest' | 'shortcut'>('fastest');
  const [liveRoute, setLiveRoute] = useState<LiveRouteResult | null>(null);

  const activePlace = useMemo(() => getPlaceById(activePlaceId), [activePlaceId]);
  const selectedPlace: PlaceRecord = useMemo(() => getPlaceById(selectedPlaceId), [selectedPlaceId]);
  const routeOriginPlace: PlaceRecord = useMemo(() => getPlaceById(routeOriginId), [routeOriginId]);
  const routeDestPlace: PlaceRecord = useMemo(() => getPlaceById(routeDestId), [routeDestId]);
  const routeStraightKm = useMemo(
    () => haversineKm(routeOriginPlace.lat, routeOriginPlace.lon, routeDestPlace.lat, routeDestPlace.lon),
    [routeOriginPlace, routeDestPlace]
  );
  const isSelectedFav = favoritePlaceIds.includes(selectedPlace.place_id);
  const filteredPlaces = useMemo(
    () => searchPlaces(searchQuery, districtFilter, categoryFilter),
    [searchQuery, districtFilter, categoryFilter]
  );
  const nearestToSelected = useMemo(() => getNearestPlaces(selectedPlace.place_id, 3), [selectedPlace.place_id]);
  const distFromActiveKm = useMemo(
    () => haversineKm(activePlace.lat, activePlace.lon, selectedPlace.lat, selectedPlace.lon),
    [activePlace, selectedPlace]
  );

  const sortedPlacesAlpha = useMemo(
    () => [...KERALA_PLACES].sort((a, b) => a.name_en.localeCompare(b.name_en)),
    []
  );

  const selectedDistrictObj = KERALA_DISTRICTS.find((d) => d.id === selectedPlace.districtId);

  const keralaOutlinePath = useMemo(() => {
    return (
      KERALA_OUTLINE_WGS84.map(([lat, lon], idx) => {
        const p = projectKerala(lat, lon);
        return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      }).join(' ') + ' Z'
    );
  }, []);

  const corridorW = 540;
  const corridorH = 420;
  const canalPts: string[] = [];
  for (let x = -18; x <= WORLD_BOUNDS.maxX; x += 12) {
    const p = projectCorridor(x, canalCenterZ(x), corridorW, corridorH);
    canalPts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }

  const activePin = projectKerala(activePlace.lat, activePlace.lon);
  const selectedPin = projectKerala(selectedPlace.lat, selectedPlace.lon);
  const scaleBar100KmPx = 100 * SCALE_PX_PER_KM;

  return (
    <div className="fixed inset-0 z-30 bg-[#08100d]/90 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[94vh] bg-[#0f1c17] border border-[var(--nv-border)] rounded-md flex flex-col overflow-hidden shadow-2xl">
        {/* Top Modal Bar */}
        <div className="px-3 sm:px-4 py-2.5 border-b border-[var(--nv-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h2 className="font-display text-sm sm:text-lg font-bold text-[var(--nv-cream)] truncate">
              {language === 'ml' ? 'കേരള ഭൂപടം (യഥാർത്ഥ കി.മീ)' : 'Kerala Real-km Atlas'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close map"
              className="sm:hidden h-8 w-8 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            <div className="flex rounded border border-[var(--nv-border)] overflow-hidden text-[11px] shrink-0">
              <button
                type="button"
                onClick={() => setTab('atlas')}
                className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                  tab === 'atlas' ? 'bg-[var(--nv-gold)] text-[#101c18] font-bold' : 'text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                All Kerala ({KERALA_PLACES.length})
              </button>
              <button
                type="button"
                data-testid="tab-live-route"
                onClick={() => setTab('live')}
                className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                  tab === 'live' ? 'bg-[var(--nv-gold)] text-[#101c18] font-bold' : 'text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                Road Map & Route
              </button>
              <button
                type="button"
                data-testid="tab-google-maps"
                onClick={() => setTab('google')}
                className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                  tab === 'google' ? 'bg-[var(--nv-gold)] text-[#101c18] font-bold' : 'text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                Google Maps
              </button>
              <button
                type="button"
                onClick={() => setTab('corridor')}
                className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                  tab === 'corridor' ? 'bg-[var(--nv-gold)] text-[#101c18] font-bold' : 'text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                Local Road
              </button>
              <button
                type="button"
                data-testid="tab-trips-favs"
                onClick={() => setTab('trips')}
                className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                  tab === 'trips' ? 'bg-[var(--nv-gold)] text-[#101c18] font-bold' : 'text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                Trips & Favs ({favoritePlaceIds.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('districts')}
                className={`px-2.5 py-1 cursor-pointer whitespace-nowrap ${
                  tab === 'districts' ? 'bg-[var(--nv-gold)] text-[#101c18] font-bold' : 'text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                14 Districts
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close map"
              className="hidden sm:flex h-8 w-8 rounded border border-[var(--nv-border)] items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TAB 1: REAL-KM FULL KERALA ATLAS */}
        {tab === 'atlas' && (
          <div className="flex-1 overflow-y-auto nv-scroll p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[minmax(300px,430px)_1fr] gap-3 sm:gap-4">
            {/* Left Column: True-Scale Kerala Map SVG */}
            <div className="flex flex-col gap-2">
              {/* Quick-jump requested towns */}
              <div className="flex flex-wrap gap-1">
                {FEATURED_CHIPS.map((chip) => {
                  const isSel = selectedPlace.place_id === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setSelectedPlaceId(chip.id)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-[var(--nv-gold)] border-[var(--nv-gold)] text-[#101c18]'
                          : 'bg-[#12241d] border-[var(--nv-border)] text-[var(--nv-cream)] hover:border-[var(--nv-gold)]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded border border-[var(--nv-border)] bg-[#0b232b] relative overflow-hidden">
                <svg viewBox={`0 0 ${ATLAS_W} ${ATLAS_H}`} className="w-full h-auto block max-h-[58vh] lg:max-h-[68vh]">
                  {/* Subtle km grid */}
                  {[0, 100, 200, 300, 400, 500].map((kmN) => {
                    const y = ATLAS_H - OFFSET_Y - kmN * SCALE_PX_PER_KM;
                    return (
                      <line key={`gN-${kmN}`} x1="0" y1={y} x2={ATLAS_W} y2={y} stroke="#1d3c47" strokeWidth="0.7" />
                    );
                  })}
                  {[0, 100, 200].map((kmE) => {
                    const x = OFFSET_X + kmE * SCALE_PX_PER_KM;
                    return (
                      <line key={`gE-${kmE}`} x1={x} y1="0" x2={x} y2={ATLAS_H} stroke="#1d3c47" strokeWidth="0.7" />
                    );
                  })}

                  {/* Arabian Sea & Western Ghats labels */}
                  <text
                    x="22"
                    y="270"
                    textAnchor="middle"
                    fill="#6ca9ba"
                    fontSize="8.8"
                    letterSpacing="2"
                    fontWeight="700"
                    transform="rotate(-76 22 270)"
                  >
                    ARABIAN SEA
                  </text>
                  <text
                    x={ATLAS_W - 26}
                    y="280"
                    textAnchor="middle"
                    fill="#7fa389"
                    fontSize="8.5"
                    letterSpacing="2"
                    fontWeight="600"
                    transform={`rotate(76 ${ATLAS_W - 26} 280)`}
                  >
                    WESTERN GHATS
                  </text>

                  {/* Real-km Kerala landmass outline */}
                  <path
                    d={keralaOutlinePath}
                    fill="#183829"
                    stroke="#52cfa0"
                    strokeWidth="1.6"
                    strokeOpacity="0.85"
                    strokeLinejoin="round"
                  />

                  {/* Major Highway Corridors */}
                  {KERALA_HIGHWAYS.map((hw) => {
                    const d = hw.points
                      .map(([lat, lon], idx) => {
                        const p = projectKerala(lat, lon);
                        return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                      })
                      .join(' ');
                    return (
                      <path
                        key={hw.id}
                        d={d}
                        fill="none"
                        stroke={hw.color}
                        strokeWidth={hw.code === 'NH-66' || hw.code === 'NH-544' ? 2.1 : 1.3}
                        strokeOpacity={0.62}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    );
                  })}

                  {/* Dashed real-km distance measurement vector between Active Hub & Selected Place */}
                  {activePlace.place_id !== selectedPlace.place_id && (
                    <line
                      x1={activePin.x}
                      y1={activePin.y}
                      x2={selectedPin.x}
                      y2={selectedPin.y}
                      stroke="#f4c95d"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Filtered Places Pins */}
                  {filteredPlaces.map((p) => {
                    const pos = projectKerala(p.lat, p.lon);
                    const isSelected = p.place_id === selectedPlace.place_id;
                    const isActive = p.place_id === activePlace.place_id;
                    const pinColor = CATEGORY_COLORS[p.category];
                    return (
                      <g
                        key={p.place_id}
                        className="cursor-pointer"
                        onClick={() => setSelectedPlaceId(p.place_id)}
                      >
                        {(isSelected || isActive) && (
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r={isSelected ? 8.5 : 7}
                            fill="none"
                            stroke={isSelected ? '#f4c95d' : '#52cfa0'}
                            strokeWidth={isSelected ? 2 : 1.5}
                          />
                        )}
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={isSelected ? 4.4 : 2.9}
                          fill={isActive ? '#ffffff' : pinColor}
                          stroke="#07120e"
                          strokeWidth="0.9"
                        />
                        {(isSelected || isActive || p.place_id === 'kl-ksd-town' || p.place_id === 'kl-tvm-eastfort') && (
                          <text
                            x={pos.x > ATLAS_W * 0.62 ? pos.x - 8 : pos.x + 8}
                            y={pos.y + 3}
                            textAnchor={pos.x > ATLAS_W * 0.62 ? 'end' : 'start'}
                            fill="#f8f2e4"
                            fontSize={isSelected ? '10.5' : '9'}
                            fontWeight="700"
                            style={{ paintOrder: 'stroke', stroke: '#081410', strokeWidth: 3.5, strokeLinejoin: 'round' }}
                          >
                            {p.name_en.split('(')[0].split('&')[0].trim()}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* True-km Scale Bar */}
                  <g transform={`translate(18, ${ATLAS_H - 34})`}>
                    <rect x="-6" y="-14" width={scaleBar100KmPx + 32} height="30" rx="3" fill="#091519" fillOpacity="0.86" />
                    <line x1="0" y1="0" x2={scaleBar100KmPx} y2="0" stroke="#f4c95d" strokeWidth="2.4" />
                    <line x1="0" y1="-4" x2="0" y2="4" stroke="#f4c95d" strokeWidth="1.8" />
                    <line x1={scaleBar100KmPx * 0.5} y1="-3" x2={scaleBar100KmPx * 0.5} y2="3" stroke="#f4c95d" strokeWidth="1.5" />
                    <line x1={scaleBar100KmPx} y1="-4" x2={scaleBar100KmPx} y2="4" stroke="#f4c95d" strokeWidth="1.8" />
                    <text x="0" y="12" fill="#d9e5e0" fontSize="8" fontFamily="monospace">0</text>
                    <text x={scaleBar100KmPx * 0.5} y="12" textAnchor="middle" fill="#d9e5e0" fontSize="8" fontFamily="monospace">50</text>
                    <text x={scaleBar100KmPx} y="12" textAnchor="middle" fill="#f4c95d" fontSize="8" fontFamily="monospace">100 km</text>
                  </g>

                  {/* Compass N indicator */}
                  <g transform={`translate(${ATLAS_W - 28}, 28)`}>
                    <circle cx="0" cy="0" r="13" fill="#091519" fillOpacity="0.8" stroke="#52cfa0" strokeWidth="1" />
                    <text x="0" y="4" textAnchor="middle" fill="#f4c95d" fontSize="11" fontWeight="800">N</text>
                  </g>
                </svg>
                <div className="px-2.5 py-1.5 bg-[#091619] border-t border-[var(--nv-border)] flex items-center justify-between text-[10px] text-[var(--nv-muted)]">
                  <span>Real WGS84 scale · ~{KERALA_KM_SPAN.heightKm} km N–S</span>
                  <span className="font-mono-num text-[var(--nv-gold)]">
                    Showing {filteredPlaces.length}/{KERALA_PLACES.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Search, Selected Place Dossier & Directory */}
            <div className="flex flex-col gap-3 min-w-0">
              {/* Filter Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px_145px] gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--nv-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Aluva, Kuttichira, Palakkad, മലയാളം..."
                    aria-label="Search Kerala places"
                    className="w-full h-9 pl-8 pr-3 rounded border border-[var(--nv-border)] bg-[#0b1713] text-xs text-[var(--nv-cream)] placeholder:text-[#789186] focus:outline-none focus:border-[var(--nv-gold)]"
                  />
                </div>
                <select
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  aria-label="Filter district"
                  className="h-9 px-2 rounded border border-[var(--nv-border)] bg-[#0b1713] text-xs text-[var(--nv-cream)] focus:outline-none focus:border-[var(--nv-gold)]"
                >
                  <option value="all">All 14 Districts</option>
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as PlaceCategory | 'all')}
                  aria-label="Filter category"
                  className="h-9 px-2 rounded border border-[var(--nv-border)] bg-[#0b1713] text-xs text-[var(--nv-cream)] focus:outline-none focus:border-[var(--nv-gold)]"
                >
                  {(Object.keys(PLACE_CATEGORY_LABELS) as (PlaceCategory | 'all')[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {PLACE_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Place Detailed Dossier Card */}
              <div className="p-3.5 rounded border border-[var(--nv-gold)]/55 bg-[#12251e] space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[var(--nv-emerald)] font-semibold">
                      <MapPin className="w-3 h-3" />
                      <span>
                        {selectedDistrictObj?.name ?? selectedPlace.districtId} · {selectedPlace.taluk} Taluk
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-[var(--nv-cream)] leading-tight mt-0.5">
                      {selectedPlace.name_en}
                    </h3>
                    <div className="text-sm font-ml text-[var(--nv-gold)]">{selectedPlace.name_ml}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="toggle-fav-btn"
                      onClick={() => onToggleFavorite(selectedPlace.place_id)}
                      aria-label={isSelectedFav ? 'Remove from favorites' : 'Save to favorites'}
                      className={`h-9 w-9 rounded border flex items-center justify-center cursor-pointer transition-colors ${
                        isSelectedFav
                          ? 'bg-[var(--nv-gold)]/20 border-[var(--nv-gold)] text-[var(--nv-gold)]'
                          : 'bg-[#0b1914] border-[var(--nv-border)] text-[var(--nv-muted)] hover:border-[var(--nv-gold)] hover:text-[var(--nv-gold)]'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${isSelectedFav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRouteOriginId(activePlace.place_id);
                        setRouteDestId(selectedPlace.place_id);
                        setTab('live');
                      }}
                      className="h-9 px-3 rounded border border-[var(--nv-emerald)]/60 bg-[#0b231b] hover:border-[var(--nv-emerald)] text-[var(--nv-emerald)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Route className="w-3.5 h-3.5" />
                      <span>Route</span>
                    </button>
                    <button
                      type="button"
                      data-testid="drive-here-btn"
                      onClick={() => onTravelToPlace(selectedPlace.place_id)}
                      className="h-9 px-4 rounded bg-[var(--nv-gold)] hover:bg-[#ffda78] text-[#0e1b16] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Compass className="w-4 h-4" />
                      <span>{selectedPlace.place_id === activePlace.place_id ? 'Return Here' : 'Drive Here'}</span>
                    </button>
                  </div>
                </div>

                {/* Real-km metrics strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                  <div className="p-2 rounded bg-[#0c1a15] border border-[var(--nv-border)]">
                    <div className="text-[9px] uppercase text-[var(--nv-muted)]">Distance</div>
                    <div className="font-mono-num font-bold text-[var(--nv-gold)]">
                      {distFromActiveKm < 0.2 ? 'Current Hub' : `${distFromActiveKm.toFixed(1)} km`}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[#0c1a15] border border-[var(--nv-border)]">
                    <div className="text-[9px] uppercase text-[var(--nv-muted)]">Coordinates</div>
                    <div className="font-mono-num font-semibold text-[var(--nv-cream)]">
                      {selectedPlace.lat.toFixed(3)}°N, {selectedPlace.lon.toFixed(3)}°E
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[#0c1a15] border border-[var(--nv-border)]">
                    <div className="text-[9px] uppercase text-[var(--nv-muted)]">Elevation</div>
                    <div className="font-mono-num font-semibold text-[var(--nv-cream)]">{selectedPlace.elevationM} m</div>
                  </div>
                  <div className="p-2 rounded bg-[#0c1a15] border border-[var(--nv-border)]">
                    <div className="text-[9px] uppercase text-[var(--nv-muted)]">3D Biome Hub</div>
                    <div className="font-semibold text-[var(--nv-emerald)] truncate">{BIOME_LABELS[selectedPlace.biome]}</div>
                  </div>
                </div>

                <p className="text-xs text-[#d6e0db] leading-relaxed">{selectedPlace.summary}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#bfd0c8]">
                  <div>
                    <span className="text-[var(--nv-gold)] font-semibold">Roads: </span>
                    {selectedPlace.roads}
                  </div>
                  <div>
                    <span className="text-[var(--nv-gold)] font-semibold">Architecture: </span>
                    {selectedPlace.architecture}
                  </div>
                  <div>
                    <span className="text-[var(--nv-gold)] font-semibold">Vehicles: </span>
                    {selectedPlace.vehicles}
                  </div>
                </div>

                {selectedDistrictObj && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#bfd0c8] pt-1 border-t border-white/10">
                    <div>
                      <span className="text-[var(--nv-emerald)] font-semibold">Railway: </span>
                      {selectedDistrictObj.hasRailway ? selectedDistrictObj.railheadNote : 'No Rail Line (Highlands)'}
                    </div>
                    <div>
                      <span className="text-[var(--nv-emerald)] font-semibold">Climate & Trees: </span>
                      {selectedDistrictObj.climateSummary.split('·').slice(0, 2).join('·')} · {selectedDistrictObj.dominantTrees.slice(0, 3).join(', ')}
                    </div>
                  </div>
                )}

                <div className="pt-1 border-t border-[var(--nv-border)]" />

                {/* Nearest Real Places in km */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] uppercase tracking-wider text-[var(--nv-muted)]">Nearest:</span>
                  {nearestToSelected.map(({ place: np, distanceKm }) => (
                    <button
                      key={np.place_id}
                      type="button"
                      onClick={() => setSelectedPlaceId(np.place_id)}
                      className="px-2 py-0.5 rounded border border-[var(--nv-border)] bg-[#0b1914] hover:border-[var(--nv-gold)] text-[10px] text-[var(--nv-cream)] cursor-pointer"
                    >
                      {np.name_en.split('(')[0].split('&')[0].trim()}{' '}
                      <span className="font-mono-num text-[var(--nv-gold)]">
                        {distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Results List */}
              <div className="flex-1 min-h-[160px] max-h-[250px] overflow-y-auto nv-scroll grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                {filteredPlaces.map((p) => {
                  const isSel = p.place_id === selectedPlace.place_id;
                  const dist = haversineKm(activePlace.lat, activePlace.lon, p.lat, p.lon);
                  return (
                    <button
                      key={p.place_id}
                      type="button"
                      onClick={() => setSelectedPlaceId(p.place_id)}
                      className={`p-2 rounded border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSel
                          ? 'border-[var(--nv-gold)] bg-[#1c3229]'
                          : 'border-[var(--nv-border)] bg-white/5 hover:border-white/35'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--nv-cream)] truncate">{p.name_en}</div>
                        <div className="text-[10px] text-[var(--nv-muted)] truncate">
                          <span className="font-ml text-[var(--nv-gold)]">{p.name_ml}</span> · {p.districtId}
                        </div>
                      </div>
                      <div className="text-[10px] font-mono-num text-[var(--nv-emerald)] shrink-0">
                        {dist < 0.2 ? 'HERE' : `${dist < 10 ? dist.toFixed(1) : Math.round(dist)} km`}
                      </div>
                    </button>
                  );
                })}
                {filteredPlaces.length === 0 && (
                  <div className="col-span-full py-6 text-center text-xs text-[var(--nv-muted)]">
                    No matching places in the current curated seed. Try searching Kozhikode, Kuttichira, Kuttiady, Aluva, Perumbavoor, Palakkad, or Malappuram.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FREE OPENSTREETMAP, KERALA STATE GIS & REAL ROAD ROUTING */}
        {tab === 'live' && (
          <div className="flex-1 overflow-y-auto nv-scroll p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4">
            <KeralaOSMMapView
              language={language}
              places={KERALA_PLACES}
              originPlace={routeOriginPlace}
              destinationPlace={routeDestPlace}
              activePlaceId={activePlace.place_id}
              routePreference={routePreference}
              onSelectPlace={(id) => {
                setRouteDestId(id);
                setSelectedPlaceId(id);
              }}
              onDriveCoordinates={(lat, lon, label) => onDriveCoordinates(lat, lon, label)}
              onRouteComputed={(res) => {
                setLiveRoute(res);
                if (res && routeOriginPlace.place_id !== routeDestPlace.place_id) {
                  onRecordRoute(routeOriginPlace.place_id, routeDestPlace.place_id, res.distanceKm, res.durationText);
                }
              }}
            />

            {/* Right Column: Origin / Destination Route Planner & Turn-by-Turn Steps */}
            <div className="flex flex-col gap-3 min-w-0">
              <div className="p-3.5 rounded border border-[var(--nv-border)] bg-[#12251e] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[var(--nv-gold)] font-semibold">
                    Route Planner
                  </div>
                  <div className="flex rounded border border-[var(--nv-border)] overflow-hidden text-[10px]">
                    <button
                      type="button"
                      data-testid="route-pref-fastest"
                      onClick={() => setRoutePreference('fastest')}
                      className={`px-2 py-0.5 cursor-pointer font-semibold ${
                        routePreference === 'fastest'
                          ? 'bg-[var(--nv-emerald)] text-[#091511]'
                          : 'bg-[#0b1814] text-[var(--nv-muted)] hover:text-white'
                      }`}
                    >
                      Fastest Hwy
                    </button>
                    <button
                      type="button"
                      data-testid="route-pref-shortcut"
                      onClick={() => setRoutePreference('shortcut')}
                      className={`px-2 py-0.5 cursor-pointer font-semibold ${
                        routePreference === 'shortcut'
                          ? 'bg-[#ff9d6c] text-[#091511]'
                          : 'bg-[#0b1814] text-[var(--nv-muted)] hover:text-white'
                      }`}
                    >
                      Shortcuts
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] uppercase text-[var(--nv-muted)] block mb-1">Origin (A)</label>
                    <select
                      value={routeOriginId}
                      onChange={(e) => {
                        setLiveRoute(null);
                        setRouteOriginId(e.target.value);
                      }}
                      aria-label="Route origin"
                      className="w-full h-9 px-2 rounded border border-[var(--nv-border)] bg-[#0b1713] text-xs text-[var(--nv-cream)] focus:outline-none focus:border-[var(--nv-gold)]"
                    >
                      {sortedPlacesAlpha.map((p) => (
                        <option key={`orig-${p.place_id}`} value={p.place_id}>
                          {p.name_en} ({p.districtId})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        const tmp = routeOriginId;
                        setRouteOriginId(routeDestId);
                        setRouteDestId(tmp);
                        setLiveRoute(null);
                      }}
                      className="px-2.5 py-1 rounded border border-[var(--nv-border)] bg-[#0b1713] hover:border-[var(--nv-gold)] text-[10px] text-[var(--nv-cream)] flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3 h-3 text-[var(--nv-gold)]" />
                      Swap A ↔ B
                    </button>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase text-[var(--nv-muted)] block mb-1">Destination (B)</label>
                    <select
                      value={routeDestId}
                      onChange={(e) => {
                        setLiveRoute(null);
                        setRouteDestId(e.target.value);
                        setSelectedPlaceId(e.target.value);
                      }}
                      aria-label="Route destination"
                      className="w-full h-9 px-2 rounded border border-[var(--nv-border)] bg-[#0b1713] text-xs text-[var(--nv-cream)] focus:outline-none focus:border-[var(--nv-gold)]"
                    >
                      {sortedPlacesAlpha.map((p) => (
                        <option key={`dest-${p.place_id}`} value={p.place_id}>
                          {p.name_en} ({p.districtId})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Summary metrics */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2 rounded bg-[#0b1814] border border-[var(--nv-border)]">
                    <div className="text-[9px] uppercase text-[var(--nv-muted)]">
                      Road Distance
                    </div>
                    <div className="font-mono-num text-sm font-bold text-[var(--nv-gold)]">
                      {liveRoute ? liveRoute.distanceText : `${routeStraightKm.toFixed(1)} km`}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[#0b1814] border border-[var(--nv-border)]">
                    <div className="text-[9px] uppercase text-[var(--nv-muted)]">Est. Drive Time</div>
                    <div className="font-mono-num text-sm font-bold text-[var(--nv-emerald)]">
                      {liveRoute ? liveRoute.durationText : '—'}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onTravelToPlace(routeDestPlace.place_id)}
                    className="flex-1 h-9 rounded bg-[var(--nv-gold)] hover:bg-[#ffda78] text-[#0e1b16] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-4 h-4" />
                    Drive to B
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(routeDestPlace.place_id)}
                    className={`h-9 px-3 rounded border text-xs flex items-center gap-1 cursor-pointer ${
                      favoritePlaceIds.includes(routeDestPlace.place_id)
                        ? 'border-[var(--nv-gold)] bg-[var(--nv-gold)]/20 text-[var(--nv-gold)]'
                        : 'border-[var(--nv-border)] bg-[#0b1814] text-[var(--nv-muted)] hover:text-white'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${favoritePlaceIds.includes(routeDestPlace.place_id) ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Turn-by-Turn Instructions List */}
              <div className="flex-1 min-h-[160px] max-h-[290px] rounded border border-[var(--nv-border)] bg-[#0b1814] flex flex-col overflow-hidden">
                <div className="px-3 py-2 border-b border-[var(--nv-border)] text-[10px] uppercase tracking-wider text-[var(--nv-cream)] font-semibold flex items-center justify-between">
                  <span>Turn-by-Turn Route</span>
                  <span className="font-mono-num text-[var(--nv-emerald)]">
                    {liveRoute ? `${liveRoute.steps.length} steps` : 'Select A → B'}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto nv-scroll p-2.5 space-y-1.5">
                  {liveRoute && liveRoute.steps.length > 0 ? (
                    liveRoute.steps.map((st, idx) => (
                      <div key={idx} className="p-2 rounded bg-white/5 border border-white/10 text-[11px] flex gap-2">
                        <span className="font-mono-num text-[var(--nv-gold)] font-bold shrink-0">{idx + 1}.</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[var(--nv-cream)] leading-snug">{st.instruction}</div>
                          <div className="text-[10px] font-mono-num text-[var(--nv-muted)] mt-0.5 flex flex-wrap items-center gap-1.5">
                            {st.roadCode && st.roadClass && (
                              <span
                                className="px-1 rounded text-[9px] font-bold text-[#081410]"
                                style={{ backgroundColor: ROAD_CLASS_META[st.roadClass].color }}
                              >
                                {st.roadCode}
                              </span>
                            )}
                            <span>{st.distanceText}</span>
                            {st.durationText ? <span>· {st.durationText}</span> : null}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] text-[var(--nv-muted)] leading-relaxed p-1">
                      Select any two Kerala towns to compute highway, shortcut, and village road directions across all 14 districts.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2B: GOOGLE MAPS LIVE SATELLITE & ROAD VIEW */}
        {tab === 'google' && (
          <div className="flex-1 p-3 sm:p-4 flex flex-col gap-2 overflow-y-auto">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--nv-muted)]">
              <span>Inspect Kerala satellite imagery, weather/terrain context, and click any district pin to drive there.</span>
              <span className="shrink-0 text-[var(--nv-gold)] font-semibold">14 Districts</span>
            </div>
            <div className="w-full h-[460px] shrink-0">
              <KeralaGoogleMapView
                places={KERALA_PLACES}
                activePlaceId={activePlaceId}
                onDriveCoordinates={(lat, lon, label) => onDriveCoordinates(lat, lon, label)}
              />
            </div>
          </div>
        )}

        {/* TAB 3: LOCAL DRIVABLE CORRIDOR & MISSIONS */}
        {tab === 'corridor' && (
          <div className="flex-1 overflow-y-auto nv-scroll p-4 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-4">
            <div className="rounded border border-[var(--nv-border)] bg-[#0c1a15] p-2">
              <svg viewBox={`0 0 ${corridorW} ${corridorH}`} className="w-full h-auto block">
                <rect x="0" y="0" width="44" height={corridorH} fill="#144b57" />
                <text x="10" y="24" fill="#9bc9d1" fontSize="9" letterSpacing="1.2">
                  ARABIAN SEA
                </text>
                <polyline points={canalPts.join(' ')} fill="none" stroke="#1f7b8a" strokeWidth="14" strokeLinecap="round" />
                <line
                  x1={projectCorridor(RAIL_X, WORLD_BOUNDS.minZ, corridorW, corridorH).x}
                  y1={12}
                  x2={projectCorridor(RAIL_X, WORLD_BOUNDS.maxZ, corridorW, corridorH).x}
                  y2={corridorH - 12}
                  stroke="#9ba1a6"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
                {ROAD_SEGMENTS.map((seg) => {
                  const d = seg.points
                    .map((pt, idx) => {
                      const p = projectCorridor(pt.x, pt.z, corridorW, corridorH);
                      return `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                    })
                    .join(' ');
                  const stroke =
                    seg.surface === 'sand'
                      ? '#e6c88a'
                      : seg.roadClass === 'shortcut'
                      ? '#ff9d6c'
                      : seg.roadClass === 'village'
                      ? '#7ad4f5'
                      : seg.isBridge
                      ? '#f4c95d'
                      : seg.roadClass === 'nh'
                      ? '#ffffff'
                      : '#d2dcd6';
                  return (
                    <path
                      key={seg.id}
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={
                        seg.roadClass === 'nh'
                          ? 6.5
                          : seg.surface === 'sand'
                          ? 7
                          : seg.roadClass === 'shortcut' || seg.roadClass === 'village'
                          ? 4
                          : 5.5
                      }
                      strokeDasharray={seg.roadClass === 'shortcut' ? '6 4' : undefined}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
                {LANDMARK_POIS.map((poi) => {
                  const p = projectCorridor(poi.x, poi.z, corridorW, corridorH);
                  const found = discoveredIds.includes(poi.id);
                  const anchorEnd = poi.x > 65;
                  const labelAbove = poi.z < -85;
                  const lx = poi.id === 'athirappilly-falls' ? p.x : anchorEnd ? p.x - 10 : p.x + 10;
                  const ly = labelAbove ? p.y - 12 : poi.id === 'rail-crossing' ? p.y - 16 : poi.id === 'chayakada-market' ? p.y + 18 : p.y + 4;
                  const textAnchor = poi.id === 'athirappilly-falls' ? 'middle' : anchorEnd ? 'end' : 'start';
                  return (
                    <g key={poi.id} className="cursor-pointer" onClick={() => onFastTravel(poi.x, poi.z)}>
                      <circle cx={p.x} cy={p.y} r="7" fill={found ? '#2ea87e' : poi.color} stroke="#0c1a15" strokeWidth="2" />
                      <text
                        x={lx}
                        y={ly}
                        textAnchor={textAnchor}
                        fill="#f4ece0"
                        fontSize="10.5"
                        fontWeight="700"
                        style={{ paintOrder: 'stroke', stroke: '#0b1612', strokeWidth: 4, strokeLinejoin: 'round' }}
                      >
                        {language === 'ml' ? poi.nameMl : poi.name}
                      </text>
                    </g>
                  );
                })}
                {(() => {
                  const p = projectCorridor(playerX, playerZ, corridorW, corridorH);
                  return <circle cx={p.x} cy={p.y} r="6.5" fill="#f4c95d" stroke="#0b1210" strokeWidth="2.4" />;
                })()}
              </svg>
              <div className="px-2 pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-[var(--nv-muted)]">
                <span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-1 rounded bg-white inline-block" />Highway (NH)</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-1 rounded bg-[#d2dcd6] inline-block" />State / Town</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#ff9d6c] inline-block" />Shortcuts</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-1 rounded bg-[#7ad4f5] inline-block" />Village Lanes</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3.5 h-1 rounded bg-[#e6c88a] inline-block" />Drive-in Beach</span>
              </div>
              <div className="px-2 pt-1.5 text-[11px] text-[var(--nv-muted)]">
                Active local 3D hub road network (currently themed as <strong className="text-[var(--nv-cream)]">{activePlace.name_en}</strong>). Click any dot to fast-drive there.
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">
                {language === 'ml' ? 'റൂട്ടുകൾ' : 'Corridor Routes'}
              </div>
              {MISSIONS.map((m) => {
                const done = completedMissionIds.includes(m.id);
                const active = activeMissionId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMission(m.id)}
                    className={`w-full p-3 rounded border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--nv-gold)] bg-[#1c3028]'
                        : 'border-[var(--nv-border)] bg-white/5 hover:border-white/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--nv-cream)]">
                        {language === 'ml' ? m.titleMl : m.title}
                      </span>
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--nv-emerald)] shrink-0" />
                      ) : active ? (
                        <Navigation className="w-3.5 h-3.5 text-[var(--nv-gold)] shrink-0" />
                      ) : null}
                    </div>
                    <p className="text-[11px] text-[var(--nv-muted)] mt-1 leading-snug">
                      {language === 'ml' ? m.descriptionMl : m.description}
                    </p>
                    <div className="text-[10px] font-mono-num text-[var(--nv-gold)] mt-1.5">+₹{m.rewardCredits}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: SAVED FAVORITES & TRIP HISTORY */}
        {tab === 'trips' && (
          <div className="flex-1 overflow-y-auto nv-scroll p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2.5">
              <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>Saved Destinations ({favoritePlaceIds.length})</span>
              </div>
              {favoritePlaceIds.length === 0 ? (
                <div className="p-4 rounded border border-[var(--nv-border)] bg-[#0b1814] text-xs text-[var(--nv-muted)]">
                  No favorites saved yet. Tap the star icon on any Kerala destination to bookmark it here.
                </div>
              ) : (
                <div className="space-y-2">
                  {favoritePlaceIds.map((id) => {
                    const p = getPlaceById(id);
                    const dist = haversineKm(activePlace.lat, activePlace.lon, p.lat, p.lon);
                    return (
                      <div
                        key={id}
                        className="p-3 rounded border border-[var(--nv-border)] bg-white/5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--nv-cream)] truncate">{p.name_en}</div>
                          <div className="text-[11px] text-[var(--nv-muted)] truncate">
                            <span className="font-ml text-[var(--nv-gold)]">{p.name_ml}</span> · {p.districtId} ·{' '}
                            <span className="font-mono-num text-[var(--nv-emerald)]">
                              {dist < 0.2 ? 'Current' : `${dist.toFixed(1)} km`}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setRouteOriginId(activePlace.place_id);
                              setRouteDestId(p.place_id);
                              setTab('live');
                            }}
                            className="px-2 py-1 rounded border border-[var(--nv-border)] hover:border-[var(--nv-emerald)] text-[10px] text-[var(--nv-emerald)] cursor-pointer"
                          >
                            Route
                          </button>
                          <button
                            type="button"
                            onClick={() => onTravelToPlace(p.place_id)}
                            className="px-2.5 py-1 rounded bg-[var(--nv-gold)] text-[#0f1c17] text-[10px] font-bold cursor-pointer"
                          >
                            Drive
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(p.place_id)}
                            aria-label="Remove favorite"
                            className="p-1 rounded border border-[var(--nv-border)] text-[var(--nv-muted)] hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Trip History ({tripHistory.length})</span>
                </div>
                {tripHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTripHistory}
                    className="text-[10px] text-[var(--nv-muted)] hover:text-rose-300 cursor-pointer"
                  >
                    Clear History
                  </button>
                )}
              </div>
              {tripHistory.length === 0 ? (
                <div className="p-4 rounded border border-[var(--nv-border)] bg-[#0b1814] text-xs text-[var(--nv-muted)]">
                  Your Kerala drives and planned routes will automatically log here in local storage.
                </div>
              ) : (
                <div className="space-y-2 max-h-[380px] overflow-y-auto nv-scroll pr-1">
                  {tripHistory.map((t) => {
                    const fromP = getPlaceById(t.fromId);
                    const toP = getPlaceById(t.toId);
                    return (
                      <div
                        key={t.id}
                        className="p-2.5 rounded border border-[var(--nv-border)] bg-[#0c1a15] flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-[var(--nv-cream)] font-semibold truncate">
                            {fromP.name_en.split('(')[0].trim()} → {toP.name_en.split('(')[0].trim()}
                          </div>
                          <div className="text-[10px] text-[var(--nv-muted)] font-mono-num">
                            {t.mode === 'route' ? 'ROUTE' : 'DRIVE'} · {t.distanceKm.toFixed(1)} km
                            {t.durationText ? ` · ${t.durationText}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onTravelToPlace(toP.place_id)}
                          className="px-2 py-1 rounded border border-[var(--nv-border)] hover:border-[var(--nv-gold)] text-[10px] text-[var(--nv-gold)] shrink-0 cursor-pointer"
                        >
                          Replay
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: 14 DISTRICTS */}
        {tab === 'districts' && (
          <div className="flex-1 overflow-y-auto nv-scroll p-4 space-y-3">
            <div className="p-3 rounded border border-[var(--nv-border)] bg-[#0b1814] text-xs text-[#cad7d0] leading-relaxed">
              Explore <strong>{KERALA_PLACES.length} towns, tourist spots, dams, forts, beaches & highland routes</strong> across all 14 districts of Kerala spanning{' '}
              <strong className="font-mono-num text-[var(--nv-emerald)]">{KERALA_TOTAL_AREA_KM2.toLocaleString()} km²</strong> (~{KERALA_KM_SPAN.heightKm} km north to south). Select any district to jump straight in.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {KERALA_DISTRICTS.map((d) => {
                const stats = getDistrictCoverageStats(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDistrictFilter(d.id);
                      const first = KERALA_PLACES.find((p) => p.districtId === d.id);
                      if (first) setSelectedPlaceId(first.place_id);
                      setTab('atlas');
                    }}
                    className="p-3.5 rounded border border-[var(--nv-border)] bg-white/5 hover:border-[var(--nv-gold)] text-left space-y-2 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[var(--nv-cream)]">{d.name}</div>
                        <div className="text-xs font-ml text-[var(--nv-gold)]">{d.nameMl}</div>
                      </div>
                      <span className="text-[11px] text-[#52cfa0] font-mono-num font-bold whitespace-nowrap">
                        {stats.totalPlaces} places
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono-num text-[#d8e8e0] bg-[#0b1914] px-2 py-1 rounded border border-white/10">
                      <span>{d.areaKm2.toLocaleString()} km²</span>
                      <span className="text-[var(--nv-gold)]">{d.areaPercent.toFixed(2)}% of Kerala</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          d.hasRailway
                            ? 'border-[#38ba8f]/50 bg-[#102b22] text-[#7ae6be]'
                            : 'border-amber-500/40 bg-amber-950/30 text-amber-300'
                        }`}
                      >
                        {d.hasRailway ? 'Rail Active' : 'No Railway'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded border border-white/15 bg-[#0e201b] text-[#b8d8cc]">
                        {d.hasSeaCoast ? 'Sea Coast' : 'Inland'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#d5e3dc] leading-snug">{d.climateSummary}</div>
                    <div className="text-[10px] text-[var(--nv-muted)] leading-snug">
                      <strong className="text-[#9ecbb9]">Trees:</strong> {d.dominantTrees.join(', ')}
                    </div>
                    <div className="text-[10px] text-[var(--nv-muted)] leading-snug">
                      <strong className="text-[#9ecbb9]">Railhead:</strong> {d.railheadNote}
                    </div>
                    <div className="text-[10px] text-[var(--nv-gold)]">Explore {d.name} →</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
