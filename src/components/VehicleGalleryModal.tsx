import { useMemo, useState } from 'react';
import { X, Volume2, CarFront, ShieldAlert, Gauge, Layers } from 'lucide-react';
import {
  CATEGORY_LABELS,
  FICTIONAL_BRANDS,
  VEHICLE_ECOSYSTEM,
  VehicleCategoryId,
  getBrandById,
} from '../data/vehicleEcosystem';

interface VehicleGalleryModalProps {
  selectedVehicleId: string;
  onSelectAndDrive: (vehicleId: string) => void;
  onPreviewSound: (soundProfile: string) => void;
  onClose: () => void;
}

const ORDERED_CATEGORIES: (VehicleCategoryId | 'all')[] = [
  'all',
  'autorickshaw',
  'motorcycle',
  'scooter',
  'hatchback',
  'suv',
  'mpv',
  'modified',
  'ev_hybrid',
  'pickup_lcv',
  'truck_lorry',
  'bus',
  'agricultural',
  'construction',
  'emergency',
];

export function VehicleGalleryModal({
  selectedVehicleId,
  onSelectAndDrive,
  onPreviewSound,
  onClose,
}: VehicleGalleryModalProps) {
  const [activeCat, setActiveCat] = useState<VehicleCategoryId | 'all'>('all');

  const filtered = useMemo(
    () =>
      activeCat === 'all'
        ? VEHICLE_ECOSYSTEM
        : VEHICLE_ECOSYSTEM.filter((v) => v.category === activeCat),
    [activeCat]
  );

  return (
    <div className="fixed inset-0 z-40 bg-[#08100d]/92 backdrop-blur-sm flex items-center justify-center p-2.5 md:p-5">
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#0e1b16] border border-[var(--nv-border)] rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 md:px-6 py-3.5 border-b border-[var(--nv-border)] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CarFront className="w-5 h-5 text-[var(--nv-gold)]" />
              <h2 className="font-display text-lg md:text-xl font-bold text-[var(--nv-cream)]">
                Kerala Original Fleet Gallery
              </h2>
              <span className="px-2 py-0.5 rounded bg-[#183529] border border-[var(--nv-emerald)]/40 text-[10px] font-mono-num text-[#8de8c1]">
                {VEHICLE_ECOSYSTEM.length} Vehicles · {FICTIONAL_BRANDS.length} Original Brands
              </span>
            </div>
            <p className="text-[11px] text-[var(--nv-muted)] mt-0.5">
              100% original fictional marques & liveries · Zero copyrighted trademarks · Procedural Three.js + Blender GLB-ready
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fleet gallery"
            className="h-9 w-9 shrink-0 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 md:px-6 py-2.5 border-b border-[var(--nv-border)] flex items-center gap-1.5 overflow-x-auto nv-scroll">
          {ORDERED_CATEGORIES.map((cat) => {
            const active = activeCat === cat;
            const count =
              cat === 'all'
                ? VEHICLE_ECOSYSTEM.length
                : VEHICLE_ECOSYSTEM.filter((v) => v.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`shrink-0 px-2.5 py-1.5 rounded border text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--nv-gold)] bg-[#28331c] text-[var(--nv-gold)]'
                    : 'border-[var(--nv-border)] bg-white/5 text-[#d1dbd5] hover:border-white/40'
                }`}
              >
                {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}{' '}
                <span className="font-mono-num opacity-75">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Vehicle Cards Grid */}
        <div className="flex-1 overflow-y-auto nv-scroll p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((v) => {
            const brand = getBrandById(v.brandId);
            const active = v.id === selectedVehicleId;
            return (
              <div
                key={v.id}
                className={`p-3.5 rounded border flex flex-col gap-2.5 transition-colors ${
                  active
                    ? 'border-[var(--nv-gold)] bg-[#1a2f27]'
                    : 'border-[var(--nv-border)] bg-[#0b1511] hover:border-white/35'
                }`}
              >
                {/* Brand Swatch & Phase */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                        style={{ backgroundColor: v.defaultPaint }}
                      />
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: v.accentPaint }}
                      />
                      <span className="text-[10px] uppercase tracking-[0.12em] text-[var(--nv-gold)] font-semibold truncate">
                        {brand.name}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[var(--nv-cream)] mt-0.5 truncate">
                      {v.displayName}
                    </h3>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-mono-num uppercase text-[#d8e3dc] shrink-0">
                    P{v.phase} · {v.wheels}W
                  </span>
                </div>

                <p className="text-[11px] text-[var(--nv-muted)] leading-snug line-clamp-2">
                  {v.tagline}
                </p>

                {/* Technical / LOD / Collision Proxy Badges */}
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-num">
                  <div className="px-2 py-1 rounded bg-black/35 border border-white/10 flex items-center gap-1 text-[#dce6df]">
                    <Gauge className="w-3 h-3 text-[var(--nv-emerald)] shrink-0" />
                    <span>{v.maxSpeedKmh}</span>
                  </div>
                  <div className="px-2 py-1 rounded bg-black/35 border border-white/10 flex items-center gap-1 text-[#dce6df]">
                    <Layers className="w-3 h-3 text-[var(--nv-gold)] shrink-0" />
                    <span>{(v.lodBudgets.balanced / 1000).toFixed(1)}k</span>
                  </div>
                  <div className="px-2 py-1 rounded bg-black/35 border border-white/10 text-center text-[#dce6df] uppercase">
                    {v.fuelType === 'electric' ? 'EV' : v.fuelType === 'hybrid' ? 'HYB' : v.fuelType.slice(0, 3)}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#9eb2a6]">
                  <span>
                    {v.lengthM.toFixed(1)}×{v.widthM.toFixed(1)}×{v.heightM.toFixed(1)}m · {v.collisionProxy.shape}
                  </span>
                  {v.hasEmergencyLights && (
                    <span className="flex items-center gap-0.5 text-[#ff8f85] font-semibold">
                      <ShieldAlert className="w-3 h-3" /> Siren
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1 mt-auto">
                  <button
                    type="button"
                    onClick={() => onPreviewSound(v.soundProfile)}
                    title={`Preview ${v.soundProfile} sound`}
                    className="h-8 px-2.5 rounded border border-[var(--nv-border)] bg-white/5 hover:border-[var(--nv-emerald)] text-[11px] text-[var(--nv-cream)] flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[var(--nv-emerald)]" />
                    Sound
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectAndDrive(v.id)}
                    className={`flex-1 h-8 rounded text-[11px] font-display font-bold uppercase tracking-[0.1em] cursor-pointer ${
                      active
                        ? 'bg-[var(--nv-emerald)] text-[#091510]'
                        : 'bg-[var(--nv-gold)] text-[#101c18] hover:bg-[#f4c96b]'
                    }`}
                  >
                    {active ? 'Driving' : 'Drive Now'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
