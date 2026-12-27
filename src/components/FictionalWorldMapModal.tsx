import { useMemo, useState } from 'react';
import {
  FICTIONAL_DISTRICTS,
  FICTIONAL_LANDMARKS,
  FICTIONAL_ROAD_NODES,
  FictionalLandmark,
  REGION_BORDER_POLYGON,
  findFictionalRoute,
  getSampledRoadPolylines,
  nearestRoadNode,
} from '../world/fictionalWorld';
import { Compass, Navigation, X, MapPin } from 'lucide-react';

interface FictionalWorldMapModalProps {
  playerX: number;
  playerZ: number;
  playerHeading: number;
  discoveredDistrictIds: string[];
  activeObjectiveX: number | null;
  activeObjectiveZ: number | null;
  onTravelToLandmark: (landmarkId: string) => void;
  onTravelToDistrict: (districtId: string) => void;
  onPreviewRouteNode: (nodeId: string) => void;
  onClose: () => void;
}

type CategoryFilter = 'all' | 'civic' | 'home' | 'viewpoint' | 'services';

const SVG_W = 540;
const SVG_H = 740;
const MIN_X = -1080;
const MAX_X = 1280;
const MIN_Z = -3120;
const MAX_Z = 3120;

function toSvg(x: number, z: number): [number, number] {
  const sx = ((x - MIN_X) / (MAX_X - MIN_X)) * SVG_W;
  const sy = ((z - MIN_Z) / (MAX_Z - MIN_Z)) * SVG_H;
  return [sx, sy];
}

function ringToPoints(ring: readonly [number, number][]): string {
  return ring.map(([x, z]) => toSvg(x, z).join(',')).join(' ');
}

export function FictionalWorldMapModal({
  playerX,
  playerZ,
  playerHeading,
  discoveredDistrictIds,
  activeObjectiveX,
  activeObjectiveZ,
  onTravelToLandmark,
  onTravelToDistrict,
  onPreviewRouteNode,
  onClose,
}: FictionalWorldMapModalProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('lm-hillcrest-villa');

  const polylines = useMemo(() => getSampledRoadPolylines(), []);
  const discoveredSet = useMemo(() => new Set(discoveredDistrictIds), [discoveredDistrictIds]);

  const filteredLandmarks = useMemo(() => {
    return FICTIONAL_LANDMARKS.filter((lm) => {
      if (filter === 'all') return true;
      if (filter === 'home') return lm.category === 'villa' || lm.category === 'arcade' || lm.category === 'race';
      if (filter === 'civic') return lm.category === 'hospital' || lm.category === 'school' || lm.category === 'office';
      if (filter === 'services') return lm.category === 'workshop' || lm.category === 'fuel' || lm.category === 'market';
      if (filter === 'viewpoint') return lm.category === 'viewpoint';
      return true;
    });
  }, [filter]);

  const selectedLandmark: FictionalLandmark =
    FICTIONAL_LANDMARKS.find((l) => l.id === selectedLandmarkId) ?? FICTIONAL_LANDMARKS[0];
  const selectedDistrict =
    FICTIONAL_DISTRICTS.find((d) => d.id === selectedLandmark.districtId) ?? FICTIONAL_DISTRICTS[7];

  const route = useMemo(() => {
    const fromNode = nearestRoadNode(playerX, playerZ);
    const toNode = nearestRoadNode(selectedLandmark.x, selectedLandmark.z);
    if (fromNode.id === toNode.id) return null;
    return findFictionalRoute(fromNode.id, toNode.id);
  }, [playerX, playerZ, selectedLandmark.x, selectedLandmark.z]);

  const [px, py] = toSvg(playerX, playerZ);
  const headingDeg = (-playerHeading * 180) / Math.PI;

  const pinColor = (cat: FictionalLandmark['category']) => {
    if (cat === 'villa') return '#e6b85c';
    if (cat === 'arcade') return '#e879f9';
    if (cat === 'hospital') return '#f05f54';
    if (cat === 'school') return '#66b5e8';
    if (cat === 'office') return '#94a3b8';
    if (cat === 'race') return '#fb923c';
    if (cat === 'workshop' || cat === 'fuel') return '#5ec9a8';
    return '#d8e3db';
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#08100d]/92 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl h-[92vh] max-h-[820px] bg-[#0e1a15] border border-[var(--nv-border)] rounded-md flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--nv-border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Compass className="w-5 h-5 text-[var(--nv-gold)]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--nv-cream)] leading-none">
                NATTUVERSE Region Map
              </h2>
              <p className="text-[11px] text-[var(--nv-muted)] mt-1">
                14 fictional districts · 6 km × 2.4 km continuous open world · {discoveredSet.size}/14 discovered
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close world map"
            className="h-8 w-8 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Interactive SVG Map */}
          <div className="flex-1 relative bg-[#0c2633] flex items-center justify-center overflow-hidden p-2">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-full max-h-[700px] select-none"
              aria-label="NATTUVERSE fictional 14-district interactive map"
            >
              {/* Ocean background */}
              <defs>
                <clipPath id="nv-region-clip">
                  <polygon points={ringToPoints(REGION_BORDER_POLYGON)} />
                </clipPath>
              </defs>
              <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#0e3040" />

              {/* Outer fictional border silhouette base */}
              <polygon
                points={ringToPoints(REGION_BORDER_POLYGON)}
                fill="#1d3528"
              />

              {/* 14 Fictional Districts clipped cleanly inside the border */}
              <g clipPath="url(#nv-region-clip)">
                {FICTIONAL_DISTRICTS.map((d) => {
                  const [cx, cy] = toSvg(d.centerX, d.centerZ);
                  const disc = discoveredSet.has(d.id);
                  return (
                    <g
                      key={d.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedLandmarkId(d.heroLandmarkId)}
                    >
                      <polygon
                        points={ringToPoints(d.polygon)}
                        fill={d.color}
                        fillOpacity={disc ? 0.28 : 0.14}
                        stroke={d.color}
                        strokeWidth="1"
                        strokeOpacity="0.48"
                      />
                      <text
                        x={cx}
                        y={cy - 10}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill={disc ? '#f4ece0' : '#c0cec6'}
                        style={{ pointerEvents: 'none', textShadow: '0 1px 3px #000' }}
                      >
                        {d.name.toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </g>

              {/* Outer golden region border stroke drawn crisply on top */}
              <polygon
                points={ringToPoints(REGION_BORDER_POLYGON)}
                fill="none"
                stroke="#e6b85c"
                strokeWidth="2.6"
                strokeOpacity="0.92"
              />

              {/* Road Network */}
              {polylines.map((poly) => {
                const dStr = poly.points
                  .map(([x, z], idx) => {
                    const [sx, sy] = toSvg(x, z);
                    return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
                  })
                  .join(' ');
                const strokeW =
                  poly.edge.roadClass === 'express' ? 2.8 : poly.edge.roadClass === 'arterial' ? 2.0 : 1.4;
                const strokeCol =
                  poly.edge.roadClass === 'express'
                    ? '#f3cf7a'
                    : poly.edge.roadClass === 'coastal'
                      ? '#7ad1e8'
                      : poly.edge.roadClass === 'ghat'
                        ? '#a8d18d'
                        : '#d4d9d5';
                return (
                  <path
                    key={poly.edge.id}
                    d={dStr}
                    fill="none"
                    stroke={strokeCol}
                    strokeWidth={strokeW}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.85}
                  />
                );
              })}

              {/* Route preview polyline */}
              {route && route.points.length > 1 && (
                <path
                  d={route.points
                    .map(([x, z], idx) => {
                      const [sx, sy] = toSvg(x, z);
                      return `${idx === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`;
                    })
                    .join(' ')}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="4"
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                />
              )}

              {/* Border Gate markers */}
              {FICTIONAL_ROAD_NODES.filter((n) => n.isBorderGate).map((gate) => {
                const [gx, gy] = toSvg(gate.x, gate.z);
                return (
                  <g key={gate.id}>
                    <rect x={gx - 5} y={gy - 5} width={10} height={10} fill="#e6b85c" stroke="#0e1a15" strokeWidth="1.5" />
                  </g>
                );
              })}

              {/* Landmarks */}
              {filteredLandmarks.map((lm) => {
                const [lx, ly] = toSvg(lm.x, lm.z);
                const selected = lm.id === selectedLandmark.id;
                return (
                  <g
                    key={lm.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedLandmarkId(lm.id)}
                  >
                    {selected && (
                      <circle cx={lx} cy={ly} r={11} fill="none" stroke="#f4ece0" strokeWidth="2" />
                    )}
                    <circle
                      cx={lx}
                      cy={ly}
                      r={selected ? 6.5 : 4.5}
                      fill={pinColor(lm.category)}
                      stroke="#0a1410"
                      strokeWidth="1.4"
                    />
                  </g>
                );
              })}

              {/* Active Objective Beacon */}
              {activeObjectiveX !== null && activeObjectiveZ !== null && (() => {
                const [ox, oy] = toSvg(activeObjectiveX, activeObjectiveZ);
                return (
                  <g>
                    <circle cx={ox} cy={oy} r={9} fill="none" stroke="#fbbf24" strokeWidth="2.5" />
                    <circle cx={ox} cy={oy} r={3.5} fill="#fbbf24" />
                  </g>
                );
              })()}

              {/* Player Arrow */}
              <g transform={`translate(${px}, ${py}) rotate(${headingDeg})`}>
                <polygon points="0,-9 6,7 0,3.5 -6,7" fill="#ffffff" stroke="#08100d" strokeWidth="1.6" />
              </g>
            </svg>
          </div>

          {/* Right Sidebar: Filter, Inspector & Fast Travel */}
          <div className="w-full md:w-[330px] border-t md:border-t-0 md:border-l border-[var(--nv-border)] bg-[#0f1c17] flex flex-col">
            {/* Filters */}
            <div className="p-3.5 border-b border-[var(--nv-border)] flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All'],
                  ['home', 'Hero & Arcade'],
                  ['civic', 'Civic'],
                  ['services', 'Services'],
                  ['viewpoint', 'Scenic'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer border ${
                    filter === id
                      ? 'border-[var(--nv-gold)] bg-[#233a2f] text-[var(--nv-gold)]'
                      : 'border-[var(--nv-border)] bg-white/5 text-[var(--nv-muted)] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Selected Landmark Card */}
            <div className="p-4 border-b border-[var(--nv-border)] space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">
                    {selectedDistrict.name} · {selectedLandmark.category}
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--nv-cream)] mt-0.5">
                    {selectedLandmark.name}
                  </h3>
                </div>
                <MapPin className="w-4 h-4 shrink-0 mt-1" style={{ color: pinColor(selectedLandmark.category) }} />
              </div>
              <p className="text-xs text-[#d6ded9] leading-relaxed">{selectedLandmark.description}</p>

              {route && (
                <div className="text-[11px] font-mono-num text-[#7fd3eb] flex items-center gap-3">
                  <span>{route.distanceKm.toFixed(2)} km route</span>
                  <span>~{Math.max(1, Math.round(route.etaMin))} min drive</span>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onTravelToLandmark(selectedLandmark.id);
                    onClose();
                  }}
                  className="flex-1 h-9 rounded bg-[var(--nv-gold)] text-[#101c18] font-display font-bold text-xs uppercase tracking-[0.1em] hover:bg-[#f4c96b] cursor-pointer"
                >
                  Travel Here
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const node = nearestRoadNode(selectedLandmark.x, selectedLandmark.z);
                    onPreviewRouteNode(node.id);
                    onClose();
                  }}
                  className="h-9 px-3 rounded border border-[var(--nv-border)] bg-white/5 text-xs text-[var(--nv-cream)] flex items-center gap-1.5 hover:border-[var(--nv-gold)] cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#7fd3eb]" />
                  Route
                </button>
              </div>
            </div>

            {/* Scrollable District & Landmark Directory */}
            <div className="flex-1 overflow-y-auto nv-scroll p-3 space-y-1.5">
              <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--nv-muted)] px-1 pb-1">
                14 Fictional Districts
              </div>
              {FICTIONAL_DISTRICTS.map((d) => {
                const disc = discoveredSet.has(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      onTravelToDistrict(d.id);
                      onClose();
                    }}
                    className="w-full px-2.5 py-2 rounded border border-[var(--nv-border)] bg-white/5 hover:border-[var(--nv-gold)] flex items-center justify-between text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--nv-cream)]">{d.name}</div>
                      <div className="text-[10px] text-[var(--nv-muted)]">{d.subtitle}</div>
                    </div>
                    <span
                      className={`text-[10px] font-mono-num uppercase ${
                        disc ? 'text-[var(--nv-emerald)]' : 'text-[var(--nv-muted)]'
                      }`}
                    >
                      {disc ? 'Found' : 'Visit'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
