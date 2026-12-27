import {
  EngineTimePreset,
  EngineWeatherId,
  FictionalBorderMode,
} from '../game/NattuverseEngine';
import { QualityTierId } from '../data/sources';
import { Volume2, VolumeX, X } from 'lucide-react';

interface SettingsModalProps {
  qualityTier: QualityTierId;
  timePreset: EngineTimePreset;
  weather: EngineWeatherId;
  borderMode: FictionalBorderMode;
  muted: boolean;
  onSetQualityTier: (t: QualityTierId) => void;
  onSetTimePreset: (t: EngineTimePreset) => void;
  onSetWeather: (w: EngineWeatherId) => void;
  onSetBorderMode: (b: FictionalBorderMode) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export function SettingsModal({
  qualityTier,
  timePreset,
  weather,
  borderMode,
  muted,
  onSetQualityTier,
  onSetTimePreset,
  onSetWeather,
  onSetBorderMode,
  onToggleMute,
  onClose,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-40 bg-[#08100d]/88 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0f1c17] border border-[var(--nv-border)] rounded-md overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-[var(--nv-border)] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[var(--nv-cream)]">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="h-8 w-8 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Graphics Quality */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">
              Graphics Quality
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['lite', 'balanced', 'high', 'ultra'] as QualityTierId[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSetQualityTier(q)}
                  className={`h-9 rounded border text-xs font-semibold capitalize cursor-pointer ${
                    qualityTier === q
                      ? 'border-[var(--nv-gold)] bg-[#1f342b] text-[var(--nv-gold)]'
                      : 'border-[var(--nv-border)] bg-white/5 text-[var(--nv-cream)]'
                  }`}
                >
                  {q === 'balanced' ? 'Medium' : q}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">
              Time of Day
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {(['dawn', 'morning', 'golden', 'sunset', 'night'] as EngineTimePreset[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSetTimePreset(t)}
                  className={`h-9 rounded border text-[11px] font-semibold capitalize cursor-pointer ${
                    timePreset === t
                      ? 'border-[var(--nv-gold)] bg-[#1f342b] text-[var(--nv-gold)]'
                      : 'border-[var(--nv-border)] bg-white/5 text-[var(--nv-cream)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Weather */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">
              Weather
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {(['sunny', 'overcast', 'drizzle', 'monsoon', 'mist'] as EngineWeatherId[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onSetWeather(w)}
                  className={`h-9 rounded border text-[11px] font-semibold capitalize cursor-pointer ${
                    weather === w
                      ? 'border-[var(--nv-gold)] bg-[#1f342b] text-[var(--nv-gold)]'
                      : 'border-[var(--nv-border)] bg-white/5 text-[var(--nv-cream)]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Driving Border */}
          <div>
            <div className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold mb-2">
              World Border
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['region', 'Region Border'],
                  ['district', 'District Lock'],
                  ['none', 'No Border'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSetBorderMode(id)}
                  className={`h-9 rounded border text-xs font-semibold cursor-pointer ${
                    borderMode === id
                      ? 'border-[var(--nv-gold)] bg-[#1f342b] text-[var(--nv-gold)]'
                      : 'border-[var(--nv-border)] bg-white/5 text-[var(--nv-cream)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Audio */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold text-[var(--nv-cream)]">Sound Effects & Engine</span>
            <button
              type="button"
              onClick={onToggleMute}
              className="h-9 px-3.5 rounded border border-[var(--nv-border)] bg-white/5 text-xs text-[var(--nv-cream)] flex items-center gap-2 hover:border-[var(--nv-gold)] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#d46542]" /> : <Volume2 className="w-4 h-4 text-[var(--nv-emerald)]" />}
              {muted ? 'Muted' : 'On'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
