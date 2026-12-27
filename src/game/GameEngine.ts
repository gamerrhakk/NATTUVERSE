import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  RAIL_X,
  CROSSING_Z_MAIN,
  CROSSING_Z_SOUTH,
  TRAFFIC_LOOP_MAIN,
  TRAFFIC_LOOP_INNER,
  WORLD_BOUNDS,
  RoadPoint,
  groundHeightAt,
  surfaceTypeAt,
} from '../world/coordinates';
import { createProceduralTextures, ProceduralTexturePack } from '../world/textures';
import { buildKeralaWorld, BuiltKeralaWorld, NpcRole } from '../world/worldBuilder';
import { buildArticulatedNpc, ArticulatedNpcRig } from '../world/npcMesh';
import { createAtmosphericSkyDome, SkyDomeRig } from '../world/skyDome';
import {
  BuiltRealTileWorld,
  RealMinimapData,
  buildRealTownTileWorld,
  fetchRealTileIndex,
  fetchRealTownTile,
} from '../world/realTileEngine';
import { fetchLiveKeralaTile } from '../world/liveKeralaTiles';
import {
  RealTileMeta,
  RealTownTileData,
  isPointInsideAnyBuildingBox,
  matchRealTileId,
} from '../world/realTileGeometry';
import {
  BorderMode,
  KERALA_BORDER_POLYGON,
  isPointInsideKeralaBorder,
  isPointInsidePolygon,
  nearestInwardBorderNormal,
} from '../data/keralaBoundary';
import { KERALA_DISTRICT_BOUNDARIES } from '../data/keralaRoadNetwork';
import {
  VehicleState,
  VehicleInput,
  createInitialVehicleState,
  stepVehiclePhysics,
  GroundSample,
  BarrierCheckResult,
} from '../physics/vehiclePhysics';
import { CircleObstacle, resolveVehicleCollisions } from '../physics/collisions';
import {
  AiClimateState,
  AutopilotState,
  computeAutopilotInput,
  createAiClimateState,
  createAutopilotState,
  stepAiClimateDirector,
} from '../systems/aiDirector';
import { buildPlayerVehicleRig, buildTrafficMesh, TrafficVehicleType, VehicleRig } from '../vehicles/vehicleRig';
import { getVehicleSpec, VehicleSpec, VehicleTune, createDefaultTune } from '../data/vehicles';
import {
  EcosystemVehicleSpec,
  getEcosystemVehicle,
} from '../data/vehicleEcosystem';
import { buildEcosystemVehicleMesh } from '../vehicles/vehicleFactory';
import { LANDMARK_POIS, MISSIONS, LandmarkPOI, MissionDef, LanguageCode } from '../data/missions';
import { QUALITY_PROFILES, QualityModeId, QualityTierId } from '../data/sources';
import { AutoGraphicsController, DeviceHints } from '../systems/autoGraphics';
import type { ChunkStreamStats } from '../world/chunkStreamer';
import { evaluateCrossingSchedule, CrossingPhase, getConstructionStageForDay } from '../systems/construction';
import { resolveNPCReaction, decayAttitude, NPCMood } from '../systems/npcTraffic';
import { getAtmosphere, WEATHER_PARAMS, SEASON_PROFILES, RainSystem } from '../systems/weather';
import { ProceduralAudio } from '../systems/audio';
import { SaveData, TripEntry, loadSave, persistSave, TimePresetId, WeatherId, SeasonId } from '../systems/saveSystem';
import { KERALA_DISTRICTS } from '../data/districts';
import {
  BIOME_LABELS,
  KERALA_PLACES,
  getNearestPlaces,
  getPlaceById,
  haversineKm,
} from '../data/gazetteer';
import { BIOME_VISUAL_PROFILES } from '../world/biomeHubs';
import {
  clampRadioVolume,
  getAdjacentStationId,
  getCurrentProgramTitle,
  getStationById,
} from '../data/radioStations';

export type GameMode = 'title' | 'playing' | 'paused' | 'garage' | 'map' | 'photo' | 'settings';
export type CameraMode = 'chase' | 'far' | 'hood' | 'orbit';

export interface TrafficBlip {
  x: number;
  z: number;
  type: TrafficVehicleType;
}

export interface ToastMessage {
  id: number;
  title: string;
  body: string;
  tone: 'info' | 'success' | 'warn';
}

export interface HudSnapshot {
  mode: GameMode;
  speedKmh: number;
  gear: number;
  rpm: number;
  surface: string;
  wetness: number;
  assistActive: boolean;
  heading: number;
  playerX: number;
  playerZ: number;
  cameraMode: CameraMode;
  credits: number;
  discoveredIds: string[];
  completedMissionIds: string[];
  activeMissionId: string | null;
  activeMissionPickedUp: boolean;
  objectiveLabel: string;
  objectiveX: number | null;
  objectiveZ: number | null;
  objectiveDistanceM: number | null;
  crossingPhase: CrossingPhase;
  crossingWarningNear: boolean;
  worldDay: number;
  constructionStageLabel: string;
  selectedVehicleId: string;
  currentTune: VehicleTune;
  qualityMode: QualityModeId;
  qualityTier: QualityTierId;
  chunkStats: ChunkStreamStats;
  webglLost: boolean;
  language: LanguageCode;
  muted: boolean;
  weather: WeatherId;
  timePreset: TimePresetId;
  season: SeasonId;
  trafficBlips: TrafficBlip[];
  toast: ToastMessage | null;
  discoveryCard: LandmarkPOI | null;
  fps: number;
  activePlaceId: string;
  activePlaceName: string;
  activePlaceMl: string;
  activeDistrictName: string;
  activeLat: number;
  activeLon: number;
  activeElevationM: number;
  activeBiomeLabel: string;
  totalKmDriven: number;
  favoritePlaceIds: string[];
  tripHistory: TripEntry[];
  radioEnabled: boolean;
  radioStationId: string;
  radioVolume: number;
  radioTrackTitle: string;
  realTileMode: boolean;
  realTileLoading: boolean;
  availableRealTileId: string | null;
  realTileBuildingCount: number;
  realTileRoadCount: number;
  realTileLabel: string;
  realTileSource: 'openfreemap_dem' | 'offline_osm' | null;
  realMinimap: RealMinimapData | null;
  activeDistrictHasRailway: boolean;
  activeDistrictHasSeaCoast: boolean;
  aiAutopilot: boolean;
  aiDriveStatus: string;
  aiClimateEnabled: boolean;
  aiClimateSummary: string;
  aiPlanLoading: boolean;
  onFootMode: boolean;
  sirenActive: boolean;
  activeHasEmergencyLights: boolean;
  activeVehicleDisplayName: string;
  activeSoundProfile: string;
  borderMode: BorderMode;
}

interface TrafficAgent {
  mesh: THREE.Group;
  type: TrafficVehicleType;
  path: RoadPoint[];
  s: number;
  speed: number;
  baseSpeed: number;
  x: number;
  z: number;
  busStopIdx: number; // -1 if moving, 0 or 1 when stopped at eastbound bus shelter
  busStopTimer: number;
  busStopCooldown: number;
}

interface BusStopPassenger {
  npc: ArticulatedNpcRig;
  mode: 'board' | 'alight';
  waitX: number;
  waitZ: number;
  phase: number;
}

interface BusStopBay {
  x: number;
  shelterZ: number;
  curbZ: number;
  doorZ: number;
  activeBus: TrafficAgent | null;
  passengers: BusStopPassenger[];
}

interface NPCActor {
  rig: ArticulatedNpcRig;
  group: THREE.Group;
  umbrella: THREE.Group;
  baseX: number;
  baseZ: number;
  baseY: number;
  baseRotY: number;
  phase: number;
  role: NpcRole;
  mood: NPCMood;
  attitude: number;
  cooldown: number;
}

const DEFAULT_SPAWN = { x: -26, y: 0.1, z: 10, heading: -Math.PI / 2 };

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(rendererStr)) {
        return true;
      }
    }
    const baseRenderer = String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software/i.test(baseRenderer);
  } catch {
    return false;
  }
}

// Articulated NPC helper moved to src/world/npcMesh.ts (buildArticulatedNpc)

export class GameEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private skyDome: SkyDomeRig;
  private tex: ProceduralTexturePack;
  private world: BuiltKeralaWorld;
  private realTileIndex: RealTileMeta[] = [];
  private realTileCache = new Map<string, RealTownTileData>();
  private activeRealTile: BuiltRealTileWorld | null = null;
  private realTileMode = false;
  private realTileLoading = false;
  private rain: RainSystem;
  private audio: ProceduralAudio;
  private isSoftwareGl: boolean;
  private deviceHints: DeviceHints;
  private autoGraphics: AutoGraphicsController;
  private activeTrafficLimit = 9;
  private activeChunkRadius = 1;
  private activeFogScale = 1.0;
  private webglLost = false;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private save: SaveData;
  private mode: GameMode = 'title';
  private activeMissionId: string | null = null;
  private activeMissionPickedUp = false;
  private crossingWaitSeconds = 0;

  private playerState: VehicleState;
  private playerRig: VehicleRig;
  private traffic: TrafficAgent[] = [];
  private busStops: BusStopBay[] = [];
  private npcs: NPCActor[] = [];

  private keys = new Set<string>();
  private touchInput: Partial<VehicleInput> = {};
  private hornTimestamps: number[] = [];

  private simTime = 0;
  private elapsed = 0;
  private physicsAccum = 0;
  private lastFrameMs = 0;
  private lastSnapshotMs = 0;
  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private disposed = false;

  private orbitYaw = 0.65;
  private smoothCamPos = new THREE.Vector3(-42, 10, 24);
  private smoothCamLook = new THREE.Vector3(-12, 1.5, 10);
  private toast: ToastMessage | null = null;
  private toastExpiry = 0;
  private toastSeq = 0;
  private discoveryCard: LandmarkPOI | null = null;
  private lastRainToastState = false;
  private fpsAvg = 60;
  private currentNightFactor = 0;
  private currentWindStrength = 1.0;
  private activeFogExtra = 0;
  private activeDistrictHasRailway = true;
  private activeDistrictHasSeaCoast = true;
  private lastOdomPersistMs = 0;

  // Solid collision feedback + real-time AI driving & Kerala climate engines
  private cameraShake = 0;
  private lastImpactToastMs = 0;
  private aiAutopilot = false;
  private autopilotState: AutopilotState = createAutopilotState();
  private aiClimateEnabled = true;
  private aiClimateState: AiClimateState = createAiClimateState('golden');
  private aiPlanLoading = false;

  // Seamless Kerala border bounds (no inner village clamping!), ecosystem player vehicle & On-Foot mode
  private ecosystemPlayerMesh: THREE.Group | null = null;
  private activeEcosystemSpec: EcosystemVehicleSpec | null = null;
  private ecoWheelAngle = 0;
  private sirenActive = false;
  private onFootMode = false;
  private walkerMesh: THREE.Group | null = null;
  private walkerRig: ArticulatedNpcRig | null = null;
  private walkerX = 0;
  private walkerZ = 0;
  private walkerY = 0;
  private walkerHeading = 0;
  private walkerWalkPhase = 0;
  private lastStreamReCenterMs = 0;

  // Scratch vectors to avoid per-frame allocations
  private tmpDesiredPos = new THREE.Vector3();
  private tmpDesiredLook = new THREE.Vector3();
  private tmpFwd = new THREE.Vector3();
  private tmpRight = new THREE.Vector3();

  constructor(container: HTMLElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.save = loadSave();

    // Pick initial incomplete mission
    this.activeMissionId = this.pickNextIncompleteMission();

    // Build Renderer
    const tempCanvas = document.createElement('canvas');
    const tempGl = tempCanvas.getContext('webgl2') || tempCanvas.getContext('webgl');
    this.isSoftwareGl = tempGl ? detectSoftwareGl(tempGl) : false;
    try {
      tempGl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore cleanup errors
    }

    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
    this.deviceHints = {
      isSoftwareGl: this.isSoftwareGl,
      deviceMemoryGb: nav?.deviceMemory,
      hardwareConcurrency: nav?.hardwareConcurrency,
      isNarrowViewport: (container.clientWidth || window.innerWidth) < 768,
    };
    this.autoGraphics = new AutoGraphicsController(this.save.qualityMode, this.deviceHints, this.save.qualityTier);
    const initialTier = this.autoGraphics.getTier();
    this.save.qualityTier = initialTier;
    const quality = QUALITY_PROFILES[initialTier];
    this.activeTrafficLimit = quality.maxTraffic;
    this.activeChunkRadius = quality.chunkRadius;
    this.activeFogScale = quality.fogScale;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialTier !== 'lite',
      powerPreference: this.isSoftwareGl ? 'default' : 'high-performance',
      preserveDrawingBuffer: false,
    });
    // Double-check actual renderer context in case probe differed
    if (!this.isSoftwareGl && detectSoftwareGl(this.renderer.getContext())) {
      this.isSoftwareGl = true;
      this.deviceHints.isSoftwareGl = true;
      this.autoGraphics.setMode(this.save.qualityMode, this.deviceHints);
      this.save.qualityTier = this.autoGraphics.getTier();
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    const activeQuality = QUALITY_PROFILES[this.save.qualityTier];
    const capDpr = this.isSoftwareGl ? 1 : activeQuality.pixelRatioCap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, capDpr));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const shadowsOk = !this.isSoftwareGl && activeQuality.shadowsEnabled;
    this.renderer.shadowMap.enabled = shadowsOk;
    if (shadowsOk) {
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.appendChild(this.renderer.domElement);

    // Build Scene & Atmosphere
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xd9b386, 0.0025);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0xe3b982);
    this.skyDome = createAtmosphericSkyDome();
    this.scene.add(this.skyDome.mesh);

    this.camera = new THREE.PerspectiveCamera(
      56,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.2,
      this.isSoftwareGl ? Math.min(340, activeQuality.viewDistance) : activeQuality.viewDistance
    );
    this.camera.position.copy(this.smoothCamPos);

    // Subtle PBR environment reflections via RoomEnvironment PMREM (hardware GPU path)
    if (!this.isSoftwareGl) {
      try {
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const room = new RoomEnvironment();
        this.envRT = pmrem.fromScene(room, 0.04);
        this.scene.environment = this.envRT.texture;
        this.scene.environmentIntensity = 0.52;
        room.dispose();
        pmrem.dispose();
      } catch {
        // Proceed cleanly if PMREM unsupported
      }
    }

    // Lighting rig: warm key sun + cool sky/ground hemisphere
    this.hemiLight = new THREE.HemisphereLight(0x9ec0d8, 0x544b3a, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcfa0, 2.35);
    this.sunLight.position.set(-160, 52, 60);
    if (shadowsOk) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(activeQuality.shadowMapSize, activeQuality.shadowMapSize);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 360;
      const d = 80;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Procedural Textures & World
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.tex = createProceduralTextures(maxAniso);
    this.world = buildKeralaWorld(this.tex, this.isSoftwareGl ? 0.65 : activeQuality.foliageScale);
    this.world.landmarks.setConstructionStage(this.save.worldDay);
    this.scene.add(this.world.root);

    // Pooled Rain System (allocated at max capacity once so live quality switches never rebuild buffers)
    const rainMax = this.isSoftwareGl ? 240 : QUALITY_PROFILES.ultra.maxRainDrops;
    this.rain = new RainSystem(rainMax);
    this.rain.setMaxActiveDrops(this.isSoftwareGl ? 180 : activeQuality.maxRainDrops);
    this.scene.add(this.rain.mesh);

    // Player Vehicle
    this.playerState = createInitialVehicleState(
      DEFAULT_SPAWN.x,
      groundHeightAt(DEFAULT_SPAWN.x, DEFAULT_SPAWN.z) + 0.08,
      DEFAULT_SPAWN.z,
      DEFAULT_SPAWN.heading
    );
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const tune = this.save.tunes[spec.id] ?? createDefaultTune(spec);
    this.playerRig = buildPlayerVehicleRig(spec, tune, this.tex.contactShadow, this.tex.plateMap);
    this.scene.add(this.playerRig.root);

    // Spawn full Traffic pool (toggled dynamically per quality tier) & NPCs
    this.buildTrafficPool(this.isSoftwareGl ? 8 : QUALITY_PROFILES.ultra.maxTraffic);
    this.buildNpcActors();
    this.applyQualityProfile(this.save.qualityTier, false);

    // Audio
    this.audio = new ProceduralAudio();
    this.audio.setMuted(this.save.muted);
    this.syncRadioAudio();

    // Apply initial atmosphere, active hub gantry/biome & beacon
    this.applyActiveHubVisuals(this.save.activePlaceId);
    this.applyAtmosphere();
    this.syncMissionBeacon();

    // Check ?autostart=1, optional ?t= seconds, optional ?real=<tileId>, optional ?lat=&lon=, optional ?hub=1
    const params = new URLSearchParams(window.location.search);
    const tParam = Number(params.get('t'));
    if (Number.isFinite(tParam) && tParam > 0) {
      this.simTime = tParam;
    }
    const realParam = params.get('real');
    const hubParam = params.get('hub') === '1';
    const latParam = Number(params.get('lat'));
    const lonParam = Number(params.get('lon'));
    const hasLatLon = Number.isFinite(latParam) && Number.isFinite(lonParam) && latParam > 7 && latParam < 14;

    void fetchRealTileIndex().then((idx) => {
      if (this.disposed) return;
      this.realTileIndex = idx;
      if (hasLatLon) {
        void this.travelToCoordinates(latParam, lonParam, params.get('label') || undefined);
      } else if (realParam) {
        const matched = matchRealTileId(realParam, idx);
        if (matched) void this.enterRealTile(matched);
        else void this.enterRealPlace(this.save.activePlaceId);
      } else if (params.get('autostart') === '1' && !hubParam) {
        void this.enterRealPlace(this.save.activePlaceId);
      }
      this.emitSnapshot(true);
    });
    if (params.get('autostart') === '1') {
      this.setMode('playing');
    } else {
      this.setMode('title');
    }

    // Bind events
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleFirstGesture, { passive: true });
    window.addEventListener('blur', this.clearInputs);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    // Start loop
    this.lastFrameMs = performance.now();
    this.emitSnapshot(true);
    this.scheduleNextFrame();
  }

  private pickNextIncompleteMission(): string | null {
    const done = new Set(this.save.completedMissionIds);
    const next = MISSIONS.find((m) => !done.has(m.id));
    return next ? next.id : null;
  }

  private getActiveMission(): MissionDef | null {
    if (!this.activeMissionId) return null;
    return MISSIONS.find((m) => m.id === this.activeMissionId) ?? null;
  }

  private buildTrafficPool(maxCount: number): void {
    const specs: { type: TrafficVehicleType; color: number; loop: RoadPoint[]; speed: number }[] = [
      { type: 'bus', color: 0xc22723, loop: TRAFFIC_LOOP_MAIN, speed: 9.2 }, // Classic KSRTC red-yellow
      { type: 'truck', color: 0xe86c1f, loop: TRAFFIC_LOOP_MAIN, speed: 8.4 }, // Vibrant saffron Kerala cargo lorry
      { type: 'suv', color: 0x1e66b8, loop: TRAFFIC_LOOP_MAIN, speed: 11.2 }, // Electric blue SUV
      { type: 'auto', color: 0x1b7a4f, loop: TRAFFIC_LOOP_INNER, speed: 7.4 }, // Emerald E-Auto
      { type: 'sedan', color: 0xf0f4f8, loop: TRAFFIC_LOOP_MAIN, speed: 11.6 }, // Pearl white modern sedan
      { type: 'police', color: 0xf2f4f6, loop: TRAFFIC_LOOP_MAIN, speed: 10.4 },
      { type: 'truck', color: 0x1b8a5a, loop: TRAFFIC_LOOP_MAIN, speed: 8.2 }, // Emerald Malabar cargo truck
      { type: 'suv', color: 0xe86b2a, loop: TRAFFIC_LOOP_INNER, speed: 10.8 }, // Sunset orange SUV
      { type: 'bus', color: 0x167856, loop: TRAFFIC_LOOP_MAIN, speed: 8.9 }, // Green Express bus
      { type: 'hatch', color: 0xd9385a, loop: TRAFFIC_LOOP_MAIN, speed: 10.6 }, // Crimson hatch
      { type: 'van', color: 0x2689a8, loop: TRAFFIC_LOOP_INNER, speed: 8.8 }, // Coastal aqua tourist van
      { type: 'auto', color: 0x1f2226, loop: TRAFFIC_LOOP_MAIN, speed: 7.1 }, // Classic black-yellow auto
      { type: 'sedan', color: 0x6248b5, loop: TRAFFIC_LOOP_MAIN, speed: 11.4 }, // Royal indigo sedan
      { type: 'truck', color: 0xc42f2a, loop: TRAFFIC_LOOP_INNER, speed: 8.0 }, // Crimson timber lorry
      { type: 'hatch', color: 0xf0b830, loop: TRAFFIC_LOOP_INNER, speed: 10.2 }, // Kasavu gold hatch
      { type: 'suv', color: 0x1c8c62, loop: TRAFFIC_LOOP_MAIN, speed: 10.9 }, // Forest emerald SUV
      { type: 'van', color: 0xe6dfd3, loop: TRAFFIC_LOOP_MAIN, speed: 9.0 },
      { type: 'hatch', color: 0x2f74c0, loop: TRAFFIC_LOOP_MAIN, speed: 10.8 },
      { type: 'sedan', color: 0xb8333a, loop: TRAFFIC_LOOP_INNER, speed: 11.5 },
    ];
    const count = Math.min(maxCount, specs.length);
    for (let i = 0; i < count; i++) {
      const cfg = specs[i];
      const mesh = buildTrafficMesh(cfg.type, cfg.color);
      this.scene.add(mesh);
      // Offset starting fractions by +0.16 so no AI car spawns directly beside the player at Market Avenue
      const startFrac = (0.16 + (i / Math.max(1, count)) * 0.92) % 1.0;
      const startS = startFrac * (cfg.loop.length - 1);
      const pt = cfg.loop[Math.floor(startS) % cfg.loop.length];
      mesh.position.set(pt.x, groundHeightAt(pt.x, pt.z), pt.z);
      this.traffic.push({
        mesh,
        type: cfg.type,
        path: cfg.loop,
        s: startS,
        speed: cfg.speed,
        baseSpeed: cfg.speed,
        x: pt.x,
        z: pt.z,
        busStopIdx: -1,
        busStopTimer: 0,
        busStopCooldown: i * 1.5,
      });
    }

    // Grounded static parked colorful modern vehicles streamed inside spatial chunks
    for (const p of this.world.parkedVehicleAnchors) {
      const mesh = buildTrafficMesh(p.type, p.color);
      mesh.position.set(p.x, groundHeightAt(p.x, p.z) + 0.02, p.z);
      mesh.rotation.y = p.rotY;
      this.world.chunkManager.addObject(mesh, p.x, p.z);
    }

    // Build articulated waiting / boarding (step-UP) / alighting (step-DOWN) passengers at eastbound bus stops!
    const bayXs = [-14, 49];
    bayXs.forEach((bx, bayIdx) => {
      const passengers: BusStopPassenger[] = [];
      const specsPax: { role: NpcRole; mode: 'board' | 'alight'; dx: number; dz: number }[] = [
        { role: 'commuter', mode: 'board', dx: -1.4, dz: 3.75 },
        { role: 'woman', mode: 'board', dx: 0.4, dz: 3.85 },
        { role: 'tourist', mode: 'alight', dx: 1.8, dz: 3.65 },
        { role: 'worker', mode: 'alight', dx: -2.6, dz: 3.7 },
      ];
      specsPax.forEach((sp, pi) => {
        const npc = buildArticulatedNpc(sp.role, bayIdx * 7 + pi + 20);
        const y = groundHeightAt(bx + sp.dx, sp.dz);
        npc.group.position.set(bx + sp.dx, y, sp.dz);
        npc.group.visible = false; // People removed for now per user request
        this.scene.add(npc.group);
        passengers.push({
          npc,
          mode: sp.mode,
          waitX: bx + sp.dx,
          waitZ: sp.dz,
          phase: bayIdx * 2.1 + pi * 1.3,
        });
      });
      this.busStops.push({
        x: bx,
        shelterZ: 2.85,
        curbZ: 4.15,
        doorZ: 6.32,
        activeBus: null,
        passengers,
      });
    });
  }

  private buildNpcActors(): void {
    this.world.npcAnchors.forEach((anchor, idx) => {
      const rig = buildArticulatedNpc(anchor.role, idx);
      const y = groundHeightAt(anchor.x, anchor.z);
      rig.group.position.set(anchor.x, y, anchor.z);
      rig.group.rotation.y = anchor.rotY;
      rig.group.visible = false; // People removed for now per user request
      this.scene.add(rig.group);
      this.npcs.push({
        rig,
        group: rig.group,
        umbrella: rig.umbrella,
        baseX: anchor.x,
        baseZ: anchor.z,
        baseY: y,
        baseRotY: anchor.rotY,
        phase: idx * 1.15,
        role: anchor.role,
        mood: 'CALM',
        attitude: 0,
        cooldown: 0,
      });
    });
  }

  private applyAtmosphere(): void {
    const atm = getAtmosphere(this.save.timePreset, this.save.weather, this.save.season);
    const wp = WEATHER_PARAMS[this.save.weather];
    // Apply subtle regional biome color tint to sky & fog so districts look unmistakably distinct!
    const activePlace = getPlaceById(this.save.activePlaceId);
    const skyCol = new THREE.Color(atm.skyColor);
    const fogCol = new THREE.Color(atm.fogColor);
    const zenCol = new THREE.Color(atm.zenithColor);
    if (activePlace.biome === 'highland_ghat') {
      skyCol.lerp(new THREE.Color(0xc5ddd8), 0.34);
      fogCol.lerp(new THREE.Color(0xbad4ce), 0.38);
      zenCol.lerp(new THREE.Color(0x6e9d9e), 0.3);
    } else if (activePlace.biome === 'malabar_heritage' || activePlace.biome === 'palakkad_plain') {
      skyCol.lerp(new THREE.Color(0xf4cfa0), 0.24);
      fogCol.lerp(new THREE.Color(0xe6c192), 0.22);
    } else if (activePlace.biome === 'forest_waterfall') {
      skyCol.lerp(new THREE.Color(0xa6cbbd), 0.3);
      fogCol.lerp(new THREE.Color(0x98bfaf), 0.32);
    } else if (activePlace.biome === 'coastal') {
      skyCol.lerp(new THREE.Color(0xaedbf0), 0.22);
      zenCol.lerp(new THREE.Color(0x3a87b8), 0.2);
    }
    this.scene.background = skyCol;
    this.fog.color.copy(fogCol);
    this.fog.density = (atm.fogDensity + this.activeFogExtra) * this.activeFogScale;
    this.sunLight.color.setHex(atm.sunColor);
    this.sunLight.intensity = atm.sunIntensity;
    this.sunLight.position.set(atm.sunPos[0], atm.sunPos[1], atm.sunPos[2]);
    this.hemiLight.color.setHex(atm.hemiSky);
    this.hemiLight.groundColor.setHex(atm.hemiGround);
    this.hemiLight.intensity = atm.hemiIntensity;
    this.renderer.toneMappingExposure = atm.exposure;

    this.currentNightFactor = atm.nightFactor;
    this.currentWindStrength = atm.windStrength;
    this.skyDome.uniforms.uZenithColor.value.copy(zenCol);
    this.skyDome.uniforms.uHorizonColor.value.copy(skyCol);
    this.skyDome.uniforms.uSunDir.value.set(atm.sunPos[0], atm.sunPos[1], atm.sunPos[2]).normalize();
    this.skyDome.uniforms.uSunColor.value.setHex(atm.sunColor);
    this.skyDome.uniforms.uCloudCover.value = atm.cloudCover;
    this.skyDome.uniforms.uCloudColor.value.setHex(atm.cloudColor);
    this.skyDome.uniforms.uNightFactor.value = atm.nightFactor;

    this.world.setWeatherWetness(wp.wetness);
    this.rain.setIntensity(wp.rainIntensity);

    // Night emissive glow for streetlights and windows
    const lampGlow = atm.nightFactor > 0.25 ? 2.6 * atm.nightFactor : 0;
    const winGlow = atm.nightFactor > 0.25 ? 1.45 * atm.nightFactor : 0;
    for (const mat of this.world.nightRegistry.lampMaterials) {
      mat.emissiveIntensity = lampGlow;
    }
    for (const mat of this.world.nightRegistry.windowMaterials) {
      mat.emissiveIntensity = winGlow;
    }

    // Rain umbrellas for NPCs
    const umbrellasUp = wp.rainIntensity > 0.28;
    for (const npc of this.npcs) {
      npc.umbrella.visible = umbrellasUp;
    }

    // Announce rain gently once when toggling into rain while playing
    if (umbrellasUp && !this.lastRainToastState && this.mode === 'playing') {
      const r = resolveNPCReaction({ type: 'RAIN_STARTED', intensity: wp.rainIntensity }, { patience: 0.7, friendliness: 0.8, caution: 0.7 });
      const msg = this.save.language === 'ml' ? r.messageMl : r.messageEn;
      if (msg) this.pushToast(this.save.language === 'ml' ? 'മൺസൂൺ' : 'Monsoon Weather', msg, 'info');
    }
    this.lastRainToastState = umbrellasUp;
  }

  private syncMissionBeacon(): void {
    const mission = this.getActiveMission();
    if (!mission) {
      this.world.missionBeacon.visible = false;
      return;
    }
    const target = mission.pickup && !this.activeMissionPickedUp ? mission.pickup : mission.target;
    this.world.missionBeacon.visible = true;
    this.world.missionBeacon.position.set(target.x, groundHeightAt(target.x, target.z), target.z);
  }

  private pushToast(title: string, body: string, tone: ToastMessage['tone'] = 'info', durationSec = 4.2): void {
    this.toastSeq += 1;
    this.toast = { id: this.toastSeq, title, body, tone };
    this.toastExpiry = this.elapsed + durationSec;
    this.emitSnapshot(true);
  }

  // Public Controls called from React UI
  public startGame(): void {
    this.audio.unlock();
    this.setMode('playing');
    if (!this.activeRealTile && !this.realTileLoading) {
      void this.enterRealPlace(this.save.activePlaceId);
    }
  }

  public previewVehicleSound(profile: string): void {
    this.audio.previewSound(profile as Parameters<ProceduralAudio['previewSound']>[0]);
  }

  public setMode(next: GameMode): void {
    this.mode = next;
    this.clearInputs();
    if (next === 'playing') {
      document.body.dataset.state = 'playing';
    } else if (next === 'title') {
      document.body.dataset.state = 'title';
    } else {
      document.body.dataset.state = 'paused';
    }
    if (next === 'garage') {
      const px = this.playerState.x;
      const py = this.playerState.y;
      const pz = this.playerState.z;
      this.orbitYaw = this.playerState.heading + Math.PI + 0.68;
      const radius = 8.0;
      const camX = px + Math.sin(this.orbitYaw) * radius;
      const camZ = pz + Math.cos(this.orbitYaw) * radius;
      const camRightX = Math.cos(this.orbitYaw);
      const camRightZ = -Math.sin(this.orbitYaw);
      this.smoothCamPos.set(camX, py + 2.05, camZ);
      this.smoothCamLook.set(px + camRightX * 1.35, py + 0.92, pz + camRightZ * 1.35);
      this.camera.position.copy(this.smoothCamPos);
      this.camera.lookAt(this.smoothCamLook);
    }
    this.syncRadioAudio();
    this.emitSnapshot(true);
  }

  public dismissDiscovery(): void {
    this.discoveryCard = null;
    this.emitSnapshot(true);
  }

  public resetCar(): void {
    if (this.activeRealTile) {
      const sp = this.activeRealTile.spawn;
      const sy = this.activeRealTile.sampleHeight(sp.x, sp.z) + 0.08;
      this.playerState = createInitialVehicleState(sp.x, sy, sp.z, sp.heading);
      this.pushToast(
        this.save.language === 'ml' ? 'കാർ പുനഃസ്ഥാപിച്ചു' : 'Reset Complete',
        this.save.language === 'ml' ? 'പ്രധാന റോഡിലേക്ക് തിരിച്ചെത്തി.' : `Returned to ${this.activeRealTile.meta.label} main road.`,
        'info',
        2.6
      );
    } else {
      const y = groundHeightAt(DEFAULT_SPAWN.x, DEFAULT_SPAWN.z) + 0.08;
      this.playerState = createInitialVehicleState(DEFAULT_SPAWN.x, y, DEFAULT_SPAWN.z, DEFAULT_SPAWN.heading);
      this.pushToast(
        this.save.language === 'ml' ? 'കാർ പുനഃസ്ഥാപിച്ചു' : 'Reset Complete',
        this.save.language === 'ml' ? 'മാർക്കറ്റ് ജംഗ്ഷൻ റോഡിലേക്ക് തിരിച്ചെത്തി.' : 'Returned smoothly to Malabar Market Avenue.',
        'info',
        2.6
      );
    }
    if (this.mode === 'paused') {
      this.setMode('playing');
    } else {
      this.emitSnapshot(true);
    }
  }

  public cycleCamera(): void {
    const order: CameraMode[] = ['chase', 'far', 'hood', 'orbit'];
    const idx = order.indexOf(this.save.cameraMode);
    this.save.cameraMode = order[(idx + 1) % order.length];
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public toggleMute(): void {
    this.save.muted = !this.save.muted;
    this.audio.setMuted(this.save.muted);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  private syncRadioAudio(): void {
    const active = this.mode !== 'title' && this.mode !== 'paused';
    this.audio.setRadioState(this.save.radioEnabled, this.save.radioStationId, this.save.radioVolume, active);
  }

  public toggleRadio(): void {
    this.audio.unlock();
    this.save.radioEnabled = !this.save.radioEnabled;
    this.syncRadioAudio();
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setRadioStation(stationId: string): void {
    this.audio.unlock();
    const valid = getStationById(stationId);
    this.save.radioStationId = valid.id;
    this.save.radioEnabled = true;
    this.syncRadioAudio();
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public cycleRadioStation(delta: 1 | -1): void {
    const nextId = getAdjacentStationId(this.save.radioStationId, delta);
    this.setRadioStation(nextId);
  }

  public setRadioVolume(volume: number): void {
    this.audio.unlock();
    this.save.radioVolume = clampRadioVolume(volume);
    if (this.save.radioVolume > 0 && !this.save.radioEnabled) {
      this.save.radioEnabled = true;
    }
    this.syncRadioAudio();
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setLanguage(lang: LanguageCode): void {
    this.save.language = lang;
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setWeather(weather: WeatherId): void {
    this.save.weather = weather;
    this.applyAtmosphere();
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setTimePreset(timePreset: TimePresetId): void {
    this.save.timePreset = timePreset;
    this.applyAtmosphere();
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setSeason(season: SeasonId): void {
    this.save.season = season;
    const profile = SEASON_PROFILES[season];
    this.save.weather = profile.defaultWeather;
    this.applyAtmosphere();
    persistSave(this.save);
    const label = this.save.language === 'ml' ? profile.labelMl : profile.label;
    this.pushToast(
      this.save.language === 'ml' ? 'കാലാവസ്ഥ മാറി' : 'Season Changed',
      `${label} — wind & sky updated.`,
      'info',
      3.0
    );
  }

  public toggleAutopilot(): void {
    this.aiAutopilot = !this.aiAutopilot;
    this.autopilotState = createAutopilotState();
    this.pushToast(
      this.aiAutopilot ? 'AI Autopilot On' : 'Manual Drive',
      this.aiAutopilot
        ? 'Collision-free AI steering active along Kerala streets.'
        : 'You have full manual control.',
      this.aiAutopilot ? 'success' : 'info',
      2.6
    );
    this.emitSnapshot(true);
  }

  public toggleAiClimate(): void {
    this.aiClimateEnabled = !this.aiClimateEnabled;
    if (this.aiClimateEnabled) {
      this.aiClimateState = createAiClimateState(this.save.timePreset);
    }
    this.pushToast(
      this.aiClimateEnabled ? 'AI Weather & Daylight On' : 'AI Weather Paused',
      this.aiClimateEnabled
        ? 'Dynamic Kerala climate & sun cycle active.'
        : 'Lighting and weather locked to your choice.',
      'info',
      2.6
    );
    this.emitSnapshot(true);
  }

  public async requestGeminiClimatePlan(): Promise<void> {
    if (this.aiPlanLoading) return;
    this.aiPlanLoading = true;
    this.emitSnapshot(true);
    try {
      const place = getPlaceById(this.save.activePlaceId);
      const district = KERALA_DISTRICTS.find((d) => d.id === place.districtId);
      const res = await fetch('/api/ai/director', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          placeName: this.activeRealTile?.meta.label || place.name_en,
          districtName: district?.name ?? place.districtId,
          biome: place.biome,
          elevationM: this.activeRealTile?.minimap.baseElevationM ?? place.elevationM,
          speedKmh: Math.round(this.playerState.speedKmh),
          currentWeather: this.save.weather,
          currentTime: this.save.timePreset,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        weather?: WeatherId;
        timePreset?: TimePresetId;
        season?: SeasonId;
        narration?: string;
        tip?: string;
      };
      if (!res.ok) {
        this.pushToast('AI Plan Unavailable', data.error || `Request failed (${res.status}).`, 'warn', 4.5);
        return;
      }
      if (data.weather) this.save.weather = data.weather;
      if (data.timePreset) this.save.timePreset = data.timePreset;
      if (data.season) this.save.season = data.season;
      this.aiClimateState = createAiClimateState(this.save.timePreset);
      this.applyAtmosphere();
      persistSave(this.save);
      this.pushToast(
        'Gemini AI Director',
        `${data.narration ?? 'Atmosphere updated.'} ${data.tip ? `· ${data.tip}` : ''}`,
        'success',
        4.6
      );
    } catch (err) {
      this.pushToast(
        'AI Plan Error',
        err instanceof Error ? err.message : 'Unable to reach AI Director endpoint.',
        'warn',
        4.0
      );
    } finally {
      this.aiPlanLoading = false;
      this.emitSnapshot(true);
    }
  }

  public setWorldDay(day: number): void {
    const clamped = Math.max(0, Math.min(5, Math.floor(day)));
    this.save.worldDay = clamped;
    this.world.landmarks.setConstructionStage(clamped);
    persistSave(this.save);
    const stage = getConstructionStageForDay(clamped);
    this.pushToast(`Site Day ${clamped}: ${stage.label}`, stage.description, 'info', 3.4);
  }

  public setBorderMode(mode: BorderMode): void {
    this.save.borderMode = mode;
    persistSave(this.save);
    const label =
      mode === 'none'
        ? 'No Border (Free Roam)'
        : mode === 'district'
          ? 'Current District Border'
          : 'Kerala State Border';
    this.pushToast('Border Updated', `Driving border set to ${label}.`, 'info', 2.4);
    this.emitSnapshot(true);
  }

  public setQualityMode(mode: QualityModeId): void {
    this.save.qualityMode = mode;
    const decision = this.autoGraphics.setMode(mode, this.deviceHints);
    this.applyQualityProfile(decision.tier, true);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setQualityTier(tier: QualityTierId): void {
    this.setQualityMode(tier);
  }

  private applyQualityProfile(tier: QualityTierId, notify: boolean): void {
    this.save.qualityTier = tier;
    const profile = QUALITY_PROFILES[tier];
    const capDpr = this.isSoftwareGl ? 1 : profile.pixelRatioCap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, capDpr));
    this.camera.far = this.isSoftwareGl ? Math.min(340, profile.viewDistance) : profile.viewDistance;
    this.camera.updateProjectionMatrix();

    // Dynamic shadow toggle & map resize (zero shadows on Lite/Medium for silky budget-device FPS)
    const shadowsOk = !this.isSoftwareGl && profile.shadowsEnabled;
    this.renderer.shadowMap.enabled = shadowsOk;
    this.sunLight.castShadow = shadowsOk;
    if (shadowsOk) {
      if (this.sunLight.shadow.mapSize.x !== profile.shadowMapSize) {
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
        this.sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      }
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 360;
      const d = 80;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.shadowMap.needsUpdate = true;
    }

    // Traffic, rain, crisp simple colors & chunk ring updates
    this.activeTrafficLimit = this.isSoftwareGl ? Math.min(8, profile.maxTraffic) : profile.maxTraffic;
    this.traffic.forEach((agent, idx) => {
      agent.mesh.visible = idx < this.activeTrafficLimit;
    });
    this.rain.setMaxActiveDrops(this.isSoftwareGl ? Math.min(180, profile.maxRainDrops) : profile.maxRainDrops);
    this.activeChunkRadius = profile.chunkRadius;
    this.activeFogScale = profile.fogScale;
    this.world.setSimpleColorMode(profile.simpleColors);
    this.world.chunkManager.update(
      this.playerState.x,
      this.playerState.z,
      this.playerState.vx,
      this.playerState.vz,
      this.activeChunkRadius
    );

    const atm = getAtmosphere(this.save.timePreset, this.save.weather, this.save.season);
    this.fog.density = (atm.fogDensity + this.activeFogExtra) * this.activeFogScale;

    if (notify) {
      this.pushToast(
        `Graphics: ${profile.label}`,
        this.save.qualityMode === 'auto' ? `Auto adjusted · ${profile.tagline}` : profile.tagline,
        'info',
        2.6
      );
    }
  }

  private handleContextLost = (ev: Event): void => {
    ev.preventDefault();
    this.webglLost = true;
    this.emitSnapshot(true);
  };

  private handleContextRestored = (): void => {
    this.webglLost = false;
    this.applyQualityProfile(this.save.qualityTier, false);
    this.emitSnapshot(true);
  };

  public selectVehicle(vehicleId: string): void {
    const eco = getEcosystemVehicle(vehicleId);
    const spec = getVehicleSpec(vehicleId);
    this.save.selectedVehicleId = eco ? eco.id : spec.id;
    this.activeEcosystemSpec = eco ?? null;
    if (!this.save.tunes[spec.id]) {
      this.save.tunes[spec.id] = createDefaultTune(spec);
    }
    this.sirenActive = false;
    this.audio.setSirenActive(false);
    this.audio.setSoundProfile(eco?.soundProfile ?? (spec.powertrain === 'ev' ? 'ev_quiet' : spec.vehicleClass === 'auto' ? 'auto_3w' : 'petrol_car'));
    this.rebuildPlayerRig();
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public toggleSiren(): void {
    if (!this.activeEcosystemSpec?.hasEmergencyLights) return;
    this.sirenActive = !this.sirenActive;
    this.audio.setSirenActive(this.sirenActive);
    this.pushToast(
      this.sirenActive ? 'Emergency Siren ON' : 'Emergency Siren OFF',
      this.sirenActive ? 'Traffic yields ahead · Press [U] to toggle' : 'Normal driving mode',
      'info',
      2.2
    );
    this.emitSnapshot(true);
  }

  public toggleOnFootMode(): void {
    if (!this.onFootMode) {
      // Step out beside the vehicle at human scale (~1.7m eye height)
      const rightX = Math.cos(this.playerState.heading);
      const rightZ = -Math.sin(this.playerState.heading);
      const spawnX = this.playerState.x + rightX * 2.2;
      const spawnZ = this.playerState.z + rightZ * 2.2;
      this.walkerX = spawnX;
      this.walkerZ = spawnZ;
      this.walkerY = this.sampleRealSurfaceY(spawnX, spawnZ);
      this.walkerHeading = this.playerState.heading;
      if (!this.walkerRig) {
        this.walkerRig = buildArticulatedNpc('tourist', 7);
        this.walkerMesh = this.walkerRig.group;
        this.scene.add(this.walkerMesh);
      }
      this.walkerMesh = this.walkerRig.group;
      this.walkerMesh.visible = true;
      this.walkerMesh.position.set(this.walkerX, this.walkerY, this.walkerZ);
      this.walkerMesh.rotation.y = this.walkerHeading;
      this.walkerRig.setWalkPose(0, 0);
      this.onFootMode = true;
      this.aiAutopilot = false;
      this.pushToast('On-Foot Mode', 'Walk with WASD / Arrows (Shift to jog) · Walk into malls & shops · Press [F] to drive', 'success', 3.4);
    } else {
      this.onFootMode = false;
      if (this.walkerMesh) this.walkerMesh.visible = false;
      this.pushToast('Back in Vehicle', `Driving ${this.activeEcosystemSpec?.displayName ?? getVehicleSpec(this.save.selectedVehicleId).displayName}`, 'info', 2.0);
    }
    this.emitSnapshot(true);
  }

  private getEffectivePlayerSpec(): VehicleSpec {
    const base = getVehicleSpec(this.save.selectedVehicleId);
    const eco = this.activeEcosystemSpec;
    if (!eco) return base;
    return {
      ...base,
      id: eco.id,
      displayName: eco.displayName,
      massKg: eco.massKg,
      lengthM: eco.lengthM,
      widthM: eco.widthM,
      heightM: eco.heightM,
      wheelRadiusM: eco.wheelRadiusM,
      maxSpeedKmh: eco.maxSpeedKmh,
      engineForceN: eco.engineForceN,
      brakeForceN: eco.brakeForceN,
      gripDry: eco.gripDry,
      gripWet: eco.gripWet,
      gripGravel: eco.gripGravel,
      powertrain: eco.fuelType === 'electric' ? 'ev' : eco.drive === 'awd' ? 'awd' : eco.drive === 'fwd' ? 'fwd' : 'rwd',
    };
  }

  public updateTune(patch: Partial<VehicleTune>): void {
    const id = this.save.selectedVehicleId;
    const spec = getVehicleSpec(id);
    const current = this.save.tunes[id] ?? createDefaultTune(spec);
    const next: VehicleTune = { ...current, ...patch };
    this.save.tunes[id] = next;
    this.playerRig.applyTune(next);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public resetCurrentTune(): void {
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const fresh = createDefaultTune(spec);
    this.save.tunes[spec.id] = fresh;
    this.playerRig.applyTune(fresh);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setActiveMission(missionId: string): void {
    this.activeMissionId = missionId;
    this.activeMissionPickedUp = false;
    this.crossingWaitSeconds = 0;
    this.syncMissionBeacon();
    this.emitSnapshot(true);
  }

  public teleportNear(x: number, z: number): void {
    const y = groundHeightAt(x, z) + 0.08;
    this.playerState = createInitialVehicleState(x, y, z, this.playerState.heading);
    this.setMode('playing');
  }

  private applyActiveHubVisuals(placeId: string): void {
    const place = getPlaceById(placeId);
    const district = KERALA_DISTRICTS.find((d) => d.id === place.districtId);
    const districtName = district ? district.name : place.districtId;
    const hasRailway = district?.hasRailway ?? true;
    const hasSeaCoast = district?.hasSeaCoast ?? true;
    this.activeDistrictHasRailway = hasRailway;
    this.activeDistrictHasSeaCoast = hasSeaCoast;
    const neighbors = getNearestPlaces(place.place_id, 3).map((n) => ({
      name: n.place.name_en,
      km: n.distanceKm,
    }));
    this.world.setActiveHub(place, districtName, neighbors, { hasRailway, hasSeaCoast });
    this.activeFogExtra = BIOME_VISUAL_PROFILES[place.biome].fogTintShift;
  }

  public travelToPlace(placeId: string): void {
    const prev = getPlaceById(this.save.activePlaceId);
    const next = getPlaceById(placeId);
    const jumpKm = haversineKm(prev.lat, prev.lon, next.lat, next.lon);
    this.save.activePlaceId = next.place_id;
    const biomeProfile = BIOME_VISUAL_PROFILES[next.biome];
    this.save.weather = biomeProfile.recommendedWeather;

    this.applyActiveHubVisuals(next.place_id);
    this.applyAtmosphere();

    const anchor = next.spawnAnchor ?? DEFAULT_SPAWN;
    const y = groundHeightAt(anchor.x, anchor.z) + 0.08;
    this.playerState = createInitialVehicleState(anchor.x, y, anchor.z, anchor.heading);

    // Snap camera immediately behind vehicle facing the Highway Welcome Gantry
    const fwdX = -Math.sin(anchor.heading);
    const fwdZ = -Math.cos(anchor.heading);
    this.smoothCamPos.set(anchor.x - fwdX * 8.8, y + 3.45, anchor.z - fwdZ * 8.8);
    this.smoothCamLook.set(anchor.x + fwdX * 8.0, y + 2.4, anchor.z + fwdZ * 8.0);
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamLook);

    if (prev.place_id !== next.place_id) {
      const entry: TripEntry = {
        id: `trip-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        fromId: prev.place_id,
        toId: next.place_id,
        distanceKm: Number(jumpKm.toFixed(1)),
        mode: 'drive',
        timestamp: Date.now(),
      };
      this.save.tripHistory = [entry, ...this.save.tripHistory].slice(0, 30);
    }

    persistSave(this.save);
    const distObj = KERALA_DISTRICTS.find((d) => d.id === next.districtId);
    const dLabel = distObj ? distObj.name : next.districtId;
    const jumpText = jumpKm >= 0.5 ? ` · ${jumpKm.toFixed(1)} km` : '';
    const title = this.save.language === 'ml' ? next.name_ml : `${next.name_en} (${next.name_ml})`;
    this.pushToast(
      title,
      `${dLabel}${jumpText} · Loading live OpenFreeMap + DEM terrain…`,
      'info',
      3.5
    );
    void this.enterRealPlace(next.place_id);
    this.setMode('playing');
  }

  public async travelToCoordinates(lat: number, lon: number, label?: string): Promise<void> {
    if (this.disposed) return;
    // Pick nearest curated Kerala place for district biome/railway/weather accuracy
    let nearest = getPlaceById(this.save.activePlaceId);
    let bestD = Infinity;
    for (const p of KERALA_PLACES) {
      const dist = haversineKm(lat, lon, p.lat, p.lon);
      if (dist < bestD) {
        bestD = dist;
        nearest = p;
      }
    }
    const distObj = KERALA_DISTRICTS.find((d) => d.id === nearest.districtId);
    const hasRailway = distObj?.hasRailway ?? true;
    const hasSeaCoast = distObj?.hasSeaCoast ?? true;
    this.activeDistrictHasRailway = hasRailway;
    this.activeDistrictHasSeaCoast = hasSeaCoast;
    this.save.activePlaceId = nearest.place_id;
    this.save.weather = BIOME_VISUAL_PROFILES[nearest.biome].recommendedWeather;
    this.applyAtmosphere();

    const customId = `custom-${lat.toFixed(4)}-${lon.toFixed(4)}`;
    const cleanLabel = label || `Kerala (${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E)`;
    await this.loadRealTileFromRequest({
      id: customId,
      label: cleanLabel,
      labelMl: nearest.name_ml,
      district: distObj?.name ?? nearest.districtId,
      biome: nearest.biome,
      lat,
      lon,
      halfW: 720,
      halfH: 720,
      hasRailway,
    }, nearest.place_id);
    this.setMode('playing');
  }

  private setHubEntitiesVisible(visible: boolean): void {
    this.world.root.visible = visible;
    for (let i = 0; i < this.traffic.length; i++) {
      this.traffic[i].mesh.visible = visible && i < this.activeTrafficLimit;
    }
    // People/NPCs & bus-stop passengers kept hidden per user request
    for (const npc of this.npcs) {
      npc.group.visible = false;
    }
    for (const bay of this.busStops) {
      for (const p of bay.passengers) {
        p.npc.group.visible = false;
      }
    }
  }

  private mountBuiltRealTile(data: RealTownTileData): void {
    if (this.disposed) return;
    if (this.activeRealTile) {
      this.scene.remove(this.activeRealTile.root);
      this.activeRealTile.dispose();
      this.activeRealTile = null;
    }

    const activeQuality = QUALITY_PROFILES[this.save.qualityTier];
    const built = buildRealTownTileWorld(data, this.tex, this.isSoftwareGl ? 0.65 : activeQuality.foliageScale);
    built.setSimpleColorMode(this.save.qualityTier === 'lite');
    this.activeRealTile = built;
    this.realTileMode = true;
    this.setHubEntitiesVisible(false);
    this.scene.add(built.root);

    const sp = built.spawn;
    const sy = built.sampleHeight(sp.x, sp.z) + 0.08;
    this.playerState = createInitialVehicleState(sp.x, sy, sp.z, sp.heading);
    const fwdX = -Math.sin(sp.heading);
    const fwdZ = -Math.cos(sp.heading);
    this.smoothCamPos.set(sp.x - fwdX * 9.2, sy + 4.1, sp.z - fwdZ * 9.2);
    this.smoothCamLook.set(sp.x + fwdX * 8.0, sy + 1.3, sp.z + fwdZ * 8.0);
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothCamLook);

    const biome = data.biome as keyof typeof BIOME_VISUAL_PROFILES;
    if (BIOME_VISUAL_PROFILES[biome]) {
      this.activeFogExtra = BIOME_VISUAL_PROFILES[biome].fogTintShift;
      this.applyAtmosphere();
    }

    built.chunkManager.update(sp.x, sp.z, 0, 0, this.activeChunkRadius + 1);

    const demTag = data.demGrid?.sourceName === 'Copernicus DEM GLO-30' ? ' · Copernicus GLO-30' : '';
    const demNote =
      data.demGrid && data.demGrid.maxReliefM >= 1
        ? ` · ${data.demGrid.baseElevationM}m elev (±${Math.round(data.demGrid.maxReliefM)}m)${demTag}`
        : demTag;
    const covNote =
      built.coverage.explicitHeightPct > 0
        ? ` · ${Math.round(built.coverage.explicitHeightPct)}% explicit height`
        : '';
    this.pushToast(
      `${data.label} (${data.labelMl})`,
      `${data.counts.buildings} real buildings${covNote} · ${data.counts.roads} real streets${demNote}`,
      'success',
      4.8
    );
  }

  private async loadRealTileFromRequest(
    req: Parameters<typeof fetchLiveKeralaTile>[0],
    fallbackPlaceId: string
  ): Promise<void> {
    if (this.realTileLoading || this.disposed) return;
    this.realTileLoading = true;
    this.emitSnapshot(true);
    try {
      let data = this.realTileCache.get(req.id);
      if (!data) {
        try {
          data = await fetchLiveKeralaTile(req);
          this.realTileCache.set(req.id, data);
        } catch {
          const matched = matchRealTileId(fallbackPlaceId, this.realTileIndex);
          if (matched) {
            const offline = await fetchRealTownTile(matched);
            if (offline) {
              data = offline;
              this.realTileCache.set(matched, offline);
            }
          }
        }
      }
      if (!data) {
        this.pushToast('Map Unavailable', 'Could not load live map data for this spot. Check connection.', 'warn', 3.5);
        return;
      }
      this.mountBuiltRealTile(data);
    } finally {
      this.realTileLoading = false;
      this.emitSnapshot(true);
    }
  }

  public async enterRealPlace(placeId: string): Promise<void> {
    const place = getPlaceById(placeId);
    const dist = KERALA_DISTRICTS.find((d) => d.id === place.districtId);
    this.activeDistrictHasRailway = dist?.hasRailway ?? true;
    this.activeDistrictHasSeaCoast = dist?.hasSeaCoast ?? true;
    await this.loadRealTileFromRequest(
      {
        id: `live-${place.place_id}`,
        label: place.name_en.split('(')[0].trim(),
        labelMl: place.name_ml,
        district: dist?.name ?? place.districtId,
        biome: place.biome,
        lat: place.lat,
        lon: place.lon,
        halfW: 720,
        halfH: 720,
        hasRailway: dist?.hasRailway ?? true,
      },
      place.place_id
    );
  }

  public async enterRealTile(tileId: string): Promise<void> {
    if (this.realTileLoading || this.disposed) return;
    this.realTileLoading = true;
    this.emitSnapshot(true);

    try {
      let data = this.realTileCache.get(tileId);
      if (!data) {
        const fetched = await fetchRealTownTile(tileId);
        if (!fetched) {
          this.pushToast('Unavailable', 'Could not open this town street layout.', 'warn', 3.0);
          return;
        }
        data = fetched;
        this.realTileCache.set(tileId, data);
      }
      this.mountBuiltRealTile(data);
    } finally {
      this.realTileLoading = false;
      this.emitSnapshot(true);
    }
  }

  public exitRealTile(): void {
    if (this.activeRealTile) {
      this.scene.remove(this.activeRealTile.root);
      this.activeRealTile.dispose();
      this.activeRealTile = null;
    }
    this.realTileMode = false;
    this.setHubEntitiesVisible(true);
    const place = getPlaceById(this.save.activePlaceId);
    const anchor = place.spawnAnchor ?? DEFAULT_SPAWN;
    const y = groundHeightAt(anchor.x, anchor.z) + 0.08;
    this.playerState = createInitialVehicleState(anchor.x, y, anchor.z, anchor.heading);
    this.activeFogExtra = BIOME_VISUAL_PROFILES[place.biome].fogTintShift;
    this.applyAtmosphere();
    this.pushToast('Demo Hub', 'Viewing scripted hub demo (station, bus stop & fuel stop).', 'info', 3.2);
    this.emitSnapshot(true);
  }

  public toggleRealTileMode(): void {
    if (this.realTileMode) {
      this.exitRealTile();
      return;
    }
    void this.enterRealPlace(this.save.activePlaceId);
  }

  public toggleFavoritePlace(placeId: string): void {
    const exists = this.save.favoritePlaceIds.includes(placeId);
    if (exists) {
      this.save.favoritePlaceIds = this.save.favoritePlaceIds.filter((id) => id !== placeId);
    } else {
      this.save.favoritePlaceIds = [placeId, ...this.save.favoritePlaceIds];
    }
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public recordPlannedRoute(fromId: string, toId: string, distanceKm: number, durationText?: string): void {
    if (!fromId || !toId || fromId === toId) return;
    const top = this.save.tripHistory[0];
    if (top && top.mode === 'route' && top.fromId === fromId && top.toId === toId && Date.now() - top.timestamp < 20000) {
      return;
    }
    const entry: TripEntry = {
      id: `route-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fromId,
      toId,
      distanceKm: Number(distanceKm.toFixed(1)),
      durationText,
      mode: 'route',
      timestamp: Date.now(),
    };
    this.save.tripHistory = [entry, ...this.save.tripHistory].slice(0, 30);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public clearTripHistory(): void {
    this.save.tripHistory = [];
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  public setTouchControl(field: keyof VehicleInput, value: number): void {
    this.touchInput[field] = value;
  }

  public triggerHorn(): void {
    this.audio.playHorn();
    const now = this.elapsed;
    this.hornTimestamps = this.hornTimestamps.filter((t) => now - t < 3.2);
    this.hornTimestamps.push(now);
    const repeated = this.hornTimestamps.length >= 3;
    for (const npc of this.npcs) {
      const dist = Math.hypot(npc.baseX - this.playerState.x, npc.baseZ - this.playerState.z);
      if (dist < 19 && npc.cooldown <= 0) {
        const res = resolveNPCReaction(
          { type: 'HORN', intensity: repeated ? 'repeated' : 'brief', distance: dist },
          { patience: repeated ? 0.35 : 0.75, friendliness: 0.75, caution: 0.6 }
        );
        npc.mood = res.mood;
        npc.cooldown = res.cooldownSec;
        const msg = this.save.language === 'ml' ? res.messageMl : res.messageEn;
        if (msg) this.pushToast(this.save.language === 'ml' ? 'വഴിയാത്രക്കാരൻ' : 'Roadside Note', msg, 'info', 3.2);
        break;
      }
    }
  }

  public capturePhoto(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private rebuildPlayerRig(): void {
    this.scene.remove(this.playerRig.root);
    if (this.ecosystemPlayerMesh) {
      this.scene.remove(this.ecosystemPlayerMesh);
      this.ecosystemPlayerMesh = null;
    }
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const tune = this.save.tunes[spec.id] ?? createDefaultTune(spec);
    this.playerRig = buildPlayerVehicleRig(spec, tune, this.tex.contactShadow, this.tex.plateMap);
    this.scene.add(this.playerRig.root);

    // Use rich ecosystem 3D mesh for all new vehicles (lorries, buses, bikes, scooters, tractors, construction, emergency)
    const classicIds = new Set(['vega-sprint', 'kaveri-rs', 'aether-s1', 'highrange-4x', 'coastline-ev', 'kerala-auto']);
    if (this.activeEcosystemSpec && !classicIds.has(this.activeEcosystemSpec.id)) {
      this.playerRig.root.visible = false;
      const ecoMesh = buildEcosystemVehicleMesh(
        this.activeEcosystemSpec,
        this.save.qualityTier === 'lite' ? 'lite' : 'high'
      );
      this.ecosystemPlayerMesh = ecoMesh;
      this.scene.add(ecoMesh);
    } else {
      this.playerRig.root.visible = true;
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private clearInputs = (): void => {
    this.keys.clear();
    this.touchInput = {};
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private handleFirstGesture = (): void => {
    this.audio.unlock();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (e.repeat) return;

    if (this.mode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (code === 'Escape') {
      if (this.mode !== 'playing' && this.mode !== 'paused') {
        this.setMode('playing');
      } else if (this.discoveryCard) {
        this.dismissDiscovery();
      } else if (this.mode === 'playing') {
        this.setMode('paused');
      } else {
        this.setMode('playing');
      }
      return;
    }

    if (code === 'KeyG') {
      this.setMode(this.mode === 'garage' ? 'playing' : 'garage');
    } else if (code === 'KeyM') {
      this.setMode(this.mode === 'map' ? 'playing' : 'map');
    } else if (code === 'KeyP') {
      this.setMode(this.mode === 'photo' ? 'playing' : 'photo');
    } else if (code === 'KeyC' && this.mode === 'playing') {
      this.cycleCamera();
    } else if (code === 'KeyH' && this.mode === 'playing') {
      this.triggerHorn();
    } else if (code === 'KeyR' && this.mode === 'playing') {
      this.resetCar();
    } else if (code === 'KeyK' && this.mode === 'playing') {
      this.toggleRadio();
    } else if (code === 'KeyN' && this.mode === 'playing') {
      this.cycleRadioStation(1);
    } else if (code === 'KeyI' && this.mode === 'playing') {
      this.toggleAutopilot();
    } else if (code === 'KeyF' && this.mode === 'playing') {
      this.toggleOnFootMode();
    } else if (code === 'KeyU' && this.mode === 'playing') {
      this.toggleSiren();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private readInput(): VehicleInput {
    let throttle = this.touchInput.throttle ?? 0;
    let brake = this.touchInput.brake ?? 0;
    let steer = this.touchInput.steer ?? 0;
    let handbrake = this.touchInput.handbrake ?? 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle = 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) brake = 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;
    if (this.keys.has('Space')) handbrake = 1;

    return {
      throttle,
      brake,
      steer: Math.max(-1, Math.min(1, steer)),
      handbrake,
    };
  }

  private sampleRealSurfaceY(x: number, z: number): number {
    if (!this.activeRealTile) return groundHeightAt(x, z);
    // Match buildDrapedRoadRibbonMesh yOffset (+0.125 base, +0.35 terrain lift on DEM tiles)
    const roadLift = this.activeRealTile.minimap.maxReliefM >= 0.5 ? 0.475 : 0.125;
    return this.activeRealTile.sampleHeight(x, z) + roadLift;
  }

  private sampleGround = (x: number, z: number, heading: number, wheelbase: number): GroundSample => {
    const fwdX = -Math.sin(heading);
    const fwdZ = -Math.cos(heading);
    const half = wheelbase * 0.5;
    if (this.activeRealTile) {
      const h = this.sampleRealSurfaceY(x, z);
      const hF = this.sampleRealSurfaceY(x + fwdX * half, z + fwdZ * half);
      const hR = this.sampleRealSurfaceY(x - fwdX * half, z - fwdZ * half);
      return { height: h, surface: 'asphalt', heightFront: hF, heightRear: hR };
    }
    return {
      height: groundHeightAt(x, z),
      surface: surfaceTypeAt(x, z),
      heightFront: groundHeightAt(x + fwdX * half, z + fwdZ * half),
      heightRear: groundHeightAt(x - fwdX * half, z - fwdZ * half),
    };
  };

  private getVehicleCollisionRadius(): number {
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    return Math.max(0.95, Math.min(1.65, spec.widthM * 0.62));
  }

  private checkRailBarrier = (nextX: number, nextZ: number, prevX: number, prevZ: number): BarrierCheckResult => {
    const vehR = this.getVehicleCollisionRadius();
    if (this.activeRealTile) {
      // Selectable driving border: Kerala State (5 km coastal buffer), Current District, or No Border (Free Roam).
      // Never traps a vehicle that is already on/outside the edge — you can always drive back inside!
      const mode = this.save.borderMode;
      if (mode !== 'none') {
        const origin = this.activeRealTile.meta.origin;
        const rad = Math.PI / 180;
        const metersPerDegLat = 111320;
        const metersPerDegLon = 111320 * Math.cos(origin.lat * rad);
        const nextLat = origin.lat - nextZ / metersPerDegLat;
        const nextLon = origin.lon + nextX / metersPerDegLon;
        const prevLat = origin.lat - prevZ / metersPerDegLat;
        const prevLon = origin.lon + prevX / metersPerDegLon;

        let ring: readonly [number, number][] = KERALA_BORDER_POLYGON;
        let tol = 0.045;
        let insideNext = isPointInsideKeralaBorder(nextLat, nextLon, tol);
        let insidePrev = isPointInsideKeralaBorder(prevLat, prevLon, tol);

        if (mode === 'district') {
          const activeDistId = getPlaceById(this.save.activePlaceId).districtId;
          const distBoundary = KERALA_DISTRICT_BOUNDARIES.find((d) => d.districtId === activeDistId);
          if (distBoundary && distBoundary.ring.length >= 3) {
            ring = distBoundary.ring;
            tol = 0.025;
            insideNext = isPointInsidePolygon(nextLat, nextLon, ring, tol);
            insidePrev = isPointInsidePolygon(prevLat, prevLon, ring, tol);
          }
        }

        if (!insideNext && insidePrev) {
          const n = nearestInwardBorderNormal(nextLat, nextLon, ring);
          return {
            blocked: true,
            pushX: prevX,
            pushZ: prevZ,
            normalX: n.normalX,
            normalZ: n.normalZ,
            hitType: 'border',
          };
        }
      }

      const hit = resolveVehicleCollisions(
        nextX,
        nextZ,
        prevX,
        prevZ,
        vehR,
        this.activeRealTile.buildingBoxes,
        this.activeRealTile.treeObstacles,
        this.activeRealTile.getTrafficObstacles(),
        undefined,
        undefined
      );
      if (hit.blocked) {
        return {
          blocked: true,
          pushX: hit.pushX,
          pushZ: hit.pushZ,
          normalX: hit.normalX,
          normalZ: hit.normalZ,
          hitType: hit.hitType,
        };
      }
      return { blocked: false };
    }

    // Legacy hub: collide solidly with active AI traffic vehicles
    const hubVehicles: CircleObstacle[] = [];
    for (let i = 0; i < this.traffic.length && i < this.activeTrafficLimit; i++) {
      const t = this.traffic[i];
      hubVehicles.push({
        x: t.x,
        z: t.z,
        r: t.type === 'bus' ? 2.75 : t.type === 'truck' ? 2.4 : t.type === 'auto' ? 1.1 : 1.7,
        kind: 'vehicle',
      });
    }
    const vehHit = resolveVehicleCollisions(nextX, nextZ, prevX, prevZ, vehR, [], [], hubVehicles);
    if (vehHit.blocked) {
      return {
        blocked: true,
        pushX: vehHit.pushX,
        pushZ: vehHit.pushZ,
        normalX: vehHit.normalX,
        normalZ: vehHit.normalZ,
        hitType: vehHit.hitType,
      };
    }

    if (!this.activeDistrictHasRailway) return { blocked: false };
    const crossing = evaluateCrossingSchedule(this.simTime);
    if (crossing.gateAngle < 0.35) return { blocked: false };
    const nearMain = Math.abs(nextZ - CROSSING_Z_MAIN) < 10.5;
    const nearSouth = Math.abs(nextZ - CROSSING_Z_SOUTH) < 10.5;
    if (!nearMain && !nearSouth) return { blocked: false };

    const gateMargin = 4.6;
    const crossedWest = prevX <= RAIL_X - gateMargin && nextX > RAIL_X - gateMargin;
    const crossedEast = prevX >= RAIL_X + gateMargin && nextX < RAIL_X + gateMargin;
    if (crossedWest) return { blocked: true, pushX: RAIL_X - gateMargin - 0.15, pushZ: nextZ, normalX: -1, normalZ: 0, hitType: 'barrier' };
    if (crossedEast) return { blocked: true, pushX: RAIL_X + gateMargin + 0.15, pushZ: nextZ, normalX: 1, normalZ: 0, hitType: 'barrier' };
    return { blocked: false };
  };

  private updateTraffic(dt: number, gateClosed: boolean): void {
    for (let tIdx = 0; tIdx < this.traffic.length; tIdx++) {
      const agent = this.traffic[tIdx];
      if (tIdx >= this.activeTrafficLimit) {
        agent.mesh.visible = false;
        continue;
      }
      agent.mesh.visible = true;
      const pts = agent.path;
      const n = pts.length;
      const idx = Math.floor(agent.s) % (n - 1);
      const frac = agent.s - Math.floor(agent.s);
      const a = pts[idx];
      const b = pts[(idx + 1) % n];

      const tx = b.x - a.x;
      const tz = b.z - a.z;
      const segLen = Math.max(0.05, Math.hypot(tx, tz));
      const fwdX = tx / segLen;
      const fwdZ = tz / segLen;

      // Left-hand traffic lane offset (in right-handed coords, left of fwd = (fwdZ, -fwdX))
      const leftX = fwdZ;
      const leftZ = -fwdX;
      const laneOffset = 2.4;

      const worldX = a.x + tx * frac + leftX * laneOffset;
      const worldZ = a.z + tz * frac + leftZ * laneOffset;
      const worldY = a.y + (b.y - a.y) * frac;

      // Continuous nonstop buses & traffic — ZERO stops at bus stops, gates, or waiting hesitation!
      const _unusedGate = gateClosed;
      void _unusedGate;
      const targetSpeed = agent.baseSpeed;
      agent.speed += (targetSpeed - agent.speed) * Math.min(1, 3.8 * dt);
      agent.s = (agent.s + (agent.speed * dt) / segLen) % (n - 1);

      agent.x = worldX;
      agent.z = worldZ;
      agent.mesh.position.set(worldX, worldY, worldZ);
      agent.mesh.rotation.y = Math.atan2(-fwdX, -fwdZ);

      // Animate MVD Patrol Interceptor flashing red/blue roof beacons
      if (agent.type === 'police') {
        const red = agent.mesh.getObjectByName('beaconRed') as THREE.Mesh | undefined;
        const blue = agent.mesh.getObjectByName('beaconBlue') as THREE.Mesh | undefined;
        const phase = Math.floor(this.elapsed / 0.18) % 2 === 0;
        if (red) (red.material as THREE.MeshStandardMaterial).emissiveIntensity = phase ? 3.2 : 0.25;
        if (blue) (blue.material as THREE.MeshStandardMaterial).emissiveIntensity = phase ? 0.25 : 3.2;
      }
    }

    // Bus stop passengers hidden (people removed for now per user request)
    for (const bay of this.busStops) {
      for (const p of bay.passengers) {
        p.npc.group.visible = false;
      }
    }
  }

  private updateNpcs(dt: number): void {
    for (const npc of this.npcs) {
      npc.cooldown = Math.max(0, npc.cooldown - dt);
      npc.attitude = decayAttitude(npc.attitude, dt);
      const bob = Math.sin(this.elapsed * 2.1 + npc.phase) * 0.025;
      const isStroller = npc.role === 'commuter' || npc.role === 'tourist' || npc.role === 'woman';
      const walkOff = isStroller ? Math.sin(this.elapsed * 0.48 + npc.phase) * 1.3 : 0;
      const walkVel = isStroller ? Math.cos(this.elapsed * 0.48 + npc.phase) : 0;
      const wx = npc.baseX + walkOff;
      npc.group.position.x = wx;
      npc.group.position.y = npc.baseY + bob;
      npc.rig.setWalkPose(this.elapsed * 4.8 + npc.phase, isStroller ? Math.min(0.45, Math.abs(walkVel) * 0.48) : 0.03);

      const dist = Math.hypot(wx - this.playerState.x, npc.baseZ - this.playerState.z);
      if (this.mode === 'playing' && dist < 8.5 && this.playerState.speedMps > 4.5 && npc.cooldown <= 0) {
        const res = resolveNPCReaction(
          { type: 'NEAR_MISS', distance: dist },
          { patience: 0.6, friendliness: 0.7, caution: 0.8 }
        );
        npc.cooldown = res.cooldownSec;
        npc.mood = res.mood;
        const msg = this.save.language === 'ml' ? res.messageMl : res.messageEn;
        if (msg) this.pushToast(this.save.language === 'ml' ? 'സുരക്ഷാ മുന്നറിയിപ്പ്' : 'Footpath Courtesy', msg, 'warn', 3.4);
      }

      if (dist < 10) {
        npc.group.rotation.y = Math.atan2(this.playerState.x - wx, this.playerState.z - npc.baseZ);
      } else if (isStroller && Math.abs(walkVel) > 0.12) {
        npc.group.rotation.y = walkVel >= 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        npc.group.rotation.y = npc.baseRotY + Math.sin(this.elapsed * 0.6 + npc.phase) * 0.14;
      }
    }
  }

  private checkProgression(dt: number, crossingPhase: CrossingPhase): void {
    if (this.mode !== 'playing') return;

    // 1. Landmark discoveries
    for (const poi of LANDMARK_POIS) {
      if (this.save.discoveredIds.includes(poi.id)) continue;
      const dist = Math.hypot(this.playerState.x - poi.x, this.playerState.z - poi.z);
      if (dist <= poi.radius) {
        this.save.discoveredIds.push(poi.id);
        this.save.credits += poi.rewardCredits;
        persistSave(this.save);
        this.discoveryCard = poi;
        this.audio.playChime('discover');
        const ring = this.world.poiMarkers.get(poi.id);
        if (ring) (ring.material as THREE.MeshBasicMaterial).opacity = 0.12;
        this.emitSnapshot(true);
        break;
      }
    }

    // 2. Active Mission check
    const mission = this.getActiveMission();
    if (!mission) return;

    if (mission.pickup && !this.activeMissionPickedUp) {
      const d = Math.hypot(this.playerState.x - mission.pickup.x, this.playerState.z - mission.pickup.z);
      if (d <= mission.radius) {
        this.activeMissionPickedUp = true;
        this.audio.playChime('discover');
        this.syncMissionBeacon();
        this.pushToast(
          this.save.language === 'ml' ? 'പാഴ്സൽ എടുത്തു' : 'Parcel Loaded',
          `${this.save.language === 'ml' ? 'എത്തിക്കേണ്ടത്' : 'Deliver to'} ${mission.target.label}`,
          'success'
        );
      }
      return;
    }

    const dTarget = Math.hypot(this.playerState.x - mission.target.x, this.playerState.z - mission.target.z);
    if (dTarget <= mission.radius) {
      if (mission.type === 'patience') {
        if (this.playerState.speedKmh < 8 && (crossingPhase === 'OPEN' || crossingPhase === 'WARNING' || crossingPhase === 'TRAIN_PASSING')) {
          this.crossingWaitSeconds += dt;
        }
        if (this.crossingWaitSeconds < 1.8) return;
      }

      if (!this.save.completedMissionIds.includes(mission.id)) {
        this.save.completedMissionIds.push(mission.id);
        this.save.credits += mission.rewardCredits;
        if (this.save.worldDay < 5) {
          this.save.worldDay += 1;
          this.world.landmarks.setConstructionStage(this.save.worldDay);
        }
        persistSave(this.save);
      }
      this.audio.playChime('mission');
      const reaction = resolveNPCReaction({ type: 'DELIVERY_COMPLETE' }, { patience: 1, friendliness: 1, caution: 0.5 });
      const title = this.save.language === 'ml' ? mission.titleMl : mission.title;
      const msg = (this.save.language === 'ml' ? reaction.messageMl : reaction.messageEn) ?? `+${mission.rewardCredits} Credits`;
      this.pushToast(`${title} (+${mission.rewardCredits})`, msg, 'success', 4.8);
      this.activeMissionPickedUp = false;
      this.crossingWaitSeconds = 0;
      this.activeMissionId = this.pickNextIncompleteMission();
      this.syncMissionBeacon();
    }
  }

  private updateCamera(dt: number): void {
    const px = this.playerState.x;
    const py = this.playerState.y;
    const pz = this.playerState.z;
    const heading = this.playerState.heading;

    this.tmpFwd.set(-Math.sin(heading), 0, -Math.cos(heading));
    this.tmpRight.set(Math.cos(heading), 0, -Math.sin(heading));

    if (this.mode === 'title') {
      // Calm golden-hour establishing vista over Malabar Market Avenue & lush palms
      const angle = 0.35 + this.elapsed * 0.1;
      this.tmpDesiredPos.set(-18 + Math.cos(angle) * 44, 15 + Math.sin(angle * 0.8) * 2.5, 42 + Math.sin(angle) * 22);
      this.tmpDesiredLook.set(-4, 1.8, 6);
      const blend = this.elapsed < 0.2 ? 1 : Math.min(1, dt * 1.8);
      this.smoothCamPos.lerp(this.tmpDesiredPos, blend);
      this.smoothCamLook.lerp(this.tmpDesiredLook, blend);
      this.camera.position.copy(this.smoothCamPos);
      this.camera.lookAt(this.smoothCamLook);
      return;
    }

    if (this.mode === 'garage') {
      // Frame the ENTIRE vehicle cleanly on the left-center so the right-docked Garage panel never hides it
      this.orbitYaw += dt * 0.22;
      const radius = 8.0;
      const camX = px + Math.sin(this.orbitYaw) * radius;
      const camZ = pz + Math.cos(this.orbitYaw) * radius;
      this.tmpDesiredPos.set(camX, py + 2.05, camZ);
      // Offset look target slightly to the camera's right so the car sits in the open left ~65% viewport
      const camRightX = Math.cos(this.orbitYaw);
      const camRightZ = -Math.sin(this.orbitYaw);
      this.tmpDesiredLook.set(px + camRightX * 1.35, py + 0.92, pz + camRightZ * 1.35);
      this.smoothCamPos.lerp(this.tmpDesiredPos, Math.min(1, dt * 8.0));
      this.smoothCamLook.lerp(this.tmpDesiredLook, Math.min(1, dt * 8.0));
      this.camera.position.copy(this.smoothCamPos);
      this.camera.lookAt(this.smoothCamLook);
      return;
    }

    if (this.onFootMode && this.mode === 'playing') {
      const wx = this.walkerX;
      const wy = this.walkerY;
      const wz = this.walkerZ;
      const fX = -Math.sin(this.walkerHeading);
      const fZ = -Math.cos(this.walkerHeading);
      // Third-person human-scale camera (~1.75m height, 3.8m behind character)
      this.tmpDesiredPos.set(wx - fX * 4.0, wy + 2.15, wz - fZ * 4.0);
      this.tmpDesiredLook.set(wx + fX * 6.0, wy + 1.45, wz + fZ * 6.0);
      this.smoothCamPos.lerp(this.tmpDesiredPos, Math.min(1, dt * 10));
      this.smoothCamLook.lerp(this.tmpDesiredLook, Math.min(1, dt * 12));
      this.camera.position.copy(this.smoothCamPos);
      this.camera.lookAt(this.smoothCamLook);
      return;
    }

    const mode = this.save.cameraMode;
    // Forza Horizon-style dynamic FOV widening with speed (updates projection matrix only on visible delta)
    const speedRatio = Math.min(1, this.playerState.speedKmh / 145);
    const targetFov = mode === 'hood' ? 58 + speedRatio * 10 : 54 + speedRatio * 12;
    const nextFov = this.camera.fov + (targetFov - this.camera.fov) * Math.min(1, dt * 5.2);
    if (Math.abs(nextFov - this.camera.fov) > 0.05) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    const camSpec = this.getEffectivePlayerSpec();
    const lenExtra = Math.max(0, camSpec.lengthM - 4.3);
    const hExtra = Math.max(0, camSpec.heightM - 1.75);

    if (mode === 'hood') {
      this.tmpDesiredPos.set(px + this.tmpFwd.x * (0.85 + lenExtra * 0.25), py + 1.42 + hExtra * 0.72, pz + this.tmpFwd.z * (0.85 + lenExtra * 0.25));
      this.tmpDesiredLook.set(px + this.tmpFwd.x * 26, py + 1.15 + hExtra * 0.55, pz + this.tmpFwd.z * 26);
      this.camera.position.copy(this.tmpDesiredPos);
      this.camera.lookAt(this.tmpDesiredLook);
      return;
    }

    // Gentle corner look-ahead into turns so drifts feel expressive and predictable
    const turnLook = Math.max(-2.4, Math.min(2.4, -this.playerState.yawRate * 1.45));

    if (mode === 'orbit' || this.mode === 'photo') {
      this.orbitYaw += dt * (this.mode === 'photo' ? 0.16 : 0.42);
      const dist = (this.mode === 'photo' ? 9.8 : 8.5) + lenExtra * 0.85;
      this.tmpDesiredPos.set(px + Math.sin(this.orbitYaw) * dist, py + 3.2 + hExtra * 0.8, pz + Math.cos(this.orbitYaw) * dist);
      this.tmpDesiredLook.set(px, py + 1.0 + hExtra * 0.45, pz);
    } else if (mode === 'far') {
      const dist = 13.5 + lenExtra * 1.05;
      this.tmpDesiredPos.set(
        px - this.tmpFwd.x * dist - this.tmpRight.x * turnLook * 0.45,
        py + 6.4 + hExtra * 1.15,
        pz - this.tmpFwd.z * dist - this.tmpRight.z * turnLook * 0.45
      );
      this.tmpDesiredLook.set(
        px + this.tmpFwd.x * (8 + lenExtra * 0.4) + this.tmpRight.x * turnLook * 0.65,
        py + 1.2 + hExtra * 0.65,
        pz + this.tmpFwd.z * (8 + lenExtra * 0.4) + this.tmpRight.z * turnLook * 0.65
      );
    } else {
      // Standard expressive chase camera pulling back slightly with speed + scaling for tall lorries & buses
      const speedPull = Math.min(2.8, this.playerState.speedKmh * 0.017);
      const dist = 8.4 + lenExtra * 1.05 + speedPull;
      const height = 3.45 + hExtra * 1.35 - speedRatio * 0.22;
      this.tmpDesiredPos.set(
        px - this.tmpFwd.x * dist - this.tmpRight.x * turnLook * 0.52,
        py + height,
        pz - this.tmpFwd.z * dist - this.tmpRight.z * turnLook * 0.52
      );
      this.tmpDesiredLook.set(
        px + this.tmpFwd.x * (6.8 + lenExtra * 0.45) + this.tmpRight.x * turnLook * 0.72,
        py + 1.15 + hExtra * 0.72,
        pz + this.tmpFwd.z * (6.8 + lenExtra * 0.45) + this.tmpRight.z * turnLook * 0.72
      );
    }

    this.smoothCamPos.lerp(this.tmpDesiredPos, Math.min(1, dt * 6.8));
    this.smoothCamLook.lerp(this.tmpDesiredLook, Math.min(1, dt * 8.6));
    this.camera.position.copy(this.smoothCamPos);
    if (this.cameraShake > 0.004) {
      const shakeAmt = this.cameraShake * 0.28;
      this.camera.position.x += (Math.random() - 0.5) * shakeAmt;
      this.camera.position.y += (Math.random() - 0.5) * shakeAmt * 0.7;
      this.cameraShake = Math.max(0, this.cameraShake - dt * 4.5);
    }
    this.camera.lookAt(this.smoothCamLook);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      // Wait for software GL frame completion + breathing gap so compositor remains responsive
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        const startWait = performance.now();
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || performance.now() - startWait > 1500) {
            gl.deleteSync(sync);
            this.timeoutId = window.setTimeout(this.tick, 110);
          } else {
            this.timeoutId = window.setTimeout(poll, 45);
          }
        };
        this.timeoutId = window.setTimeout(poll, 45);
      } else {
        this.timeoutId = window.setTimeout(this.tick, 140);
      }
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.elapsed += dt;
    this.fpsAvg = this.fpsAvg * 0.9 + (1 / Math.max(0.001, rawDt)) * 0.1;

    if (this.toast && this.elapsed > this.toastExpiry) {
      this.toast = null;
    }

    const activePlay = this.mode === 'playing';
    const pausedSim = this.mode === 'paused';

    // Adaptive graphics scaling runs only during active driving so menus never cause false downgrades
    const scaleDecision = this.autoGraphics.sampleFrame(rawDt, activePlay && !this.webglLost);
    if (scaleDecision.changed) {
      this.applyQualityProfile(scaleDecision.tier, true);
    }

    if (!pausedSim) {
      this.simTime += dt;
    }

    const crossing = evaluateCrossingSchedule(this.simTime);
    const wp = WEATHER_PARAMS[this.save.weather];
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const tune = this.save.tunes[spec.id] ?? createDefaultTune(spec);

    // Autonomous AI Climate / Weather / Daylight Director (adapts smoothly to biome & elevation!)
    if (!pausedSim && this.aiClimateEnabled && this.mode === 'playing') {
      const activePlace = getPlaceById(this.save.activePlaceId);
      const clim = stepAiClimateDirector(
        this.aiClimateState,
        this.save.timePreset,
        this.save.weather,
        this.save.season,
        activePlace.biome,
        this.activeRealTile?.minimap.baseElevationM ?? activePlace.elevationM,
        dt
      );
      if (clim.changed) {
        this.save.timePreset = clim.timePreset;
        this.save.weather = clim.weather;
        this.save.season = clim.season;
        this.applyAtmosphere();
      }
    }

    // Fixed-timestep physics when actively driving (or walking in On-Foot Mode!)
    const activeSpec = this.getEffectivePlayerSpec();
    let brakingNow = false;
    if (activePlay && this.onFootMode) {
      const inp = this.readInput();
      if (Math.abs(inp.steer) > 0.05) {
        this.walkerHeading -= inp.steer * 2.4 * dt;
      }
      const walkSpeed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 7.6 : 4.8;
      const moveFwd = (inp.throttle - inp.brake) * walkSpeed;
      if (Math.abs(moveFwd) > 0.05) {
        const nx = this.walkerX - Math.sin(this.walkerHeading) * moveFwd * dt;
        const nz = this.walkerZ - Math.cos(this.walkerHeading) * moveFwd * dt;
        this.walkerX = nx;
        this.walkerZ = nz;
        this.walkerWalkPhase += dt * Math.abs(moveFwd) * 2.4;
      }
      this.walkerY = this.sampleRealSurfaceY(this.walkerX, this.walkerZ);
      if (this.walkerMesh) {
        this.walkerMesh.position.set(this.walkerX, this.walkerY, this.walkerZ);
        this.walkerMesh.rotation.y = this.walkerHeading;
        this.walkerRig?.setWalkPose(this.walkerWalkPhase, Math.abs(moveFwd) > 0.05 ? 0.55 : 0);
      }
    } else if (activePlay) {
      const manualInput = this.readInput();
      const manualOverride =
        manualInput.throttle > 0.1 || manualInput.brake > 0.1 || Math.abs(manualInput.steer) > 0.15 || manualInput.handbrake > 0.1;
      let input = manualInput;
      if (this.aiAutopilot && !manualOverride) {
        const vehR = this.getVehicleCollisionRadius();
        const roads = this.activeRealTile
          ? this.activeRealTile.roadPaths
          : [{ k: 'primary', p: TRAFFIC_LOOP_MAIN.map((pt) => [pt.x, pt.z] as [number, number]) }];
        const buildings = this.activeRealTile?.buildingBoxes ?? [];
        const trees = this.activeRealTile?.treeObstacles ?? [];
        const vehicles = this.activeRealTile
          ? this.activeRealTile.getTrafficObstacles()
          : this.traffic.slice(0, this.activeTrafficLimit).map((t) => ({
              x: t.x,
              z: t.z,
              r: t.type === 'bus' ? 2.75 : t.type === 'truck' ? 2.4 : 1.65,
              kind: 'vehicle' as const,
            }));
        input = computeAutopilotInput(
          this.playerState.x,
          this.playerState.z,
          this.playerState.heading,
          this.playerState.speedKmh,
          wp.wetness,
          vehR,
          roads,
          buildings,
          trees,
          vehicles,
          this.autopilotState,
          dt
        );
      } else if (this.aiAutopilot && manualOverride) {
        this.autopilotState.statusLabel = 'Manual Override';
      }

      brakingNow = input.brake > 0.1 || input.handbrake > 0.1;
      if (brakingNow && this.activeEcosystemSpec?.hasAirBrakes && this.playerState.speedKmh > 18) {
        this.audio.playAirBrakeHiss();
      }
      this.physicsAccum += dt;
      const fixedStep = 1 / 60;
      let steps = 0;
      while (this.physicsAccum >= fixedStep && steps < 4) {
        const prevX = this.playerState.x;
        const prevZ = this.playerState.z;
        stepVehiclePhysics(
          this.playerState,
          input,
          activeSpec,
          tune,
          fixedStep,
          wp.wetness,
          this.sampleGround,
          this.checkRailBarrier,
          this.activeRealTile ? null : WORLD_BOUNDS
        );
        if (this.playerState.lastImpactSpeed > 1.8) {
          this.cameraShake = Math.min(1.0, Math.max(this.cameraShake, this.playerState.lastImpactSpeed * 0.12));
          if (this.playerState.lastImpactSpeed > 5.0 && now - this.lastImpactToastMs > 2400) {
            this.lastImpactToastMs = now;
            const what =
              this.playerState.lastHitType === 'tree'
                ? 'Tree'
                : this.playerState.lastHitType === 'building'
                  ? 'Building'
                  : this.playerState.lastHitType === 'train'
                    ? 'Train'
                    : this.playerState.lastHitType === 'vehicle'
                      ? 'Traffic Vehicle'
                      : this.playerState.lastHitType === 'border'
                        ? this.save.borderMode === 'district'
                          ? 'District Border'
                          : 'Kerala State Border'
                        : 'Barrier';
            this.pushToast(
              `${what} Impact`,
              this.playerState.lastHitType === 'border'
                ? 'Switch border mode in Settings (Kerala State / District / No Border).'
                : 'Solid collision — try AI Drive [I] for auto-avoidance.',
              'warn',
              2.4
            );
          }
        }
        const stepDistM = Math.hypot(this.playerState.x - prevX, this.playerState.z - prevZ);
        if (stepDistM > 0.001 && stepDistM < 8) {
          this.save.totalKmDriven += stepDistM / 1000;
        }
        this.physicsAccum -= fixedStep;
        steps += 1;
      }
      if (now - this.lastOdomPersistMs > 4000) {
        this.lastOdomPersistMs = now;
        persistSave(this.save);
      }

      // Seamless cross-tile streaming: when approaching tile edge inside Kerala, auto-stream next real OSM + DEM tile!
      if (this.activeRealTile && !this.realTileLoading && now - this.lastStreamReCenterMs > 12000) {
        const streamEdgeX = Math.max(280, Math.min(540, this.activeRealTile.boundsHalfW - 40));
        const streamEdgeZ = Math.max(260, Math.min(540, this.activeRealTile.boundsHalfH - 40));
        if (Math.abs(this.playerState.x) > streamEdgeX || Math.abs(this.playerState.z) > streamEdgeZ) {
          this.lastStreamReCenterMs = now;
          const origin = this.activeRealTile.meta.origin;
          const nextLat = origin.lat - this.playerState.z / 111320;
          const nextLon = origin.lon + this.playerState.x / (111320 * Math.cos(origin.lat * (Math.PI / 180)));
          if (this.save.borderMode === 'none' || isPointInsideKeralaBorder(nextLat, nextLon, 0.045)) {
            void this.travelToCoordinates(nextLat, nextLon, `Kerala (${nextLat.toFixed(3)}°N, ${nextLon.toFixed(3)}°E)`);
          }
        }
      }
    }

    // Update vehicle visual rig (classic tunable rig OR rich ecosystem rig)
    const headlightsOn = this.currentNightFactor > 0.25 || wp.rainIntensity > 0.25;
    this.playerRig.updateFromState(this.playerState, brakingNow, headlightsOn);
    if (this.ecosystemPlayerMesh) {
      this.ecosystemPlayerMesh.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
      this.ecosystemPlayerMesh.rotation.y = this.playerState.heading;
      this.ecosystemPlayerMesh.rotation.x = this.playerState.pitch;
      this.ecosystemPlayerMesh.rotation.z = this.playerState.roll;
      const wheels = this.ecosystemPlayerMesh.userData.wheels as THREE.Object3D[] | undefined;
      if (wheels) {
        const wR = (this.ecosystemPlayerMesh.userData.wheelRadius as number | undefined) ?? 0.36;
        this.ecoWheelAngle -= (this.playerState.speedMps * dt) / Math.max(0.18, wR);
        for (let wi = 0; wi < wheels.length; wi++) wheels[wi].rotation.x = this.ecoWheelAngle;
      }
      const fronts = this.ecosystemPlayerMesh.userData.frontPivots as THREE.Object3D[] | undefined;
      if (fronts) {
        for (let fi = 0; fi < fronts.length; fi++) fronts[fi].rotation.y = -this.playerState.steerAngle * 0.7;
      }
      const mixer = this.ecosystemPlayerMesh.userData.mixerDrum as THREE.Object3D | undefined;
      if (mixer) mixer.rotation.y += dt * (1.0 + Math.min(2.0, this.playerState.speedMps * 0.1));
      if (this.ecosystemPlayerMesh.userData.hasEmergencyLights) {
        const red = this.ecosystemPlayerMesh.getObjectByName('beaconRed') as THREE.Mesh | undefined;
        const blue = this.ecosystemPlayerMesh.getObjectByName('beaconBlue') as THREE.Mesh | undefined;
        const phase = Math.floor(this.elapsed / 0.14) % 2 === 0;
        const intense = this.sirenActive ? 4.2 : 1.6;
        if (red) (red.material as THREE.MeshStandardMaterial).emissiveIntensity = phase ? intense : 0.2;
        if (blue) (blue.material as THREE.MeshStandardMaterial).emissiveIntensity = phase ? 0.2 : intense;
      }
    }

    // Stream spatial chunks around the car (O(chunks), zero allocations when unchanged)
    if (this.activeRealTile) {
      this.activeRealTile.chunkManager.update(
        this.onFootMode ? this.walkerX : this.playerState.x,
        this.onFootMode ? this.walkerZ : this.playerState.z,
        activePlay && !this.onFootMode ? this.playerState.vx : 0,
        activePlay && !this.onFootMode ? this.playerState.vz : 0,
        this.activeChunkRadius + 1
      );
      if (!pausedSim) {
        this.activeRealTile.update(this.elapsed, dt, { x: this.playerState.x, z: this.playerState.z });
      }
    } else {
      this.world.chunkManager.update(
        this.mode === 'title' ? -18 : this.playerState.x,
        this.mode === 'title' ? 10 : this.playerState.z,
        activePlay ? this.playerState.vx : 0,
        activePlay ? this.playerState.vz : 0,
        this.activeChunkRadius
      );

      // Update world animations, railway & traffic
      if (!pausedSim) {
        this.world.update(this.elapsed, dt, this.currentWindStrength);
        if (this.activeDistrictHasRailway) {
          this.world.railway.update(crossing, this.elapsed);
        }
        this.updateTraffic(dt, this.activeDistrictHasRailway && (crossing.gateAngle > 0.25 || crossing.warningActive));
        this.updateNpcs(dt);
      }
    }

    // Update rain streaks near player or camera focus
    this.rain.update(
      this.mode === 'title' ? -18 : this.playerState.x,
      this.mode === 'title' ? 2 : this.playerState.y,
      this.mode === 'title' ? 10 : this.playerState.z,
      dt,
      this.playerState.vx,
      this.playerState.vz
    );

    // Keep shadow frustum anchored around the player vehicle
    if (this.sunLight.castShadow) {
      const atm = getAtmosphere(this.save.timePreset, this.save.weather, this.save.season);
      this.sunLight.position.set(
        this.playerState.x + atm.sunPos[0] * 0.45,
        this.playerState.y + atm.sunPos[1] * 0.55,
        this.playerState.z + atm.sunPos[2] * 0.45
      );
      this.sunLight.target.position.set(this.playerState.x, this.playerState.y, this.playerState.z);
    }

    // Crossing bell audio cue near rail line (only in hub mode & districts with railways!)
    const nearCrossingAudio =
      !this.activeRealTile &&
      this.activeDistrictHasRailway &&
      Math.abs(this.playerState.x - RAIL_X) < 34 &&
      (Math.abs(this.playerState.z - CROSSING_Z_MAIN) < 28 || Math.abs(this.playerState.z - CROSSING_Z_SOUTH) < 28);
    if (activePlay && crossing.warningActive && nearCrossingAudio) {
      this.audio.playCrossingBell(this.elapsed);
    }

    // Audio engine update with per-vehicle procedural sound profile
    this.audio.update(
      this.playerState.rpm,
      this.onFootMode ? 0 : this.playerState.speedKmh,
      activeSpec.powertrain === 'ev',
      wp.rainIntensity,
      activePlay && !this.onFootMode,
      this.activeEcosystemSpec?.soundProfile
    );

    // Check discoveries and active mission (skip hub missions when exploring real town layout)
    if (!this.activeRealTile) {
      this.checkProgression(dt, crossing.phase);
    }

    // Camera follow / tour
    this.updateCamera(dt);

    // Keep atmospheric sky dome centered on camera & drifting with seasonal wind
    this.skyDome.update(this.elapsed, this.camera.position, this.currentWindStrength);

    // Render frame
    if (!this.webglLost) {
      this.renderer.render(this.scene, this.camera);
    }

    // Emit HUD snapshot at <= 10 Hz
    if (now - this.lastSnapshotMs >= 100) {
      this.emitSnapshot(false);
    }

    this.scheduleNextFrame();
  };

  private emitSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastSnapshotMs < 95) return;
    this.lastSnapshotMs = now;

    const crossing = evaluateCrossingSchedule(this.simTime);
    const mission = this.getActiveMission();
    const spec = getVehicleSpec(this.save.selectedVehicleId);
    const currentTune = this.save.tunes[spec.id] ?? createDefaultTune(spec);
    const stageInfo = getConstructionStageForDay(this.save.worldDay);

    let objLabel = this.save.language === 'ml' ? 'സ്വതന്ത്ര യാത്ര' : 'Free Drive';
    let objX: number | null = null;
    let objZ: number | null = null;
    let objDist: number | null = null;
    if (mission) {
      if (mission.pickup && !this.activeMissionPickedUp) {
        objLabel = mission.pickup.label;
        objX = mission.pickup.x;
        objZ = mission.pickup.z;
      } else {
        objLabel = mission.target.label;
        objX = mission.target.x;
        objZ = mission.target.z;
      }
      objDist = Math.round(Math.hypot(objX - this.playerState.x, objZ - this.playerState.z));
    }

    const crossingWarningNear =
      this.activeDistrictHasRailway &&
      crossing.warningActive &&
      Math.abs(this.playerState.x - RAIL_X) < 42 &&
      (Math.abs(this.playerState.z - CROSSING_Z_MAIN) < 32 || Math.abs(this.playerState.z - CROSSING_Z_SOUTH) < 32);

    const activePlace = getPlaceById(this.save.activePlaceId);
    const activeDistrict = KERALA_DISTRICTS.find((d) => d.id === activePlace.districtId);

    this.onSnapshot({
      mode: this.mode,
      speedKmh: Math.round(this.playerState.speedKmh),
      gear: this.playerState.gear,
      rpm: Math.round(this.playerState.rpm),
      surface: this.playerState.surface,
      wetness: this.playerState.wetness,
      assistActive: this.playerState.assistActive,
      heading: this.playerState.heading,
      playerX: this.playerState.x,
      playerZ: this.playerState.z,
      cameraMode: this.save.cameraMode,
      credits: this.save.credits,
      discoveredIds: [...this.save.discoveredIds],
      completedMissionIds: [...this.save.completedMissionIds],
      activeMissionId: this.activeMissionId,
      activeMissionPickedUp: this.activeMissionPickedUp,
      objectiveLabel: objLabel,
      objectiveX: objX,
      objectiveZ: objZ,
      objectiveDistanceM: objDist,
      crossingPhase: crossing.phase,
      crossingWarningNear,
      worldDay: this.save.worldDay,
      constructionStageLabel: stageInfo.label,
      selectedVehicleId: this.save.selectedVehicleId,
      currentTune: { ...currentTune },
      qualityMode: this.save.qualityMode,
      qualityTier: this.save.qualityTier,
      chunkStats: this.world.chunkManager.getStats(),
      webglLost: this.webglLost,
      language: this.save.language,
      muted: this.save.muted,
      weather: this.save.weather,
      timePreset: this.save.timePreset,
      season: this.save.season,
      trafficBlips: this.traffic.slice(0, this.activeTrafficLimit).map((t) => ({ x: t.x, z: t.z, type: t.type })),
      toast: this.toast,
      discoveryCard: this.discoveryCard,
      fps: Math.round(this.fpsAvg),
      activePlaceId: activePlace.place_id,
      activePlaceName: activePlace.name_en,
      activePlaceMl: activePlace.name_ml,
      activeDistrictName: activeDistrict ? activeDistrict.name : activePlace.districtId,
      activeLat: activePlace.lat,
      activeLon: activePlace.lon,
      activeElevationM: activePlace.elevationM,
      activeBiomeLabel: BIOME_LABELS[activePlace.biome],
      totalKmDriven: this.save.totalKmDriven,
      favoritePlaceIds: [...this.save.favoritePlaceIds],
      tripHistory: [...this.save.tripHistory],
      radioEnabled: this.save.radioEnabled,
      radioStationId: this.save.radioStationId,
      radioVolume: this.save.radioVolume,
      radioTrackTitle: getCurrentProgramTitle(
        getStationById(this.save.radioStationId),
        this.elapsed,
        this.save.language
      ),
      realTileMode: this.realTileMode,
      realTileLoading: this.realTileLoading,
      availableRealTileId: matchRealTileId(this.save.activePlaceId, this.realTileIndex),
      realTileBuildingCount: this.activeRealTile?.meta.counts.buildings ?? 0,
      realTileRoadCount: this.activeRealTile?.meta.counts.roads ?? 0,
      realTileLabel: this.activeRealTile?.meta.label ?? '',
      realTileSource: this.activeRealTile?.minimap.source ?? null,
      realMinimap: this.activeRealTile?.minimap ?? null,
      activeDistrictHasRailway: this.activeDistrictHasRailway,
      activeDistrictHasSeaCoast: this.activeDistrictHasSeaCoast,
      aiAutopilot: this.aiAutopilot,
      aiDriveStatus: this.autopilotState.statusLabel,
      aiClimateEnabled: this.aiClimateEnabled,
      aiClimateSummary: this.aiClimateState.summary,
      aiPlanLoading: this.aiPlanLoading,
      onFootMode: this.onFootMode,
      sirenActive: this.sirenActive,
      activeHasEmergencyLights: Boolean(this.activeEcosystemSpec?.hasEmergencyLights),
      borderMode: this.save.borderMode,
      activeVehicleDisplayName: this.activeEcosystemSpec?.displayName ?? spec.displayName,
      activeSoundProfile: this.activeEcosystemSpec?.soundProfile ?? (spec.powertrain === 'ev' ? 'ev_quiet' : spec.vehicleClass === 'auto' ? 'auto_3w' : 'petrol_car'),
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    if (this.timeoutId !== null) window.clearTimeout(this.timeoutId);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('blur', this.clearInputs);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.audio.dispose();
    this.tex.dispose();
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
