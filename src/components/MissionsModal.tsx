import { NATTUVERSE_MISSIONS, MissionStore } from '../systems/missionEngine';
import { NATTUVERSE_RACES, RaceState } from '../systems/raceEngine';
import { NATTUVERSE_CHARACTERS, CharacterId } from '../systems/characterSystem';
import { Flag, Trophy, Users, X, CheckCircle2, Lock } from 'lucide-react';

interface MissionsModalProps {
  missionStore: MissionStore;
  raceState: RaceState | null;
  raceBestTimes: Record<string, number>;
  activeCharacterId: CharacterId;
  onAcceptMission: (missionId: string) => void;
  onAbandonMission: () => void;
  onStartRace: (raceId: string) => void;
  onStopRace: () => void;
  onSwitchCharacter: (id: CharacterId) => void;
  onClose: () => void;
}

export function MissionsModal({
  missionStore,
  raceState,
  raceBestTimes,
  activeCharacterId,
  onAcceptMission,
  onAbandonMission,
  onStartRace,
  onStopRace,
  onSwitchCharacter,
  onClose,
}: MissionsModalProps) {
  return (
    <div className="fixed inset-0 z-40 bg-[#08100d]/90 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#0e1a15] border border-[var(--nv-border)] rounded-md flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--nv-border)] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--nv-cream)]">
              Stories, Races & Crew
            </h2>
            <p className="text-xs text-[var(--nv-muted)]">
              Optional story missions, fair skill races, and 3 switchable protagonists
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close missions panel"
            className="h-8 w-8 rounded border border-[var(--nv-border)] flex items-center justify-center text-[var(--nv-cream)] hover:border-[var(--nv-gold)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto nv-scroll p-5 space-y-6">
          {/* Lead Cast Switcher */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">
              <Users className="w-3.5 h-3.5" />
              Protagonists
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {NATTUVERSE_CHARACTERS.map((ch) => {
                const active = ch.id === activeCharacterId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSwitchCharacter(ch.id)}
                    className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--nv-gold)] bg-[#1f342b]'
                        : 'border-[var(--nv-border)] bg-white/5 hover:border-white/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-[var(--nv-cream)]">{ch.name}</span>
                      <span className="text-[10px] font-mono-num uppercase" style={{ color: ch.accentHex }}>
                        {active ? 'Active' : 'Switch'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--nv-muted)] mt-0.5">{ch.role}</div>
                    <p className="text-[11px] text-[#cad4cf] mt-1.5 leading-snug">{ch.bio}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Fair Circuit Race */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">
              <Trophy className="w-3.5 h-3.5" />
              Festival Circuit Races
            </div>
            {NATTUVERSE_RACES.map((track) => {
              const running = raceState?.active && raceState.trackId === track.id;
              const best = raceBestTimes[track.id];
              return (
                <div
                  key={track.id}
                  className="p-3.5 rounded border border-[var(--nv-border)] bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-display font-bold text-sm text-[var(--nv-cream)]">{track.name}</div>
                    <div className="text-xs text-[var(--nv-muted)] mt-0.5">
                      {track.laps} laps · {track.checkpoints.length} ordered gates · Fixed skill reward +{track.rewardCredits} credits
                      {best !== undefined ? ` · Best: ${best.toFixed(1)}s` : ''}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {running ? (
                      <button
                        type="button"
                        onClick={onStopRace}
                        className="h-9 px-4 rounded border border-[#d46542] text-xs font-semibold text-[#ffd7cf] hover:bg-[#3d1e16] cursor-pointer"
                      >
                        Stop Race
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onStartRace(track.id);
                          onClose();
                        }}
                        className="h-9 px-4 rounded bg-[var(--nv-gold)] text-[#101c18] font-display font-bold text-xs uppercase tracking-[0.1em] hover:bg-[#f4c96b] cursor-pointer"
                      >
                        Start Race
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Missions */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--nv-gold)] font-semibold">
              <Flag className="w-3.5 h-3.5" />
              Missions
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {NATTUVERSE_MISSIONS.map((m) => {
                const st = missionStore.states[m.mission_id];
                const status = st?.status ?? 'AVAILABLE';
                const isActive = status === 'ACTIVE';
                const isDone = status === 'COMPLETED';
                const isLocked = status === 'LOCKED';
                return (
                  <div
                    key={m.mission_id}
                    className={`p-4 rounded border flex flex-col justify-between gap-3 ${
                      isActive
                        ? 'border-[var(--nv-gold)] bg-[#1f342b]'
                        : 'border-[var(--nv-border)] bg-white/5'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--nv-gold)] font-semibold">
                          {m.chapter}
                        </span>
                        <span className="text-[10px] font-mono-num uppercase flex items-center gap-1 text-[var(--nv-muted)]">
                          {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--nv-emerald)]" />}
                          {isLocked && <Lock className="w-3 h-3" />}
                          {status}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-[var(--nv-cream)]">{m.title}</h3>
                      <p className="text-xs text-[#cad4cf] leading-snug">{m.description}</p>
                      <div className="text-[11px] text-[var(--nv-muted)] pt-1">
                        Reward: +{m.rewards.credits} credits{isDone ? ' (claimed)' : ''}
                        {m.rewards.unlock_label ? ` · ${m.rewards.unlock_label}` : ''}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {isActive ? (
                        <button
                          type="button"
                          onClick={onAbandonMission}
                          className="h-8 px-3 rounded border border-[#d46542]/80 text-xs text-[#ffd7cf] hover:bg-[#3a1f18] cursor-pointer"
                        >
                          Abandon
                        </button>
                      ) : !isLocked ? (
                        <button
                          type="button"
                          onClick={() => {
                            onAcceptMission(m.mission_id);
                            onClose();
                          }}
                          className="h-8 px-4 rounded bg-[var(--nv-gold)] text-[#101c18] font-display font-bold text-xs uppercase tracking-[0.08em] hover:bg-[#f4c96b] cursor-pointer"
                        >
                          {isDone ? 'Replay' : 'Accept'}
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--nv-muted)]">
                          Complete Chapter 1 first
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
