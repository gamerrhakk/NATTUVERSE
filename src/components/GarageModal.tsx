import {
  VEHICLE_SPECS,
  PAINT_SWATCHES,
  RIM_FINISHES,
  TYRE_OPTIONS,
  SUSPENSION_OPTIONS,
  POWER_OPTIONS,
  AERO_OPTIONS,
  VehicleTune,
  computeEffectiveVehicleStats,
  getVehicleSpec,
} from '../data/vehicles';
import { X, RotateCcw } from 'lucide-react';
import { DiscoveredGlbVehicle } from '../vehicles/glbRig';

interface GarageModalProps {
  selectedVehicleId: string;
  currentTune: VehicleTune;
  credits: number;
  glbVehicles: DiscoveredGlbVehicle[];
  onSelectVehicle: (id: string) => void;
  onUpdateTune: (patch: Partial<VehicleTune>) => void;
  onResetTune: () => void;
  onClose: () => void;
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-[var(--nv-muted)]">{label}</span>
        <span className="font-mono-num text-[var(--nv-cream)]">{value}</span>
      </div>
      <div className="h-1.5 rounded bg-white/10 overflow-hidden">
        <div className="h-full rounded transition-all duration-200" style={{ width: `${Math.min(100, Math.max(8, value))}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function GarageModal({
  selectedVehicleId,
  currentTune,
  credits,
  glbVehicles,
  onSelectVehicle,
  onUpdateTune,
  onResetTune,
  onClose,
}: GarageModalProps) {
  const spec = getVehicleSpec(selectedVehicleId);
  const stats = computeEffectiveVehicleStats(spec, currentTune);

  return (
    <div className="fixed inset-0 z-30 flex justify-end pointer-events-none">
      {/* Right-docked panel keeps the rotating 3D vehicle unobstructed on the left/center */}
      <div className="pointer-events-auto w-full max-w-[400px] h-full bg-[#0e1915]/96 border-l border-[var(--nv-border)] flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-[var(--nv-border)] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--nv-cream)]">Tuning Garage</h2>
            <p className="text-xs text-[var(--nv-muted)]">Real-time geometry & handling preview · ₹{credits}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close garage"
            className="h-8 w-8 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto nv-scroll p-5 space-y-5">
          {/* Auto-discovered GitHub GLB Vehicles (from public/models/vehicles/) */}
          {glbVehicles.length > 0 && (
            <div>
              <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">
                Repository Vehicles ({glbVehicles.length})
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {glbVehicles.map((gv) => {
                  const active = gv.id === selectedVehicleId;
                  const trackOnly = !gv.roadAllowed || gv.rarity === 'track_only';
                  const rarityLabel = trackOnly ? 'TRACK ONLY' : gv.rarity.toUpperCase();
                  const rarityClass = trackOnly
                    ? 'text-[#f2a65a]'
                    : gv.rarity === 'exotic'
                      ? 'text-[var(--nv-gold)]'
                      : gv.rarity === 'rare'
                        ? 'text-[#7fd4ff]'
                        : 'text-[var(--nv-emerald)]';
                  const soundLabel = gv.soundProfile.replace(/_/g, ' ').toUpperCase();
                  return (
                    <button
                      key={gv.id}
                      type="button"
                      onClick={() => onSelectVehicle(gv.id)}
                      className={`w-full px-3 py-2 rounded border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--nv-gold)] bg-[#1d322a] text-[var(--nv-cream)]'
                          : 'border-[var(--nv-border)] bg-white/5 text-[#d6ded9] hover:border-white/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{gv.displayName}</span>
                        <span className={`text-[10px] font-mono-num uppercase shrink-0 ${rarityClass}`}>
                          {rarityLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--nv-muted)] mt-0.5 truncate">
                        {gv.category.toUpperCase()} · {soundLabel} · {gv.lengthM.toFixed(1)}m
                        {gv.isPolice ? ' · SIREN' : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Vehicle Selector */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Fleet</div>
            <div className="grid grid-cols-1 gap-1.5">
              {[...VEHICLE_SPECS]
                .sort((a, b) => (a.id === 'kerala-auto' ? -1 : b.id === 'kerala-auto' ? 1 : 0))
                .map((v) => {
                  const active = v.id === selectedVehicleId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onSelectVehicle(v.id)}
                      className={`w-full px-3 py-2 rounded border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--nv-gold)] bg-[#1d322a] text-[var(--nv-cream)]'
                          : 'border-[var(--nv-border)] bg-white/5 text-[#d6ded9] hover:border-white/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{v.displayName}</span>
                        <span className="text-[10px] font-mono-num uppercase text-[var(--nv-emerald)]">
                          {v.vehicleClass === 'auto' ? 'MAIN · AUTO' : `${v.vehicleClass} · ${v.powertrain}`}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--nv-muted)] mt-0.5">{v.tagline}</div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Live Computed Telemetry Bars */}
          <div className="p-3.5 rounded border border-[var(--nv-border)] bg-black/25 space-y-2.5">
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">Handling Profile</div>
            <StatBar label="Top Speed" value={stats.speedScore} color="#e6b85c" />
            <StatBar label="Acceleration" value={stats.accelScore} color="#d46542" />
            <StatBar label="Dry Grip" value={stats.gripScore} color="#2ea87e" />
            <StatBar label="Monsoon Wet Control" value={stats.wetScore} color="#4c9fb8" />
            <StatBar label="Ride Comfort" value={stats.comfortScore} color="#9bc4a4" />
          </div>

          {/* Paint Swatches */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Exterior Paint</div>
            <div className="grid grid-cols-4 gap-2">
              {PAINT_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.name}
                  onClick={() => onUpdateTune({ paintHex: sw.hex })}
                  className={`h-8 rounded border transition-transform cursor-pointer ${
                    currentTune.paintHex.toLowerCase() === sw.hex.toLowerCase()
                      ? 'border-[var(--nv-gold)] scale-105 ring-1 ring-[var(--nv-gold)]'
                      : 'border-white/25'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>

          {/* Rim Finishes */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Rim Finish</div>
            <div className="grid grid-cols-2 gap-1.5">
              {RIM_FINISHES.map((rf) => (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => onUpdateTune({ rimFinish: rf.id })}
                  className={`px-2.5 py-2 rounded border text-xs flex items-center gap-2 cursor-pointer ${
                    currentTune.rimFinish === rf.id
                      ? 'border-[var(--nv-gold)] bg-[#1d322a]'
                      : 'border-[var(--nv-border)] bg-white/5 hover:border-white/35'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-white/30" style={{ backgroundColor: rf.hex }} />
                  <span>{rf.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tyres */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Tyre Compound</div>
            <div className="space-y-1.5">
              {TYRE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTune({ tyre: opt.id })}
                  className={`w-full px-3 py-2 rounded border text-left cursor-pointer ${
                    currentTune.tyre === opt.id ? 'border-[var(--nv-gold)] bg-[#1d322a]' : 'border-[var(--nv-border)] bg-white/5'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--nv-cream)]">{opt.label}</div>
                  <div className="text-[11px] text-[var(--nv-muted)]">{opt.tradeoff}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Suspension */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Suspension Setup</div>
            <div className="space-y-1.5">
              {SUSPENSION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTune({ suspension: opt.id })}
                  className={`w-full px-3 py-2 rounded border text-left cursor-pointer ${
                    currentTune.suspension === opt.id ? 'border-[var(--nv-gold)] bg-[#1d322a]' : 'border-[var(--nv-border)] bg-white/5'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--nv-cream)]">{opt.label}</div>
                  <div className="text-[11px] text-[var(--nv-muted)]">{opt.tradeoff}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Powertrain */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Power Calibration</div>
            <div className="space-y-1.5">
              {POWER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTune({ power: opt.id })}
                  className={`w-full px-3 py-2 rounded border text-left cursor-pointer ${
                    currentTune.power === opt.id ? 'border-[var(--nv-gold)] bg-[#1d322a]' : 'border-[var(--nv-border)] bg-white/5'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--nv-cream)]">{opt.label}</div>
                  <div className="text-[11px] text-[var(--nv-muted)]">{opt.tradeoff}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Aero */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">Aero Trim</div>
            <div className="space-y-1.5">
              {AERO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTune({ aero: opt.id })}
                  className={`w-full px-3 py-2 rounded border text-left cursor-pointer ${
                    currentTune.aero === opt.id ? 'border-[var(--nv-gold)] bg-[#1d322a]' : 'border-[var(--nv-border)] bg-white/5'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--nv-cream)]">{opt.label}</div>
                  <div className="text-[11px] text-[var(--nv-muted)]">{opt.tradeoff}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--nv-border)] flex items-center gap-2">
          <button
            type="button"
            onClick={onResetTune}
            className="h-10 px-3 rounded border border-[var(--nv-border)] text-xs text-[var(--nv-cream)] flex items-center gap-1.5 hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Stock
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded bg-[var(--nv-gold)] text-[#101c18] font-display font-bold text-xs tracking-[0.12em] uppercase hover:bg-[#f4c96b] cursor-pointer"
          >
            Apply & Drive
          </button>
        </div>
      </div>
    </div>
  );
}
