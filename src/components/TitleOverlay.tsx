import { Map as MapIcon, Play, Wrench } from 'lucide-react';

interface TitleOverlayProps {
  onPlay: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
}

export function TitleOverlay({ onPlay, onOpenMap, onOpenGarage }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col items-center justify-between py-10 px-6 bg-gradient-to-b from-[#08120e]/55 via-transparent to-[#08120e]/78">
      {/* Upper minimal brand lockup */}
      <div className="flex flex-col items-center text-center mt-4 sm:mt-8">
        <svg
          width="320"
          height="64"
          viewBox="0 0 320 64"
          aria-label="NATTUVERSE"
          className="w-[260px] sm:w-[340px] h-auto drop-shadow-[0_4px_14px_rgba(0,0,0,0.8)]"
        >
          <path
            d="M36 52 L160 52 L284 52"
            stroke="#e6b85c"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <text
            x="160"
            y="38"
            textAnchor="middle"
            fill="#f4ece0"
            fontSize="40"
            fontWeight="800"
            letterSpacing="6"
            fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
          >
            NATTUVERSE
          </text>
        </svg>
        <p className="text-sm sm:text-base font-medium tracking-[0.18em] uppercase text-[#e6d5b2] hud-stroke mt-1.5">
          Every road has a story.
        </p>
      </div>

      {/* Bottom crisp 3-action dock */}
      <div className="pointer-events-auto flex flex-col items-center gap-4 mb-2">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="h-12 px-8 rounded bg-[var(--nv-gold)] text-[#0e1a15] font-display font-bold text-sm tracking-[0.14em] uppercase flex items-center gap-2.5 shadow-xl hover:bg-[#f4c96b] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Play
          </button>
          <button
            type="button"
            onClick={onOpenMap}
            className="h-12 px-5 rounded border border-[var(--nv-border)] bg-[#0f1c17]/90 text-[var(--nv-cream)] font-display font-semibold text-xs tracking-[0.12em] uppercase flex items-center gap-2 hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <MapIcon className="w-4 h-4 text-[var(--nv-emerald)]" />
            World Map
          </button>
          <button
            type="button"
            onClick={onOpenGarage}
            className="h-12 px-5 rounded border border-[var(--nv-border)] bg-[#0f1c17]/90 text-[var(--nv-cream)] font-display font-semibold text-xs tracking-[0.12em] uppercase flex items-center gap-2 hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <Wrench className="w-4 h-4 text-[var(--nv-gold)]" />
            Garage
          </button>
        </div>

        <p className="text-[11px] text-[#d6ded9] hud-stroke tracking-[0.06em]">
          WASD / Arrows Drive · Space Brake · L Lights · Q/E/Z Signals · F Walk · M Map · J Missions · G Garage · C Camera
        </p>
      </div>
    </div>
  );
}
