import { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  Radio,
  Volume2,
  X,
} from 'lucide-react';
import { LanguageCode } from '../data/missions';
import { KERALA_RADIO_STATIONS, getStationById } from '../data/radioStations';

interface KeralaRadioPlayerProps {
  language: LanguageCode;
  stationId: string;
  enabled: boolean;
  globalMuted: boolean;
  volume: number;
  trackTitle: string;
  onTogglePlay: () => void;
  onSelectStation: (id: string) => void;
  onCycleStation: (delta: 1 | -1) => void;
  onSetVolume: (volume: number) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

function RadioDialEmblem({ active, accentColor }: { active: boolean; accentColor: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className="w-7 h-7 shrink-0"
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="3.5"
        width="25"
        height="21"
        rx="3"
        fill="#13261f"
        stroke="rgba(230, 184, 92, 0.45)"
        strokeWidth="1.2"
      />
      <rect
        x="4"
        y="6.5"
        width="20"
        height="5"
        rx="1"
        fill="#0b1511"
        stroke="rgba(232, 213, 178, 0.2)"
        strokeWidth="0.8"
      />
      <line x1="7" y1="9" x2="21" y2="9" stroke="rgba(244, 236, 224, 0.28)" strokeWidth="0.9" />
      <line x1={active ? '16' : '9'} y1="6.8" x2={active ? '16' : '9'} y2="11.2" stroke={accentColor} strokeWidth="1.5" />
      {/* Speaker grille bars */}
      <rect x="4.5" y="14.5" width="2.2" height={active ? 7 : 3.5} rx="0.6" fill={active ? accentColor : '#5e7269'} />
      <rect x="8.2" y={active ? 13.5 : 16} width="2.2" height={active ? 8 : 2.5} rx="0.6" fill={active ? '#e6b85c' : '#5e7269'} />
      <rect x="11.9" y={active ? 15.2 : 16.5} width="2.2" height={active ? 6.3 : 2.2} rx="0.6" fill={active ? accentColor : '#5e7269'} />
      {/* Brass tuning knob */}
      <circle cx="20.5" cy="18" r="3.4" fill="#1a3128" stroke="#e6b85c" strokeWidth="1.1" />
      <line x1="20.5" y1="18" x2="22.4" y2="16.4" stroke="#f4ece0" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function KeralaRadioPlayer({
  language,
  stationId,
  enabled,
  globalMuted,
  volume,
  trackTitle,
  onTogglePlay,
  onSelectStation,
  onCycleStation,
  onSetVolume,
  mobileOpen = false,
  onCloseMobile,
}: KeralaRadioPlayerProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const station = getStationById(stationId);
  const isPlaying = enabled && !globalMuted;
  const stationName = language === 'ml' ? station.nameMl : station.name;
  const volumePct = Math.round(volume * 100);

  const labels = {
    radioTitle: language === 'ml' ? 'കേരള റേഡിയോ' : 'Kerala Radio',
    standby: language === 'ml' ? 'നിശബ്ദം' : 'Standby',
    mutedGlobal: language === 'ml' ? 'മ്യൂട്ട് ഓൺ' : 'Audio Muted',
    stations: language === 'ml' ? 'സ്റ്റേഷനുകൾ' : 'Stations',
    volume: language === 'ml' ? 'ശബ്ദം' : 'Volume',
    shortcutHint: language === 'ml' ? 'K ഓൺ/ഓഫ് · N അടുത്ത സ്റ്റേഷൻ' : 'K Power · N Next Station',
  };

  const renderDrawerContent = (isMobileSheet: boolean) => (
    <div
      data-testid="kerala-radio-drawer"
      className={`${
        isMobileSheet
          ? 'w-full'
          : 'w-[392px] mb-2'
      } rounded border border-[var(--nv-border)] bg-[#0f1d18]/96 shadow-[0_12px_32px_rgba(0,0,0,0.62)] overflow-hidden`}
    >
      <div className="px-3.5 py-2.5 border-b border-[var(--nv-border)] flex items-center justify-between gap-2 bg-[#142720]">
        <div className="flex items-center gap-2 min-w-0">
          <Radio className="w-4 h-4 text-[var(--nv-gold)] shrink-0" />
          <span className="font-display text-sm font-bold text-[var(--nv-cream)] truncate">
            {labels.radioTitle}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono-num text-[var(--nv-muted)] whitespace-nowrap">
            {station.frequency} {station.band}
          </span>
          {isMobileSheet && onCloseMobile ? (
            <button
              type="button"
              aria-label="Close Kerala Radio"
              onClick={(e) => {
                e.currentTarget.blur();
                onCloseMobile();
              }}
              className="h-7 w-7 rounded border border-[var(--nv-border)] bg-[#0f1d18] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Collapse station list"
              onClick={(e) => {
                e.currentTarget.blur();
                setDrawerOpen(false);
              }}
              className="h-7 w-7 rounded border border-[var(--nv-border)] bg-[#0f1d18] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Station List */}
      <div className="divide-y divide-[var(--nv-border)]/60 max-h-[340px] overflow-y-auto nv-scroll">
        {KERALA_RADIO_STATIONS.map((st) => {
          const selected = st.id === station.id;
          const title = language === 'ml' ? st.nameMl : st.name;
          const sub = language === 'ml' ? st.subtitleMl : st.subtitle;
          return (
            <button
              key={st.id}
              type="button"
              aria-pressed={selected}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectStation(st.id);
              }}
              className={`w-full px-3.5 py-2.5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                selected ? 'bg-[#1c372c]' : 'hover:bg-[#152921]'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className="font-mono-num font-bold shrink-0"
                    style={{ color: selected ? st.accentColor : '#e6b85c' }}
                  >
                    {st.frequency} {st.band}
                  </span>
                  <span className="text-[var(--nv-muted)]" aria-hidden="true">·</span>
                  <span className={`font-semibold truncate ${selected ? 'text-[var(--nv-cream)]' : 'text-[#d9dfd9]'}`}>
                    {title}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--nv-muted)] truncate mt-0.5">
                  {sub} · {st.instruments}
                </div>
              </div>
              <span className="text-[11px] font-medium shrink-0 text-[var(--nv-gold)]">
                {selected ? (isPlaying ? (language === 'ml' ? 'ഓൺ' : 'On Air') : labels.standby) : st.region}
              </span>
            </button>
          );
        })}
      </div>

      {/* Volume & Power Controls */}
      <div className="px-3.5 py-2.5 border-t border-[var(--nv-border)] bg-[#11221c] flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label={enabled ? 'Turn radio off' : 'Turn radio on'}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePlay();
            }}
            className={`h-8 px-2.5 rounded border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              enabled
                ? 'border-[var(--nv-gold)] bg-[#233d31] text-[var(--nv-cream)]'
                : 'border-[var(--nv-border)] bg-[#0f1d18] text-[var(--nv-muted)]'
            }`}
          >
            {enabled ? <Pause className="w-3.5 h-3.5 text-[var(--nv-gold)]" /> : <Play className="w-3.5 h-3.5" />}
            <span>{enabled ? (language === 'ml' ? 'നിർത്തുക' : 'Pause') : (language === 'ml' ? 'തുടങ്ങുക' : 'Play')}</span>
          </button>

          <Volume2 className="w-3.5 h-3.5 text-[var(--nv-muted)] shrink-0" aria-hidden="true" />
          <label className="sr-only" htmlFor={isMobileSheet ? 'nv-radio-vol-mobile' : 'nv-radio-vol-desktop'}>
            {labels.volume}
          </label>
          <input
            id={isMobileSheet ? 'nv-radio-vol-mobile' : 'nv-radio-vol-desktop'}
            type="range"
            min={0}
            max={100}
            step={5}
            value={volumePct}
            aria-label="Radio volume"
            onChange={(e) => {
              onSetVolume(Number(e.target.value) / 100);
            }}
            onMouseUp={(e) => e.currentTarget.blur()}
            className="flex-1 accent-[#e6b85c] cursor-pointer h-1.5"
          />
          <span className="font-mono-num text-[11px] text-[var(--nv-cream)] w-9 text-right shrink-0">
            {volumePct}%
          </span>
        </div>

        <div className="flex items-center justify-between text-[10px] text-[var(--nv-muted)]">
          <span className="truncate">{station.instruments}</span>
          <span className="shrink-0">{labels.shortcutHint}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Compact Radio Mini-Deck + Upward Station Drawer */}
      <div className="hidden md:flex flex-col items-start relative">
        {drawerOpen && renderDrawerContent(false)}

        <div
          data-testid="kerala-radio-deck"
          className="w-[392px] px-3 py-2 rounded border border-[var(--nv-border)] bg-[#0f1d18]/94 shadow-[0_6px_18px_rgba(0,0,0,0.48)] flex items-center gap-2.5"
        >
          <RadioDialEmblem active={isPlaying} accentColor={station.accentColor} />

          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1.5 text-xs">
              <span
                data-testid="kerala-radio-freq"
                className="font-mono-num font-bold shrink-0"
                style={{ color: station.accentColor }}
              >
                {station.frequency} {station.band}
              </span>
              <span className="text-[var(--nv-muted)]" aria-hidden="true">·</span>
              <span
                data-testid="kerala-radio-station"
                className="font-semibold text-[var(--nv-cream)] truncate"
              >
                {stationName}
              </span>
            </div>
            <div className="text-[11px] text-[var(--nv-muted)] truncate mt-0.5">
              {globalMuted
                ? labels.mutedGlobal
                : !enabled
                ? `${labels.standby} · ${station.instruments}`
                : trackTitle}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Previous radio station"
              title="Previous Station"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleStation(-1);
              }}
              className="h-7 w-7 rounded border border-[var(--nv-border)] bg-[#14261f] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={enabled ? 'Turn radio off' : 'Turn radio on'}
              title={enabled ? 'Turn Radio Off [K]' : 'Turn Radio On [K]'}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePlay();
              }}
              className={`h-7 w-7 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                isPlaying
                  ? 'border-[var(--nv-gold)] bg-[#223c31] text-[var(--nv-gold)]'
                  : 'border-[var(--nv-border)] bg-[#14261f] text-[var(--nv-cream)] hover:border-[var(--nv-gold)]'
              }`}
            >
              {enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Next radio station"
              title="Next Station [N]"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleStation(1);
              }}
              className="h-7 w-7 rounded border border-[var(--nv-border)] bg-[#14261f] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-expanded={drawerOpen}
              aria-label={drawerOpen ? 'Close Kerala radio stations' : 'Open Kerala radio stations'}
              title={labels.stations}
              onClick={(e) => {
                e.currentTarget.blur();
                setDrawerOpen((v) => !v);
              }}
              className="h-7 w-7 rounded border border-[var(--nv-border)] bg-[#14261f] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] transition-colors cursor-pointer"
            >
              {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Radio Sheet (opened from HUD top bar so TouchControls stay unobstructed) */}
      {mobileOpen && (
        <div className="fixed top-[146px] inset-x-3 z-20 md:hidden pointer-events-auto">
          {renderDrawerContent(true)}
        </div>
      )}
    </>
  );
}
