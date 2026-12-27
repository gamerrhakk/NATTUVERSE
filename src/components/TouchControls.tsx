import { VehicleInput } from '../physics/vehiclePhysics';
import { ChevronLeft, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';

interface TouchControlsProps {
  onControl: (field: keyof VehicleInput, value: number) => void;
}

export function TouchControls({ onControl }: TouchControlsProps) {
  return (
    <div className="fixed bottom-4 inset-x-3 z-20 flex md:hidden items-end justify-between pointer-events-none">
      {/* Steering buttons left */}
      <div className="flex gap-2 pointer-events-auto">
        <button
          type="button"
          aria-label="Steer left"
          onPointerDown={() => onControl('steer', -1)}
          onPointerUp={() => onControl('steer', 0)}
          onPointerCancel={() => onControl('steer', 0)}
          onPointerLeave={() => onControl('steer', 0)}
          className="w-14 h-14 rounded-md border border-[var(--nv-border)] bg-[var(--nv-surface)] flex items-center justify-center text-[var(--nv-cream)] active:bg-[#223c31]"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Steer right"
          onPointerDown={() => onControl('steer', 1)}
          onPointerUp={() => onControl('steer', 0)}
          onPointerCancel={() => onControl('steer', 0)}
          onPointerLeave={() => onControl('steer', 0)}
          className="w-14 h-14 rounded-md border border-[var(--nv-border)] bg-[var(--nv-surface)] flex items-center justify-center text-[var(--nv-cream)] active:bg-[#223c31]"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {/* Brake & Throttle right */}
      <div className="flex gap-2 pointer-events-auto mb-[76px]">
        <button
          type="button"
          aria-label="Brake or reverse"
          onPointerDown={() => onControl('brake', 1)}
          onPointerUp={() => onControl('brake', 0)}
          onPointerCancel={() => onControl('brake', 0)}
          onPointerLeave={() => onControl('brake', 0)}
          className="w-14 h-14 rounded-md border border-[#d46542]/70 bg-[#2d1813]/92 flex items-center justify-center text-[#ffd7cf] active:bg-[#49251c]"
        >
          <ArrowDown className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Accelerate"
          onPointerDown={() => onControl('throttle', 1)}
          onPointerUp={() => onControl('throttle', 0)}
          onPointerCancel={() => onControl('throttle', 0)}
          onPointerLeave={() => onControl('throttle', 0)}
          className="w-14 h-14 rounded-md border border-[var(--nv-gold)] bg-[#1f3b2e]/92 flex items-center justify-center text-[var(--nv-gold)] active:bg-[#2a5440]"
        >
          <ArrowUp className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
