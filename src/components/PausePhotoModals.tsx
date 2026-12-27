import { LandmarkPOI, STRINGS, LanguageCode } from '../data/missions';
import { TimePresetId, WeatherId } from '../systems/saveSystem';
import { Camera, RotateCcw, Wrench, Map as MapIcon, Home, Play, Compass, X } from 'lucide-react';

interface PauseModalProps {
  language: LanguageCode;
  onResume: () => void;
  onRestart: () => void;
  onOpenGarage: () => void;
  onOpenMap: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({
  language,
  onResume,
  onRestart,
  onOpenGarage,
  onOpenMap,
  onBackToTitle,
}: PauseModalProps) {
  const s = STRINGS[language];

  return (
    <div className="fixed inset-0 z-30 bg-[#08100d]/78 flex items-center justify-center p-4">
      <div className="w-full max-w-xs bg-[#0f1c17] border border-[var(--nv-border)] rounded-md p-5 space-y-3 shadow-2xl">
        <h2 className="font-display text-xl font-bold text-[var(--nv-cream)] text-center mb-3">{s.paused}</h2>
        <button
          type="button"
          onClick={onResume}
          className="w-full h-11 rounded bg-[var(--nv-gold)] text-[#101c18] font-display font-bold text-sm tracking-[0.12em] uppercase flex items-center justify-center gap-2 hover:bg-[#f4c96b] cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          {s.resume}
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full h-10 rounded border border-[var(--nv-border)] bg-white/5 text-sm text-[var(--nv-cream)] flex items-center justify-center gap-2 hover:border-[var(--nv-gold)] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          {s.restart}
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenGarage}
            className="h-10 rounded border border-[var(--nv-border)] bg-white/5 text-xs text-[var(--nv-cream)] flex items-center justify-center gap-1.5 hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-[var(--nv-gold)]" />
            {s.garage}
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="h-10 rounded border border-[var(--nv-border)] bg-white/5 text-xs text-[var(--nv-cream)] flex items-center justify-center gap-1.5 hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-[var(--nv-emerald)]" />
            {s.worldMap}
          </button>
        </div>
        <button
          type="button"
          onClick={onBackToTitle}
          className="w-full h-10 rounded border border-white/10 text-xs text-[var(--nv-muted)] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          {s.backToTitle}
        </button>
      </div>
    </div>
  );
}

interface PhotoBarProps {
  timePreset: TimePresetId;
  weather: WeatherId;
  onSetTime: (t: TimePresetId) => void;
  onSetWeather: (w: WeatherId) => void;
  onCapture: () => void;
  onExit: () => void;
}

export function PhotoModeBar({
  timePreset,
  weather,
  onSetTime,
  onSetWeather,
  onCapture,
  onExit,
}: PhotoBarProps) {
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 px-4 py-2.5 rounded border border-[var(--nv-border)] bg-[var(--nv-surface)] shadow-2xl flex flex-wrap items-center justify-center gap-2.5 max-w-[95vw]">
      <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">Photo</span>
      <select
        value={timePreset}
        onChange={(e) => onSetTime(e.target.value as TimePresetId)}
        aria-label="Photo time"
        className="h-8 px-2 rounded border border-[var(--nv-border)] bg-[#0f1c17] text-xs text-[var(--nv-cream)]"
      >
        <option value="dawn">Dawn</option>
        <option value="morning">Morning</option>
        <option value="golden">Golden Hour</option>
        <option value="sunset">Sunset</option>
        <option value="night">Night</option>
      </select>
      <select
        value={weather}
        onChange={(e) => onSetWeather(e.target.value as WeatherId)}
        aria-label="Photo weather"
        className="h-8 px-2 rounded border border-[var(--nv-border)] bg-[#0f1c17] text-xs text-[var(--nv-cream)]"
      >
        <option value="sunny">Sunny</option>
        <option value="overcast">Overcast</option>
        <option value="drizzle">Drizzle</option>
        <option value="monsoon">Monsoon</option>
        <option value="mist">Hill Mist</option>
      </select>
      <button
        type="button"
        onClick={onCapture}
        className="h-8 px-3 rounded bg-[var(--nv-gold)] text-[#101c18] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
      >
        <Camera className="w-3.5 h-3.5" />
        Save PNG
      </button>
      <button
        type="button"
        onClick={onExit}
        aria-label="Exit photo mode"
        className="h-8 px-2.5 rounded border border-[var(--nv-border)] text-xs text-[var(--nv-cream)] flex items-center gap-1 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
        Exit
      </button>
    </div>
  );
}

interface DiscoveryCardProps {
  poi: LandmarkPOI;
  language: LanguageCode;
  onDismiss: () => void;
}

export function DiscoveryCard({ poi, language, onDismiss }: DiscoveryCardProps) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 w-[92vw] max-w-md bg-[#0f1c17]/96 border border-[var(--nv-gold)] rounded-md p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[var(--nv-gold)] shrink-0" />
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--nv-gold)] font-semibold">
              Sight Discovered · +₹{poi.rewardCredits}
            </div>
            <h3 className="font-display text-base font-bold text-[var(--nv-cream)]">
              {language === 'ml' ? poi.nameMl : poi.name}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss discovery"
          className="h-7 w-7 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-muted)] hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-xs text-[#e0dad0] mt-2 leading-relaxed">{language === 'ml' ? poi.summaryMl : poi.summary}</p>
      <p className="text-[11px] text-[var(--nv-muted)] mt-1.5 leading-snug">{poi.fact}</p>
    </div>
  );
}
