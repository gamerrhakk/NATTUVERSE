import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EngineHudSnapshot,
  EngineTimePreset,
  EngineWeatherId,
  FictionalBorderMode,
  NattuverseEngine,
} from './game/NattuverseEngine';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHUD } from './components/GameHUD';
import { FictionalWorldMapModal } from './components/FictionalWorldMapModal';
import { MissionsModal } from './components/MissionsModal';
import { GarageModal } from './components/GarageModal';
import { SettingsModal } from './components/SettingsModal';
import { TouchControls } from './components/TouchControls';
import { PauseModal } from './components/PausePhotoModals';
import { VehicleInput } from './physics/vehiclePhysics';
import { VehicleTune, createDefaultTune, getVehicleSpec } from './data/vehicles';
import { QualityTierId } from './data/sources';
import { CharacterId } from './systems/characterSystem';
import { MissionStore, createInitialMissionStore } from './systems/missionEngine';

const FICTIONAL_SAVE_KEY = 'nattuverse_fictional_save_v1';

interface FictionalSaveData {
  selectedVehicleId?: string;
  tunes?: Record<string, VehicleTune>;
  credits?: number;
  totalKmDriven?: number;
  activeCharacterId?: CharacterId;
  missionStore?: MissionStore;
  discoveredDistrictIds?: string[];
  raceBestTimes?: Record<string, number>;
  borderMode?: FictionalBorderMode;
  timePreset?: EngineTimePreset;
  weather?: EngineWeatherId;
  qualityTier?: QualityTierId;
  cameraMode?: 'chase' | 'far' | 'hood' | 'orbit';
  muted?: boolean;
}

function loadFictionalSave(): FictionalSaveData {
  try {
    const raw = window.localStorage.getItem(FICTIONAL_SAVE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as FictionalSaveData;
  } catch {
    return {};
  }
}

function persistFictionalSave(data: FictionalSaveData): void {
  try {
    window.localStorage.setItem(FICTIONAL_SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

type ScreenState = 'title' | 'playing' | 'paused';
type ModalState = 'none' | 'map' | 'missions' | 'garage' | 'settings';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NattuverseEngine | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  const [screen, setScreen] = useState<ScreenState>('title');
  const [modal, setModal] = useState<ModalState>('none');
  const [hud, setHud] = useState<EngineHudSnapshot | null>(null);
  const [localTunes, setLocalTunes] = useState<Record<string, VehicleTune>>(() => loadFictionalSave().tunes ?? {});
  const [webglError, setWebglError] = useState<string | null>(null);

  const screenRef = useRef<ScreenState>('title');
  const modalRef = useRef<ModalState>('none');
  screenRef.current = screen;
  modalRef.current = modal;

  // Sync body dataset for clean state tracking
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  const startGame = useCallback(() => {
    setModal('none');
    setScreen('playing');
    engineRef.current?.setViewMode('playing');
  }, []);

  const openModal = useCallback((next: ModalState) => {
    setModal(next);
    if (next === 'garage') {
      engineRef.current?.setViewMode('garage');
    } else if (next === 'none') {
      engineRef.current?.setViewMode(screenRef.current === 'playing' ? 'playing' : screenRef.current);
    } else {
      engineRef.current?.setViewMode('paused');
    }
  }, []);

  const closeModal = useCallback(() => {
    setModal('none');
    engineRef.current?.setViewMode(screenRef.current === 'playing' ? 'playing' : screenRef.current);
  }, []);

  const handlePauseToggle = useCallback(() => {
    if (modalRef.current !== 'none') {
      closeModal();
      return;
    }
    if (screenRef.current === 'playing') {
      setScreen('paused');
      engineRef.current?.setViewMode('paused');
    } else if (screenRef.current === 'paused') {
      setScreen('playing');
      engineRef.current?.setViewMode('playing');
    }
  }, [closeModal]);

  // Mount isolated 3D NATTUVERSE Engine once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const saved = loadFictionalSave();

    try {
      const engine = new NattuverseEngine({
        container: el,
        initialVehicleId: saved.selectedVehicleId ?? 'kaveri-rs',
        initialTunes: saved.tunes,
        initialCredits: saved.credits ?? 600,
        initialQualityTier: saved.qualityTier ?? 'high',
        initialTimePreset: saved.timePreset ?? 'golden',
        initialWeather: saved.weather ?? 'sunny',
        initialBorderMode: saved.borderMode ?? 'region',
        initialCameraMode: saved.cameraMode ?? 'chase',
        initialMuted: saved.muted ?? false,
        initialCharacterId: saved.activeCharacterId ?? 'ilan_dev',
        initialMissionStore: saved.missionStore ?? createInitialMissionStore(),
        initialDiscoveredDistricts: saved.discoveredDistrictIds ?? ['perunila'],
        initialTotalKm: saved.totalKmDriven ?? 0,
        initialRaceBestTimes: saved.raceBestTimes ?? {},
        onHudUpdate: (snap) => setHud(snap),
        onPersistState: () => {
          if (engineRef.current) {
            persistFictionalSave(engineRef.current.getPersistableState());
          }
        },
      });
      engineRef.current = engine;

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        setScreen('playing');
        engine.setViewMode('playing');
      } else {
        engine.setViewMode('title');
      }
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL view.');
    }

    return () => {
      if (engineRef.current) {
        persistFictionalSave(engineRef.current.getPersistableState());
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, []);

  // Recompute vehicle input cleanly from active key set
  const syncKeysToEngine = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const k = keysRef.current;
    const up = k.has('KeyW') || k.has('ArrowUp');
    const down = k.has('KeyS') || k.has('ArrowDown');
    const left = k.has('KeyA') || k.has('ArrowLeft');
    const right = k.has('KeyD') || k.has('ArrowRight');
    const handbrake = k.has('Space') || k.has('ShiftLeft') || k.has('ShiftRight');

    eng.setInput({
      throttle: up ? 1 : 0,
      brake: down ? 1 : 0,
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      handbrake: handbrake ? 1 : 0,
    });
  }, []);

  // Global keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (screenRef.current === 'title' && modalRef.current === 'none') {
        if (e.code === 'Enter' || e.code === 'Space') {
          startGame();
        }
        return;
      }
      if (e.repeat) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        handlePauseToggle();
        return;
      }
      if (e.code === 'KeyM') {
        if (modalRef.current === 'map') closeModal();
        else openModal('map');
        return;
      }
      if (e.code === 'KeyJ') {
        if (modalRef.current === 'missions') closeModal();
        else openModal('missions');
        return;
      }
      if (e.code === 'KeyG') {
        if (modalRef.current === 'garage') closeModal();
        else openModal('garage');
        return;
      }
      if (e.code === 'KeyC' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.cycleCameraMode();
        return;
      }
      if (e.code === 'KeyF' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.toggleOnFoot();
        return;
      }
      if (e.code === 'KeyR' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.resetVehicle();
        return;
      }
      if (e.code === 'KeyH' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.playHorn();
        return;
      }
      if (e.code === 'KeyL' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.toggleHeadlights();
        return;
      }
      if (e.code === 'KeyQ' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.toggleTurnSignal('left');
        return;
      }
      if (e.code === 'KeyE' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.toggleTurnSignal('right');
        return;
      }
      if (e.code === 'KeyZ' && screenRef.current === 'playing' && modalRef.current === 'none') {
        engineRef.current?.toggleTurnSignal('hazard');
        return;
      }

      keysRef.current.add(e.code);
      syncKeysToEngine();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      syncKeysToEngine();
    };

    const onBlur = () => {
      keysRef.current.clear();
      syncKeysToEngine();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [closeModal, handlePauseToggle, openModal, startGame, syncKeysToEngine]);

  const handleTouchControl = useCallback((field: keyof VehicleInput, value: number) => {
    engineRef.current?.setInput({ [field]: value });
  }, []);

  const selectedVehicleId = hud?.selectedVehicleId ?? 'kaveri-rs';
  const currentTune: VehicleTune =
    localTunes[selectedVehicleId] ?? createDefaultTune(getVehicleSpec(selectedVehicleId));

  const handleUpdateTune = useCallback(
    (patch: Partial<VehicleTune>) => {
      setLocalTunes((prev) => {
        const base = prev[selectedVehicleId] ?? createDefaultTune(getVehicleSpec(selectedVehicleId));
        return { ...prev, [selectedVehicleId]: { ...base, ...patch } };
      });
      engineRef.current?.updateTune(patch);
    },
    [selectedVehicleId]
  );

  const handleResetTune = useCallback(() => {
    const def = createDefaultTune(getVehicleSpec(selectedVehicleId));
    setLocalTunes((prev) => ({ ...prev, [selectedVehicleId]: def }));
    engineRef.current?.resetTune();
  }, [selectedVehicleId]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0c1a15]">
      {/* Live 3D World Viewport */}
      <div ref={containerRef} className="w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 bg-[#0d1814] flex items-center justify-center p-6 text-center">
          <div className="max-w-sm space-y-2 border border-[var(--nv-border)] bg-[#13241d] rounded p-5">
            <h2 className="font-display text-lg font-bold text-[var(--nv-cream)]">3D View Unavailable</h2>
            <p className="text-xs text-[var(--nv-muted)]">{webglError}</p>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {screen === 'title' && modal === 'none' && (
        <TitleOverlay
          onPlay={startGame}
          onOpenMap={() => openModal('map')}
          onOpenGarage={() => openModal('garage')}
        />
      )}

      {/* Live Minimal HUD */}
      {screen === 'playing' && modal === 'none' && hud && (
        <>
          <GameHUD
            hud={hud}
            onOpenMap={() => openModal('map')}
            onOpenMissions={() => openModal('missions')}
            onOpenGarage={() => openModal('garage')}
            onCycleCamera={() => engineRef.current?.cycleCameraMode()}
            onToggleWalk={() => engineRef.current?.toggleOnFoot()}
            onResetVehicle={() => engineRef.current?.resetVehicle()}
            onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
            onToggleSignal={(mode) => engineRef.current?.toggleTurnSignal(mode)}
            onOpenSettings={() => openModal('settings')}
            onPause={() => handlePauseToggle()}
            onSwitchCharacter={(id) => engineRef.current?.switchCharacter(id)}
          />
          <TouchControls onControl={handleTouchControl} />
        </>
      )}

      {/* Pause Menu */}
      {screen === 'paused' && modal === 'none' && (
        <PauseModal
          language="en"
          onResume={() => {
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onRestart={() => {
            engineRef.current?.resetVehicle();
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onOpenGarage={() => openModal('garage')}
          onOpenMap={() => openModal('map')}
          onBackToTitle={() => {
            setScreen('title');
            engineRef.current?.setViewMode('title');
          }}
        />
      )}

      {/* Fictional 14-District World Map */}
      {modal === 'map' && hud && (
        <FictionalWorldMapModal
          playerX={hud.x}
          playerZ={hud.z}
          playerHeading={hud.heading}
          discoveredDistrictIds={hud.discoveredDistrictIds}
          activeObjectiveX={hud.activeObjectiveX}
          activeObjectiveZ={hud.activeObjectiveZ}
          onTravelToLandmark={(id) => {
            engineRef.current?.travelToLandmark(id);
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onTravelToDistrict={(id) => {
            engineRef.current?.travelToDistrict(id);
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onPreviewRouteNode={(nodeId) => {
            engineRef.current?.previewRouteToNode(nodeId);
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onClose={closeModal}
        />
      )}

      {/* Missions, Circuit Races & Protagonists */}
      {modal === 'missions' && hud && (
        <MissionsModal
          missionStore={hud.missionStore}
          raceState={hud.raceState}
          raceBestTimes={hud.raceBestTimes}
          activeCharacterId={hud.activeCharacterId}
          onAcceptMission={(id) => {
            engineRef.current?.acceptMission(id);
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onAbandonMission={() => engineRef.current?.abandonMission()}
          onStartRace={(id) => {
            engineRef.current?.startRace(id);
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
          onStopRace={() => engineRef.current?.stopRace()}
          onSwitchCharacter={(id) => engineRef.current?.switchCharacter(id)}
          onClose={closeModal}
        />
      )}

      {/* Tuning Garage */}
      {modal === 'garage' && hud && (
        <GarageModal
          selectedVehicleId={hud.selectedVehicleId}
          currentTune={currentTune}
          credits={hud.credits}
          glbVehicles={hud.glbVehicles}
          onSelectVehicle={(id) => engineRef.current?.setVehicle(id)}
          onUpdateTune={handleUpdateTune}
          onResetTune={handleResetTune}
          onClose={() => {
            setModal('none');
            setScreen('playing');
            engineRef.current?.setViewMode('playing');
          }}
        />
      )}

      {/* Settings */}
      {modal === 'settings' && hud && (
        <SettingsModal
          qualityTier={hud.qualityTier}
          timePreset={hud.timePreset}
          weather={hud.weather}
          borderMode={hud.borderMode}
          muted={hud.muted}
          onSetQualityTier={(q) => engineRef.current?.setQualityTier(q)}
          onSetTimePreset={(t) => engineRef.current?.setTimePreset(t)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onSetBorderMode={(b) => engineRef.current?.setBorderMode(b)}
          onToggleMute={() => engineRef.current?.setMuted(!hud.muted)}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

export default App;
