import { useMemo } from 'react';
import { EngineHudSnapshot } from '../game/NattuverseEngine';
import { getSampledRoadPolylines, REGION_BORDER_POLYGON } from '../world/fictionalWorld';
import { NATTUVERSE_CHARACTERS } from '../systems/characterSystem';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Flag,
  Footprints,
  Lightbulb,
  Map as MapIcon,
  Pause,
  RotateCcw,
  Settings,
  TriangleAlert,
  Wrench,
} from 'lucide-react';

interface GameHUDProps {
  hud: EngineHudSnapshot;
  onOpenMap: () => void;
  onOpenMissions: () => void;
  onOpenGarage: () => void;
  onCycleCamera: () => void;
  onToggleWalk: () => void;
  onResetVehicle: () => void;
  onToggleHeadlights: () => void;
  onToggleSignal: (mode: 'left' | 'right' | 'hazard') => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onSwitchCharacter: (id: EngineHudSnapshot['activeCharacterId']) => void;
}

const MINI_SIZE = 128;
const MINI_RANGE = 320; // metres half-width shown around player

export function GameHUD({
  hud,
  onOpenMap,
  onOpenMissions,
  onOpenGarage,
  onCycleCamera,
  onToggleWalk,
  onResetVehicle,
  onToggleHeadlights,
  onToggleSignal,
  onOpenSettings,
  onPause,
  onSwitchCharacter,
}: GameHUDProps) {
  const polylines = useMemo(() => getSampledRoadPolylines(), []);

  // Project nearby road geometry relative to player position
  const miniSvg = useMemo(() => {
    const cx = hud.x;
    const cz = hud.z;
    const toMini = (wx: number, wz: number): [number, number] => [
      MINI_SIZE * 0.5 + ((wx - cx) / MINI_RANGE) * (MINI_SIZE * 0.5),
      MINI_SIZE * 0.5 + ((wz - cz) / MINI_RANGE) * (MINI_SIZE * 0.5),
    ];

    const roadPaths: string[] = [];
    for (const poly of polylines) {
      let inside = false;
      for (const [wx, wz] of poly.points) {
        if (Math.abs(wx - cx) < MINI_RANGE * 1.4 && Math.abs(wz - cz) < MINI_RANGE * 1.4) {
          inside = true;
          break;
        }
      }
      if (!inside) continue;
      roadPaths.push(
        poly.points
          .map(([wx, wz], idx) => {
            const [mx, my] = toMini(wx, wz);
            return `${idx === 0 ? 'M' : 'L'}${mx.toFixed(1)},${my.toFixed(1)}`;
          })
          .join(' ')
      );
    }

    const borderStr = REGION_BORDER_POLYGON.map(([wx, wz]) => toMini(wx, wz).join(',')).join(' ');
    const objPt =
      hud.activeObjectiveX !== null && hud.activeObjectiveZ !== null
        ? toMini(hud.activeObjectiveX, hud.activeObjectiveZ)
        : null;
    return { roadPaths, borderStr, objPt };
  }, [hud.x, hud.z, hud.activeObjectiveX, hud.activeObjectiveZ, polylines]);

  const headingDeg = (-hud.heading * 180) / Math.PI;
  const gearLabel = hud.onFootMode ? 'WK' : hud.gear < 0 ? 'R' : String(hud.gear);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Top-Left: Compact Fictional Mini-Map & District Readout */}
      <div className="fixed top-3 left-3 pointer-events-auto flex items-start gap-2.5">
        <button
          type="button"
          onClick={onOpenMap}
          aria-label="Open full world map"
          className="relative w-[128px] h-[128px] rounded border border-[var(--nv-border)] bg-[#0b1f29]/90 overflow-hidden shadow-lg cursor-pointer hover:border-[var(--nv-gold)]"
        >
          <svg viewBox={`0 0 ${MINI_SIZE} ${MINI_SIZE}`} className="w-full h-full">
            <polygon points={miniSvg.borderStr} fill="#183024" stroke="#e6b85c" strokeWidth="1.2" strokeOpacity="0.6" />
            {miniSvg.roadPaths.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="#d8ddd8" strokeWidth="2.1" strokeLinecap="round" opacity="0.88" />
            ))}
            {miniSvg.objPt && (
              <circle
                cx={Math.max(8, Math.min(MINI_SIZE - 8, miniSvg.objPt[0]))}
                cy={Math.max(8, Math.min(MINI_SIZE - 8, miniSvg.objPt[1]))}
                r={4.5}
                fill="#fbbf24"
                stroke="#08100d"
                strokeWidth="1.2"
              />
            )}
            <g transform={`translate(${MINI_SIZE * 0.5}, ${MINI_SIZE * 0.5}) rotate(${headingDeg})`}>
              <polygon points="0,-6.5 4.5,5.5 0,2.8 -4.5,5.5" fill="#e6b85c" stroke="#08100d" strokeWidth="1" />
            </g>
          </svg>
        </button>

        <div className="pt-0.5 max-w-[200px]">
          <div className="font-display text-sm font-bold text-[var(--nv-cream)] hud-stroke leading-tight">
            {hud.districtName}
          </div>
          <div className="text-[11px] text-[#e6d5b2] hud-stroke">
            {hud.nearbyLandmarkName ?? hud.districtSubtitle}
          </div>
          {hud.activeObjectiveLabel && (
            <div className="mt-1.5 text-[11px] font-semibold text-[#ffd778] hud-stroke leading-tight">
              {hud.activeObjectiveLabel}
              {hud.activeObjectiveDistM !== null ? ` · ${Math.round(hud.activeObjectiveDistM)}m` : ''}
            </div>
          )}
          {hud.raceState?.active && (
            <div className="mt-0.5 text-[11px] font-mono-num text-[#7fd3eb] hud-stroke">
              {hud.raceState.elapsedSec.toFixed(1)}s
            </div>
          )}
        </div>
      </div>

      {/* Top-Right: Compact Square Utility Controls */}
      <div className="fixed top-3 right-3 pointer-events-auto flex items-center gap-1.5">
        {[
          { label: 'Map [M]', icon: MapIcon, onClick: onOpenMap },
          { label: 'Missions [J]', icon: Flag, onClick: onOpenMissions },
          { label: 'Garage [G]', icon: Wrench, onClick: onOpenGarage },
          { label: 'Camera [C]', icon: Camera, onClick: onCycleCamera },
          { label: 'Walk [F]', icon: Footprints, onClick: onToggleWalk },
          { label: 'Reset [R]', icon: RotateCcw, onClick: onResetVehicle },
          { label: 'Settings', icon: Settings, onClick: onOpenSettings },
          { label: 'Pause [Esc]', icon: Pause, onClick: onPause },
        ].map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              title={btn.label}
              aria-label={btn.label}
              onClick={btn.onClick}
              className="w-9 h-9 rounded border border-[var(--nv-border)] bg-[#0f1c17]/90 flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] hover:text-[var(--nv-gold)] cursor-pointer shadow"
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Bottom-Left: Credits & Protagonist Quick-Switch */}
      <div className="hidden sm:flex fixed bottom-3.5 left-3.5 pointer-events-auto items-center gap-2">
        <div className="px-2.5 h-8 rounded border border-[var(--nv-border)] bg-[#0f1c17]/90 flex items-center text-xs font-mono-num text-[var(--nv-gold)]">
          {hud.credits} CR
        </div>
        <div className="flex gap-1">
          {NATTUVERSE_CHARACTERS.map((ch) => {
            const active = ch.id === hud.activeCharacterId;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSwitchCharacter(ch.id)}
                className={`h-8 px-2.5 rounded border text-[11px] font-semibold cursor-pointer ${
                  active
                    ? 'border-[var(--nv-gold)] bg-[#1f342b] text-[var(--nv-cream)]'
                    : 'border-[var(--nv-border)] bg-[#0f1c17]/86 text-[var(--nv-muted)] hover:text-white'
                }`}
              >
                {ch.name.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Right: Live Vehicle Lights / Signals + Hero Speedometer */}
      <div className="fixed bottom-3.5 right-3.5 flex flex-col items-end gap-1.5">
        {!hud.onFootMode && (
          <div className="pointer-events-auto flex items-center gap-1">
            <button
              type="button"
              title="Left indicator [Q]"
              aria-label="Left indicator"
              onClick={() => onToggleSignal('left')}
              className={`w-7 h-7 rounded border flex items-center justify-center cursor-pointer ${
                hud.turnSignal === 'left' || hud.turnSignal === 'hazard'
                  ? 'border-[#f59e0b] bg-[#3b2608] text-[#fbbf24]'
                  : 'border-[var(--nv-border)] bg-[#0f1c17]/88 text-[var(--nv-muted)] hover:text-white'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Headlights [L]"
              aria-label="Toggle headlights"
              onClick={onToggleHeadlights}
              className={`w-7 h-7 rounded border flex items-center justify-center cursor-pointer ${
                hud.headlightsOn
                  ? 'border-[#e6b85c] bg-[#2e2612] text-[#fde68a]'
                  : 'border-[var(--nv-border)] bg-[#0f1c17]/88 text-[var(--nv-muted)] hover:text-white'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Hazard lights [Z]"
              aria-label="Toggle hazard lights"
              onClick={() => onToggleSignal('hazard')}
              className={`w-7 h-7 rounded border flex items-center justify-center cursor-pointer ${
                hud.turnSignal === 'hazard'
                  ? 'border-[#ef4444] bg-[#3b1212] text-[#fca5a5]'
                  : 'border-[var(--nv-border)] bg-[#0f1c17]/88 text-[var(--nv-muted)] hover:text-white'
              }`}
            >
              <TriangleAlert className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Right indicator [E]"
              aria-label="Right indicator"
              onClick={() => onToggleSignal('right')}
              className={`w-7 h-7 rounded border flex items-center justify-center cursor-pointer ${
                hud.turnSignal === 'right' || hud.turnSignal === 'hazard'
                  ? 'border-[#f59e0b] bg-[#3b2608] text-[#fbbf24]'
                  : 'border-[var(--nv-border)] bg-[#0f1c17]/88 text-[var(--nv-muted)] hover:text-white'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        <div className="text-right">
          <div className="flex items-baseline justify-end gap-1.5">
            <span className="font-mono-num text-4xl sm:text-5xl font-bold text-[var(--nv-cream)] hud-stroke leading-none">
              {Math.round(hud.speedKmh)}
            </span>
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#e6d5b2] hud-stroke">
              km/h
            </span>
          </div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#d0dad4] hud-stroke mt-0.5">
            Gear {gearLabel} · {hud.surface}
            {hud.braking ? ' · BRK' : ''}
            {hud.reversing ? ' · REV' : ''}
          </div>
        </div>
      </div>

      {/* Transient Non-Blocking Toast */}
      {hud.toast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded border border-[var(--nv-gold)]/70 bg-[#0d1914]/94 text-xs font-medium text-[var(--nv-cream)] shadow-xl max-w-[90vw] text-center">
          {hud.toast}
        </div>
      )}
    </div>
  );
}
