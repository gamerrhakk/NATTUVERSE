import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DEFAULT_SPAWN,
  FICTIONAL_DISTRICTS,
  FICTIONAL_LANDMARKS,
  FictionalDistrict,
  FictionalLandmark,
  SampledRoadPolyline,
  fictionalGroundHeightAt,
  fictionalSurfaceAt,
  findDistrictAt,
  getSampledRoadPolylines,
  isPointInsideRegionBorder,
  nearestInwardRegionNormal,
  nearestRoadNode,
  findFictionalRoute,
} from '../world/fictionalWorld';
import { createFictionalTextures, FictionalTexturePack } from '../world/fictionalTextures';
import { buildFictionalWorld, BuiltFictionalWorld } from '../world/fictionalWorldBuilder';
import { createAtmosphericSkyDome, SkyDomeRig } from '../world/skyDome';
import { buildArticulatedNpc, ArticulatedNpcRig } from '../world/npcMesh';
import { buildPlayerVehicleRig, buildTrafficMesh, TrafficVehicleType, VehicleRig } from '../vehicles/vehicleRig';
import {
  AmbientGlbRig,
  buildGlbVehicleRig,
  buildAmbientGlbVehicleRig,
  DiscoveredGlbVehicle,
  GlbVehicleRig,
} from '../vehicles/glbRig';
import {
  computeSafeHeadwaySpeed,
  pickTrafficVehiclesByRarity,
  TurnSignalMode,
} from '../vehicles/vehicleRigMath';
import {
  VehicleSpec,
  VehicleTune,
  createDefaultTune,
  getVehicleSpec,
} from '../data/vehicles';
import {
  BarrierCheckResult,
  GroundSample,
  VehicleInput,
  VehicleState,
  createInitialVehicleState,
  stepVehiclePhysics,
} from '../physics/vehiclePhysics';
import { CircleObstacle, resolveVehicleCollisions } from '../physics/collisions';
import { ProceduralAudio } from '../systems/audio';
import { QUALITY_PROFILES, QualityTierId } from '../data/sources';
import {
  CharacterId,
  canSwitchCharacter,
  getCharacterById,
} from '../systems/characterSystem';
import {
  MissionStore,
  abandonActiveMission,
  acceptMission,
  createInitialMissionStore,
  getMissionById,
  tickActiveMission,
} from '../systems/missionEngine';
import {
  NATTUVERSE_RACES,
  RaceState,
  createRaceState,
  tickRaceState,
} from '../systems/raceEngine';

export type FictionalBorderMode = 'region' | 'district' | 'none';
export type EngineCameraMode = 'chase' | 'far' | 'hood' | 'orbit';
export type EngineTimePreset = 'dawn' | 'morning' | 'golden' | 'sunset' | 'night';
export type EngineWeatherId = 'sunny' | 'overcast' | 'drizzle' | 'monsoon' | 'mist';

export interface EngineHudSnapshot {
  x: number;
  y: number;
  z: number;
  heading: number;
  speedKmh: number;
  gear: number;
  rpm: number;
  surface: string;
  slipRatio: number;
  districtId: string;
  districtName: string;
  districtSubtitle: string;
  nearbyLandmarkId: string | null;
  nearbyLandmarkName: string | null;
  credits: number;
  totalKmDriven: number;
  activeCharacterId: CharacterId;
  activeCharacterName: string;
  selectedVehicleId: string;
  discoveredDistrictIds: string[];
  missionStore: MissionStore;
  activeMissionTitle: string | null;
  activeObjectiveLabel: string | null;
  activeObjectiveDistM: number | null;
  activeObjectiveX: number | null;
  activeObjectiveZ: number | null;
  raceState: RaceState | null;
  raceBestTimes: Record<string, number>;
  borderMode: FictionalBorderMode;
  timePreset: EngineTimePreset;
  weather: EngineWeatherId;
  qualityTier: QualityTierId;
  cameraMode: EngineCameraMode;
  onFootMode: boolean;
  muted: boolean;
  headlightsOn: boolean;
  turnSignal: TurnSignalMode;
  braking: boolean;
  reversing: boolean;
  glbVehicles: DiscoveredGlbVehicle[];
  toast: string | null;
  routePoints: [number, number][];
}

interface TrafficAgent {
  mesh: THREE.Group;
  glbRig?: AmbientGlbRig;
  poly: SampledRoadPolyline;
  distM: number;
  dir: 1 | -1;
  cruiseSpeedMps: number;
  speedMps: number;
  laneOffsetM: number;
  radius: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  braking: boolean;
  turnSignal: TurnSignalMode;
  isPolice: boolean;
}

interface TrackRacerAgent {
  glbRig: AmbientGlbRig;
  meta: DiscoveredGlbVehicle;
  distM: number;
  cruiseSpeedMps: number;
  speedMps: number;
  laneOffsetM: number;
  radius: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  prevHeading: number;
}

interface LightingConfig {
  zenith: number;
  horizon: number;
  ground: number;
  sunDir: [number, number, number];
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fogDensity: number;
  exposure: number;
  nightFactor: number;
  cloudCover: number;
  cloudColor: number;
}

const TIME_PRESETS: Record<EngineTimePreset, LightingConfig> = {
  dawn: {
    zenith: 0x2c4b75,
    horizon: 0xf2b58d,
    ground: 0x28342e,
    sunDir: [0.78, 0.22, -0.58],
    sunColor: 0xffc694,
    sunIntensity: 1.85,
    hemiSky: 0x8fb0d6,
    hemiGround: 0x3b352c,
    hemiIntensity: 0.72,
    fogDensity: 0.00088,
    exposure: 1.0,
    nightFactor: 0.28,
    cloudCover: 0.35,
    cloudColor: 0xffd4b5,
  },
  morning: {
    zenith: 0x357ec2,
    horizon: 0xcbe4f5,
    ground: 0x344c33,
    sunDir: [0.58, 0.62, -0.52],
    sunColor: 0xfff5dc,
    sunIntensity: 2.35,
    hemiSky: 0xbce0ff,
    hemiGround: 0x455638,
    hemiIntensity: 0.92,
    fogDensity: 0.00056,
    exposure: 1.08,
    nightFactor: 0.0,
    cloudCover: 0.3,
    cloudColor: 0xffffff,
  },
  golden: {
    zenith: 0x2674ba,
    horizon: 0xf2dbb8,
    ground: 0x3b583c,
    sunDir: [-0.62, 0.46, -0.62],
    sunColor: 0xffebcc,
    sunIntensity: 2.55,
    hemiSky: 0xbae0ff,
    hemiGround: 0x52523a,
    hemiIntensity: 0.94,
    fogDensity: 0.00048,
    exposure: 1.08,
    nightFactor: 0.0,
    cloudCover: 0.28,
    cloudColor: 0xffffff,
  },
  sunset: {
    zenith: 0x2c3c6b,
    horizon: 0xe88a5a,
    ground: 0x292522,
    sunDir: [-0.85, 0.16, -0.45],
    sunColor: 0xff9b62,
    sunIntensity: 1.95,
    hemiSky: 0x8e8eb8,
    hemiGround: 0x452d24,
    hemiIntensity: 0.66,
    fogDensity: 0.00082,
    exposure: 1.02,
    nightFactor: 0.42,
    cloudCover: 0.42,
    cloudColor: 0xffbd94,
  },
  night: {
    zenith: 0x0b1628,
    horizon: 0x1a2c44,
    ground: 0x0e1416,
    sunDir: [-0.45, 0.58, 0.66],
    sunColor: 0x9ec0f0,
    sunIntensity: 0.68,
    hemiSky: 0x2a466d,
    hemiGround: 0x161c22,
    hemiIntensity: 0.42,
    fogDensity: 0.00105,
    exposure: 0.96,
    nightFactor: 1.0,
    cloudCover: 0.22,
    cloudColor: 0x4a5e78,
  },
};

function createSoftShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  g.addColorStop(0, 'rgba(8, 12, 10, 0.78)');
  g.addColorStop(0.65, 'rgba(8, 12, 10, 0.34)');
  g.addColorStop(1, 'rgba(8, 12, 10, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function createFictionalPlateTex(text = 'NV 01 PRN'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4f8a';
  ctx.fillRect(0, 0, 34, 64);
  ctx.fillStyle = '#e6b85c';
  ctx.font = '700 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NV', 17, 38);
  ctx.strokeStyle = '#1a2026';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#15191d';
  ctx.font = '700 32px monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 144, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function isSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
    }
  } catch {
    // ignore
  }
  return false;
}

function samplePolylineAt(
  poly: SampledRoadPolyline,
  distM: number
): { x: number; z: number; tx: number; tz: number } {
  const pts = poly.points;
  if (pts.length === 0) return { x: 0, z: 0, tx: 0, tz: -1 };
  let rem = Math.max(0, Math.min(poly.lengthM, distM));
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const seg = Math.hypot(bx - ax, bz - az);
    if (rem <= seg || i === pts.length - 2) {
      const t = seg > 1e-4 ? Math.max(0, Math.min(1, rem / seg)) : 0;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dz) || 1;
      return { x: ax + dx * t, z: az + dz * t, tx: dx / len, tz: dz / len };
    }
    rem -= seg;
  }
  const last = pts[pts.length - 1];
  return { x: last[0], z: last[1], tx: 0, tz: -1 };
}

function pointInPolygonXZ(x: number, z: number, poly: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const zi = poly[i][1];
    const xj = poly[j][0];
    const zj = poly[j][1];
    const hit = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

export interface NattuverseEngineOptions {
  container: HTMLElement;
  initialVehicleId?: string;
  initialTunes?: Record<string, VehicleTune>;
  initialCredits?: number;
  initialQualityTier?: QualityTierId;
  initialTimePreset?: EngineTimePreset;
  initialWeather?: EngineWeatherId;
  initialBorderMode?: FictionalBorderMode;
  initialCameraMode?: EngineCameraMode;
  initialMuted?: boolean;
  initialCharacterId?: CharacterId;
  initialMissionStore?: MissionStore;
  initialDiscoveredDistricts?: string[];
  initialTotalKm?: number;
  initialRaceBestTimes?: Record<string, number>;
  onHudUpdate: (snapshot: EngineHudSnapshot) => void;
  onPersistState?: () => void;
}

export class NattuverseEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private skyDome: SkyDomeRig;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private tex: FictionalTexturePack;
  private world: BuiltFictionalWorld;
  private shadowTex: THREE.CanvasTexture;
  private plateTex: THREE.CanvasTexture;
  private isSoftwareGl: boolean;
  private audio = new ProceduralAudio();

  private vehicleSpec: VehicleSpec;
  private tunes: Record<string, VehicleTune> = {};
  private vehicleRig: VehicleRig;
  private activeGlbRig: GlbVehicleRig | null = null;
  private activeGlbMeta: DiscoveredGlbVehicle | null = null;
  private glbVehicles: DiscoveredGlbVehicle[] = [];
  private headlightsManual: boolean | null = null;
  private turnSignal: TurnSignalMode = 'off';
  private simElapsedSec = 0;
  private prevBrakeInput = 0;
  private vehicleState: VehicleState;
  private input: VehicleInput = { throttle: 0, brake: 0, steer: 0, handbrake: 0 };

  private onFootMode = false;
  private playerNpc: ArticulatedNpcRig;
  private walkX = DEFAULT_SPAWN.x;
  private walkZ = DEFAULT_SPAWN.z;
  private walkHeading = 0;
  private walkPhase = 0;

  private traffic: TrafficAgent[] = [];
  private trackRacers: TrackRacerAgent[] = [];
  private trackLoopPts: [number, number][] = [];
  private trackLoopLengthM = 0;
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private beaconGroup: THREE.Group;
  private beaconDiamond: THREE.Mesh;
  private beaconRing: THREE.Mesh;

  private cameraMode: EngineCameraMode = 'chase';
  private viewMode: 'title' | 'playing' | 'paused' | 'garage' = 'title';
  private orbitYaw = 0;
  private orbitPitch = 0.24;
  private camPos = new THREE.Vector3(DEFAULT_SPAWN.x, 8, DEFAULT_SPAWN.z + 18);
  private camTarget = new THREE.Vector3(DEFAULT_SPAWN.x, 2, DEFAULT_SPAWN.z);

  private qualityTier: QualityTierId;
  private timePreset: EngineTimePreset;
  private weather: EngineWeatherId;
  private borderMode: FictionalBorderMode;
  private muted: boolean;
  private activeCharacterId: CharacterId;
  private credits: number;
  private totalKmDriven: number;
  private discoveredDistrictIds: Set<string>;
  private missionStore: MissionStore;
  private raceState: RaceState | null = null;
  private raceBestTimes: Record<string, number>;
  private routePoints: [number, number][] = [];

  private toast: string | null = null;
  private toastUntil = 0;
  private lastBorderNoticeAt = 0;
  private onHudUpdate: (s: EngineHudSnapshot) => void;
  private onPersistState?: () => void;

  private rafId: number | null = null;
  private softTimerId: number | null = null;
  private disposed = false;
  private lastFrameMs = 0;
  private elapsedSec = 0;
  private physicsAccum = 0;
  private hudAccum = 0;
  private lodAccum = 0;
  private lastDistrictId = 'perunila';
  private pointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private readonly tmpVec = new THREE.Vector3();
  private readonly tmpLook = new THREE.Vector3();

  constructor(opts: NattuverseEngineOptions) {
    this.container = opts.container;
    this.onHudUpdate = opts.onHudUpdate;
    this.onPersistState = opts.onPersistState;

    this.tunes = { ...(opts.initialTunes ?? {}) };
    this.vehicleSpec = getVehicleSpec(opts.initialVehicleId ?? 'kaveri-rs');
    if (!this.tunes[this.vehicleSpec.id]) {
      this.tunes[this.vehicleSpec.id] = createDefaultTune(this.vehicleSpec);
    }
    this.credits = opts.initialCredits ?? 600;
    this.totalKmDriven = opts.initialTotalKm ?? 0;
    this.timePreset = opts.initialTimePreset ?? 'golden';
    this.weather = opts.initialWeather ?? 'sunny';
    this.borderMode = opts.initialBorderMode ?? 'region';
    this.cameraMode = opts.initialCameraMode ?? 'chase';
    this.muted = opts.initialMuted ?? false;
    this.activeCharacterId = opts.initialCharacterId ?? 'ilan_dev';
    this.missionStore = opts.initialMissionStore
      ? structuredClone(opts.initialMissionStore)
      : createInitialMissionStore();
    this.discoveredDistrictIds = new Set(opts.initialDiscoveredDistricts ?? ['perunila']);
    this.raceBestTimes = { ...(opts.initialRaceBestTimes ?? {}) };

    // Renderer
    const w = Math.max(320, opts.container.clientWidth || window.innerWidth);
    const h = Math.max(240, opts.container.clientHeight || window.innerHeight);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.isSoftwareGl = isSoftwareWebGL(this.renderer);
    this.qualityTier = this.isSoftwareGl ? 'lite' : opts.initialQualityTier ?? 'high';
    const profile = QUALITY_PROFILES[this.qualityTier];

    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, profile.pixelRatioCap)
    );
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_PRESETS[this.timePreset].exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && profile.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // Scene + IBL (RoomEnvironment on EVERY device for consistent PBR paint/glass!)
    this.scene = new THREE.Scene();
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    this.fog = new THREE.FogExp2(TIME_PRESETS[this.timePreset].horizon, TIME_PRESETS[this.timePreset].fogDensity);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 1650);

    // Sky Dome
    this.skyDome = createAtmosphericSkyDome();
    this.scene.add(this.skyDome.mesh);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xaad0f0, 0x4a4530, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdba4, 2.4);
    this.sunLight.position.set(-120, 95, -90);
    this.sunLight.castShadow = !this.isSoftwareGl && profile.shadowsEnabled;
    this.sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const sc = 92;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Fictional HD World
    const maxAniso = this.isSoftwareGl ? 1 : this.renderer.capabilities.getMaxAnisotropy();
    this.tex = createFictionalTextures(maxAniso);
    this.world = buildFictionalWorld(this.tex, this.isSoftwareGl ? 0.55 : profile.foliageScale);
    this.scene.add(this.world.root);

    // Player Vehicle
    this.shadowTex = createSoftShadowTex();
    this.plateTex = createFictionalPlateTex('NV 01 PRN');
    const spawnY = fictionalGroundHeightAt(DEFAULT_SPAWN.x, DEFAULT_SPAWN.z);
    this.vehicleState = createInitialVehicleState(
      DEFAULT_SPAWN.x,
      spawnY + 0.18,
      DEFAULT_SPAWN.z,
      DEFAULT_SPAWN.heading
    );
    this.vehicleRig = buildPlayerVehicleRig(
      this.vehicleSpec,
      this.getCurrentTune(),
      this.shadowTex,
      this.plateTex
    );
    this.vehicleRig.updateFromState(this.vehicleState, false, this.timePreset === 'night');
    this.scene.add(this.vehicleRig.root);

    // Articulated On-Foot Protagonist
    this.playerNpc = buildArticulatedNpc('commuter', 0);
    this.applyCharacterVisuals();
    this.playerNpc.group.visible = false;
    this.scene.add(this.playerNpc.group);

    // Objective / Race Waypoint Beacon
    this.beaconGroup = new THREE.Group();
    const ringGeo = new THREE.TorusGeometry(6.5, 0.35, 8, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe6b85c, transparent: true, opacity: 0.78 });
    this.beaconRing = new THREE.Mesh(ringGeo, ringMat);
    this.beaconRing.position.y = 0.6;
    const diaGeo = new THREE.OctahedronGeometry(2.1, 0);
    const diaMat = new THREE.MeshBasicMaterial({ color: 0xffd778, transparent: true, opacity: 0.9 });
    this.beaconDiamond = new THREE.Mesh(diaGeo, diaMat);
    this.beaconDiamond.position.y = 14;
    this.beaconGroup.add(this.beaconRing, this.beaconDiamond);
    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);

    // Rain particle field
    const dropCount = 900;
    this.rainPositions = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 90;
      this.rainPositions[i * 3 + 1] = Math.random() * 40;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xcbe4f5,
      size: 0.32,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(rainGeo, rainMat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Ambient AI Traffic on fictional roads
    this.spawnTraffic(this.isSoftwareGl ? 6 : profile.maxTraffic);

    // Apply initial atmosphere & LOD
    this.applyAtmosphere();
    this.world.updateDistanceLOD(this.vehicleState.x, this.vehicleState.z, profile.viewDistance);
    this.audio.setMuted(this.muted);

    // Bind resize & orbit drag listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);

    // Auto-discover any .glb vehicles placed in public/models/vehicles/ (zero-404)
    this.discoverGlbVehicles();

    // Initial HUD snapshot & loop start
    this.emitHud();
    this.lastFrameMs = performance.now();
    this.scheduleNextTick();
  }

  private getEffectiveHeadlightsOn(): boolean {
    if (this.headlightsManual !== null) return this.headlightsManual;
    return this.timePreset === 'night' || this.timePreset === 'sunset' || this.weather === 'monsoon';
  }

  private cleanupActiveGlbRig(): void {
    if (this.activeGlbRig) {
      this.scene.remove(this.activeGlbRig.root);
      this.activeGlbRig.dispose();
      this.activeGlbRig = null;
    }
  }

  private clearTrafficAndRacers(): void {
    for (const a of this.traffic) {
      this.scene.remove(a.mesh);
      a.glbRig?.dispose();
    }
    this.traffic = [];
    for (const r of this.trackRacers) {
      this.scene.remove(r.glbRig.root);
      r.glbRig.dispose();
    }
    this.trackRacers = [];
  }

  private async discoverGlbVehicles(): Promise<void> {
    try {
      const res = await fetch('/api/vehicles/models');
      if (!res.ok) return;
      const data = (await res.json()) as { models?: DiscoveredGlbVehicle[] };
      if (!Array.isArray(data.models) || this.disposed) return;
      this.glbVehicles = data.models;
      this.emitHud();

      if (this.glbVehicles.length > 0) {
        const roadCount = this.isSoftwareGl ? 6 : 12;
        void this.populateGlbRoadTraffic(roadCount);
        void this.populateTrackRaceCars();
      }
    } catch {
      // Static-only fallback: keep procedural traffic cleanly when server endpoint is absent
    }
  }

  private async populateGlbRoadTraffic(targetCount: number): Promise<void> {
    const polys = getSampledRoadPolylines().filter((p) => p.points.length >= 2 && p.lengthM > 140);
    if (polys.length === 0) return;

    const chosen = pickTrafficVehiclesByRarity(this.glbVehicles, targetCount, 2026);
    if (chosen.length === 0) return;

    // Build all rigs first so there's zero half-empty flash on roads
    const built: TrafficAgent[] = [];
    for (let i = 0; i < chosen.length; i++) {
      if (this.disposed) {
        for (const b of built) b.glbRig?.dispose();
        return;
      }
      const meta = chosen[i];
      try {
        const rig = await buildAmbientGlbVehicleRig(meta, this.shadowTex);
        if (this.disposed) {
          rig.dispose();
          for (const b of built) b.glbRig?.dispose();
          return;
        }
        // Spread traffic gently across distinct roads around Perunila and regional arterials (no jams!)
        const poolSize = i < Math.ceil(chosen.length * 0.55) ? Math.min(14, polys.length) : polys.length;
        const poly = polys[(i * 2) % poolSize];
        const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
        const usableLen = Math.max(40, poly.lengthM - 32);
        const distM = 16 + ((i * 97 + 29) % Math.floor(usableLen));
        const laneOffsetM = Math.max(2.2, poly.edge.widthM * 0.25);
        const cruiseSpeedMps =
          meta.category === 'bus' || meta.category === 'truck'
            ? 8.2
            : meta.category === 'auto'
              ? 7.0
              : meta.category === 'bike'
                ? 10.6
                : meta.isPolice
                  ? 12.2
                  : 11.2;
        const pt = samplePolylineAt(poly, distM);
        const nx = -pt.tz;
        const nz = pt.tx;
        const sx = pt.x + nx * dir * laneOffsetM;
        const sz = pt.z + nz * dir * laneOffsetM;
        const gy = fictionalGroundHeightAt(sx, sz);
        const fx = pt.tx * dir;
        const fz = pt.tz * dir;
        const heading = Math.atan2(-fx, -fz);

        rig.update({
          x: sx,
          y: gy + (poly.edge.isBridge ? 0.34 : 0.16),
          z: sz,
          heading,
          speedMps: cruiseSpeedMps,
          steerAngle: 0,
          braking: false,
          headlightsOn: this.getAmbientHeadlightsOn(),
          turnSignal: 'off',
          elapsedSec: this.simElapsedSec,
          dt: 0,
        });

        built.push({
          mesh: rig.root,
          glbRig: rig,
          poly,
          distM,
          dir,
          cruiseSpeedMps,
          speedMps: cruiseSpeedMps,
          laneOffsetM,
          radius: rig.radiusM,
          x: sx,
          z: sz,
          vx: fx * cruiseSpeedMps,
          vz: fz * cruiseSpeedMps,
          braking: false,
          turnSignal: 'off',
          isPolice: meta.isPolice,
        });
      } catch {
        // Skip any single unreadable GLB cleanly
      }
    }

    if (built.length > 0 && !this.disposed) {
      // Remove legacy procedural traffic boxes and add real GLB traffic
      for (const old of this.traffic) {
        this.scene.remove(old.mesh);
        old.glbRig?.dispose();
      }
      this.traffic = built;
      for (const a of this.traffic) {
        this.scene.add(a.mesh);
      }
    }
  }

  private buildTrackLoop(): void {
    const track = NATTUVERSE_RACES[0];
    if (!track || track.checkpoints.length < 3) return;
    const pts: [number, number][] = track.checkpoints.map((cp) => [cp.x, cp.z]);
    pts.push([track.checkpoints[0].x, track.checkpoints[0].z]);
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      total += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    }
    this.trackLoopPts = pts;
    this.trackLoopLengthM = total;
  }

  private sampleTrackLoopAt(distM: number): { x: number; z: number; tx: number; tz: number } {
    const pts = this.trackLoopPts;
    if (pts.length < 2 || this.trackLoopLengthM <= 1) return { x: -340, z: -20, tx: 0, tz: -1 };
    let rem = ((distM % this.trackLoopLengthM) + this.trackLoopLengthM) % this.trackLoopLengthM;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const seg = Math.hypot(bx - ax, bz - az);
      if (rem <= seg || i === pts.length - 2) {
        const t = seg > 1e-4 ? Math.max(0, Math.min(1, rem / seg)) : 0;
        const dx = bx - ax;
        const dz = bz - az;
        const len = Math.hypot(dx, dz) || 1;
        return { x: ax + dx * t, z: az + dz * t, tx: dx / len, tz: dz / len };
      }
      rem -= seg;
    }
    return { x: pts[0][0], z: pts[0][1], tx: 0, tz: -1 };
  }

  private async populateTrackRaceCars(): Promise<void> {
    this.buildTrackLoop();
    if (this.trackLoopLengthM <= 1) return;
    const trackCars = this.glbVehicles.filter((m) => !m.roadAllowed || m.rarity === 'track_only');
    if (trackCars.length === 0) return;

    const built: TrackRacerAgent[] = [];
    for (let i = 0; i < trackCars.length; i++) {
      if (this.disposed) {
        for (const r of built) r.glbRig.dispose();
        return;
      }
      const meta = trackCars[i];
      try {
        const rig = await buildAmbientGlbVehicleRig(meta, this.shadowTex);
        if (this.disposed) {
          rig.dispose();
          for (const r of built) r.glbRig.dispose();
          return;
        }
        const distM = (i / trackCars.length) * this.trackLoopLengthM;
        const laneOffsetM = (i - (trackCars.length - 1) * 0.5) * 2.8;
        const cruiseSpeedMps = /formula|f1/i.test(meta.fileName) ? 31 : 26;
        const pt = this.sampleTrackLoopAt(distM);
        const nx = -pt.tz;
        const nz = pt.tx;
        const sx = pt.x + nx * laneOffsetM;
        const sz = pt.z + nz * laneOffsetM;
        const gy = fictionalGroundHeightAt(sx, sz);
        const heading = Math.atan2(-pt.tx, -pt.tz);
        rig.update({
          x: sx,
          y: gy + 0.16,
          z: sz,
          heading,
          speedMps: cruiseSpeedMps,
          steerAngle: 0,
          braking: false,
          headlightsOn: this.getAmbientHeadlightsOn(),
          turnSignal: 'off',
          elapsedSec: this.simElapsedSec,
          dt: 0,
        });
        built.push({
          glbRig: rig,
          meta,
          distM,
          cruiseSpeedMps,
          speedMps: cruiseSpeedMps,
          laneOffsetM,
          radius: rig.radiusM,
          x: sx,
          z: sz,
          vx: pt.tx * cruiseSpeedMps,
          vz: pt.tz * cruiseSpeedMps,
          prevHeading: heading,
        });
      } catch {
        // Ignore single load failure
      }
    }

    if (built.length > 0 && !this.disposed) {
      for (const old of this.trackRacers) {
        this.scene.remove(old.glbRig.root);
        old.glbRig.dispose();
      }
      this.trackRacers = built;
      for (const r of this.trackRacers) {
        this.scene.add(r.glbRig.root);
      }
    }
  }

  private getAmbientHeadlightsOn(): boolean {
    return (
      this.timePreset === 'night' ||
      this.timePreset === 'sunset' ||
      this.weather === 'monsoon' ||
      this.weather === 'drizzle'
    );
  }

  toggleHeadlights(): void {
    const next = !this.getEffectiveHeadlightsOn();
    this.headlightsManual = next;
    this.showToast(next ? 'Headlights ON' : 'Headlights OFF', 1.4);
    this.emitHud();
  }

  toggleTurnSignal(mode: 'left' | 'right' | 'hazard'): void {
    this.turnSignal = this.turnSignal === mode ? 'off' : mode;
    const label =
      this.turnSignal === 'left'
        ? 'Left indicator ON'
        : this.turnSignal === 'right'
        ? 'Right indicator ON'
        : this.turnSignal === 'hazard'
        ? 'Hazard lights ON'
        : 'Indicators OFF';
    this.showToast(label, 1.3);
    this.emitHud();
  }

  private getCurrentTune(): VehicleTune {
    if (!this.tunes[this.vehicleSpec.id]) {
      this.tunes[this.vehicleSpec.id] = createDefaultTune(this.vehicleSpec);
    }
    return this.tunes[this.vehicleSpec.id];
  }

  private applyCharacterVisuals(): void {
    const profile = getCharacterById(this.activeCharacterId);
    // Tint torso shirt mesh safely (child index 3 in npcMesh is torso)
    this.playerNpc.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.BoxGeometry) {
        const p = obj.geometry.parameters;
        if (Math.abs(p.height - 0.56) < 0.05 && obj.material instanceof THREE.MeshStandardMaterial) {
          obj.material.color.setHex(profile.shirtHex);
        }
      }
    });
  }

  private spawnTraffic(targetCount: number): void {
    const polys = getSampledRoadPolylines().filter((p) => p.points.length >= 2 && p.lengthM > 140);
    if (polys.length === 0) return;
    const types: TrafficVehicleType[] = ['sedan', 'hatch', 'suv', 'bus', 'auto', 'van', 'truck'];
    const colors = [0xd6453a, 0x2f6d8c, 0x2e825a, 0xd8a846, 0xe8e2d4, 0x3b4958, 0xbf633b];

    for (let i = 0; i < targetCount; i++) {
      // Bias half the traffic around Perunila starter ring so the world immediately feels alive!
      const poly = i < Math.ceil(targetCount * 0.55) ? polys[i % Math.min(13, polys.length)] : polys[i % polys.length];
      const t = types[i % types.length];
      const col = colors[(i * 3) % colors.length];
      const mesh = buildTrafficMesh(t, col);
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const distM = ((i * 73) % Math.max(40, Math.floor(poly.lengthM - 20))) + 10;
      const laneOffsetM = Math.max(2.1, poly.edge.widthM * 0.24);
      const speedMps = t === 'bus' || t === 'truck' ? 8.5 : t === 'auto' ? 7.2 : 11.5;
      const pt = samplePolylineAt(poly, distM);
      const nx = -pt.tz;
      const nz = pt.tx;
      const sx = pt.x + nx * dir * laneOffsetM;
      const sz = pt.z + nz * dir * laneOffsetM;
      const gy = fictionalGroundHeightAt(sx, sz);
      mesh.position.set(sx, gy + 0.12, sz);
      const fx = pt.tx * dir;
      const fz = pt.tz * dir;
      mesh.rotation.y = Math.atan2(-fx, -fz);
      this.scene.add(mesh);

      this.traffic.push({
        mesh,
        poly,
        distM,
        dir,
        cruiseSpeedMps: speedMps,
        speedMps,
        laneOffsetM,
        radius: t === 'bus' || t === 'truck' ? 2.6 : 1.7,
        x: sx,
        z: sz,
        vx: fx * speedMps,
        vz: fz * speedMps,
        braking: false,
        turnSignal: 'off',
        isPolice: false,
      });
    }
  }

  private updateTraffic(dt: number): void {
    const px = this.vehicleState.x;
    const pz = this.vehicleState.z;
    const lightsOn = this.getAmbientHeadlightsOn();

    for (let i = 0; i < this.traffic.length; i++) {
      const a = this.traffic[i];
      const curPt = samplePolylineAt(a.poly, a.distM);
      const fwdX = curPt.tx * a.dir;
      const fwdZ = curPt.tz * a.dir;

      let targetSpeed = a.cruiseSpeedMps;
      let braking = false;

      // Only yield to player when player is genuinely AHEAD in the agent's forward cone
      const toPx = px - a.x;
      const toPz = pz - a.z;
      const dPlayer = Math.hypot(toPx, toPz);
      const aheadDot = dPlayer > 0.01 ? (toPx * fwdX + toPz * fwdZ) / dPlayer : 0;
      if (aheadDot > 0.45 && dPlayer < 24) {
        const hw = computeSafeHeadwaySpeed(a.cruiseSpeedMps, dPlayer, 9.5, Math.max(0, this.vehicleState.speedKmh / 3.6));
        targetSpeed = Math.min(targetSpeed, hw.targetSpeedMps);
        braking = braking || hw.braking;
      }

      // Smooth headway spacing behind nearest same-lane vehicle (prevents jams & overlaps!)
      for (let j = 0; j < this.traffic.length; j++) {
        if (i === j) continue;
        const b = this.traffic[j];
        if (a.poly === b.poly && a.dir === b.dir) {
          const gap = (b.distM - a.distM) * a.dir;
          if (gap > 0 && gap < 44) {
            const hw = computeSafeHeadwaySpeed(a.cruiseSpeedMps, gap, Math.max(12, a.radius + b.radius + 7), b.speedMps);
            if (hw.targetSpeedMps < targetSpeed) {
              targetSpeed = hw.targetSpeedMps;
              braking = braking || hw.braking;
            }
          }
        }
      }

      const rate = targetSpeed < a.speedMps ? 9.5 : 4.2;
      a.speedMps += Math.max(-rate * dt, Math.min(rate * dt, targetSpeed - a.speedMps));
      a.braking = braking || targetSpeed < a.speedMps - 0.8;

      // Subtle amber turn signal near road segment turnaround points
      const nearEnd = a.distM > a.poly.lengthM - 28 || a.distM < 28;
      a.turnSignal = nearEnd ? (a.dir > 0 ? 'right' : 'left') : 'off';

      a.distM += a.dir * a.speedMps * dt;
      if (a.distM >= a.poly.lengthM - 6) {
        a.distM = a.poly.lengthM - 6;
        a.dir = -1;
      } else if (a.distM <= 6) {
        a.distM = 6;
        a.dir = 1;
      }

      const pt = samplePolylineAt(a.poly, a.distM);
      // Left-hand traffic offset
      const nx = -pt.tz;
      const nz = pt.tx;
      a.x = pt.x + nx * a.dir * a.laneOffsetM;
      a.z = pt.z + nz * a.dir * a.laneOffsetM;
      const gy = fictionalGroundHeightAt(a.x, a.z);
      const fx = pt.tx * a.dir;
      const fz = pt.tz * a.dir;
      const heading = Math.atan2(-fx, -fz);
      a.vx = fx * a.speedMps;
      a.vz = fz * a.speedMps;

      if (a.glbRig) {
        a.glbRig.update({
          x: a.x,
          y: gy + (a.poly.edge.isBridge ? 0.34 : 0.16),
          z: a.z,
          heading,
          speedMps: a.speedMps,
          steerAngle: nearEnd ? (a.dir > 0 ? -0.18 : 0.18) : 0,
          braking: a.braking,
          headlightsOn: lightsOn,
          turnSignal: a.turnSignal,
          elapsedSec: this.simElapsedSec,
          dt,
        });
      } else {
        a.mesh.position.set(a.x, gy + 0.16, a.z);
        a.mesh.rotation.y = heading;
        const wheels = a.mesh.userData.wheels as THREE.Object3D[] | undefined;
        if (wheels && a.speedMps > 0.05) {
          const spin = a.speedMps * dt * 2.4;
          for (let k = 0; k < wheels.length; k++) wheels[k].rotation.x -= spin;
        }
      }
    }

    // Track-only formula/GT/hypercars running fast laps around Perunila Grand Ring Circuit
    if (this.trackLoopLengthM > 1 && this.trackRacers.length > 0) {
      for (const r of this.trackRacers) {
        const ptNow = this.sampleTrackLoopAt(r.distM);
        const ptAhead = this.sampleTrackLoopAt(r.distM + 26);
        const turnDot = Math.max(-1, Math.min(1, ptNow.tx * ptAhead.tx + ptNow.tz * ptAhead.tz));
        const cornering = turnDot < 0.92;
        const target = cornering ? r.cruiseSpeedMps * 0.62 : r.cruiseSpeedMps;
        const rate = target < r.speedMps ? 14 : 9;
        r.speedMps += Math.max(-rate * dt, Math.min(rate * dt, target - r.speedMps));
        r.distM = (r.distM + r.speedMps * dt) % this.trackLoopLengthM;

        const pt = this.sampleTrackLoopAt(r.distM);
        const nx = -pt.tz;
        const nz = pt.tx;
        r.x = pt.x + nx * r.laneOffsetM;
        r.z = pt.z + nz * r.laneOffsetM;
        const gy = fictionalGroundHeightAt(r.x, r.z);
        const heading = Math.atan2(-pt.tx, -pt.tz);
        let dHeading = heading - r.prevHeading;
        while (dHeading > Math.PI) dHeading -= Math.PI * 2;
        while (dHeading < -Math.PI) dHeading += Math.PI * 2;
        r.prevHeading = heading;
        const steerAngle = Math.max(-0.32, Math.min(0.32, dHeading * 3.5));

        r.vx = pt.tx * r.speedMps;
        r.vz = pt.tz * r.speedMps;
        r.glbRig.update({
          x: r.x,
          y: gy + 0.16,
          z: r.z,
          heading,
          speedMps: r.speedMps,
          steerAngle,
          braking: cornering && target < r.speedMps - 0.5,
          headlightsOn: lightsOn,
          turnSignal: 'off',
          elapsedSec: this.simElapsedSec,
          dt,
        });
      }
    }
  }

  private applyAtmosphere(): void {
    const cfg = TIME_PRESETS[this.timePreset];
    const profile = QUALITY_PROFILES[this.qualityTier];
    const isRainy = this.weather === 'monsoon' || this.weather === 'drizzle';
    const isMist = this.weather === 'mist';
    const isCloudy = this.weather === 'overcast' || isRainy || isMist;

    const u = this.skyDome.uniforms;
    u.uZenithColor.value.setHex(cfg.zenith).lerp(new THREE.Color(0x4b5c66), isRainy ? 0.55 : isCloudy ? 0.3 : 0);
    u.uHorizonColor.value.setHex(cfg.horizon).lerp(new THREE.Color(0x8899a2), isRainy ? 0.52 : isMist ? 0.45 : isCloudy ? 0.28 : 0);
    u.uGroundColor.value.setHex(cfg.ground);
    u.uSunDir.value.set(cfg.sunDir[0], cfg.sunDir[1], cfg.sunDir[2]).normalize();
    u.uSunColor.value.setHex(cfg.sunColor);
    u.uCloudCover.value = this.weather === 'monsoon' ? 0.92 : this.weather === 'overcast' ? 0.78 : this.weather === 'drizzle' ? 0.72 : isMist ? 0.65 : cfg.cloudCover;
    u.uCloudColor.value.setHex(cfg.cloudColor).lerp(new THREE.Color(0x526068), isRainy ? 0.5 : 0);
    u.uNightFactor.value = cfg.nightFactor;

    this.fog.color.copy(u.uHorizonColor.value);
    const fogMult = this.weather === 'monsoon' ? 1.85 : isMist ? 2.1 : this.weather === 'drizzle' ? 1.45 : 1.0;
    this.fog.density = cfg.fogDensity * fogMult * profile.fogScale;

    this.sunLight.color.setHex(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity * (this.weather === 'monsoon' ? 0.48 : isCloudy ? 0.72 : 1.0);
    this.hemiLight.color.setHex(cfg.hemiSky);
    this.hemiLight.groundColor.setHex(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity * (this.weather === 'monsoon' ? 0.85 : 1.0);
    this.renderer.toneMappingExposure = cfg.exposure;

    this.world.setNightFactor(cfg.nightFactor);
    this.rainPoints.visible = isRainy;
  }

  private getWetness(): number {
    if (this.weather === 'monsoon') return 0.85;
    if (this.weather === 'drizzle') return 0.48;
    if (this.weather === 'mist') return 0.25;
    return 0;
  }

  private sampleGround = (x: number, z: number, heading: number, wheelbase: number): GroundSample => {
    const fwdX = -Math.sin(heading);
    const fwdZ = -Math.cos(heading);
    const hw = wheelbase * 0.5;
    const roadLift = (sx: number, sz: number) => (fictionalSurfaceAt(sx, sz) === 'asphalt' ? 0.16 : 0);
    const hC = fictionalGroundHeightAt(x, z) + roadLift(x, z);
    const hF = fictionalGroundHeightAt(x + fwdX * hw, z + fwdZ * hw) + roadLift(x + fwdX * hw, z + fwdZ * hw);
    const hR = fictionalGroundHeightAt(x - fwdX * hw, z - fwdZ * hw) + roadLift(x - fwdX * hw, z - fwdZ * hw);
    return {
      height: hC,
      heightFront: hF,
      heightRear: hR,
      surface: fictionalSurfaceAt(x, z),
    };
  };

  private checkBarriers = (
    nextX: number,
    nextZ: number,
    prevX: number,
    prevZ: number
  ): BarrierCheckResult => {
    // 1. User-selectable fictional border (never-trap rule: only block crossing OUT from inside!)
    if (this.borderMode === 'region') {
      const insideNext = isPointInsideRegionBorder(nextX, nextZ, 28);
      const insidePrev = isPointInsideRegionBorder(prevX, prevZ, 28);
      if (!insideNext && insidePrev) {
        const n = nearestInwardRegionNormal(nextX, nextZ);
        if (this.elapsedSec - this.lastBorderNoticeAt > 3.5) {
          this.lastBorderNoticeAt = this.elapsedSec;
          this.showToast('Reached the NATTUVERSE regional border.');
        }
        return {
          blocked: true,
          pushX: prevX + n.normalX * 0.6,
          pushZ: prevZ + n.normalZ * 0.6,
          normalX: n.normalX,
          normalZ: n.normalZ,
          hitType: 'border',
        };
      }
    } else if (this.borderMode === 'district') {
      const curDist = findDistrictAt(prevX, prevZ);
      const insidePrev = pointInPolygonXZ(prevX, prevZ, curDist.polygon);
      const insideNext = pointInPolygonXZ(nextX, nextZ, curDist.polygon);
      if (!insideNext && insidePrev) {
        const nx = curDist.centerX - nextX;
        const nz = curDist.centerZ - nextZ;
        const len = Math.hypot(nx, nz) || 1;
        if (this.elapsedSec - this.lastBorderNoticeAt > 3.5) {
          this.lastBorderNoticeAt = this.elapsedSec;
          this.showToast(`District lock: staying inside ${curDist.name}.`);
        }
        return {
          blocked: true,
          pushX: prevX + (nx / len) * 0.5,
          pushZ: prevZ + (nz / len) * 0.5,
          normalX: nx / len,
          normalZ: nz / len,
          hitType: 'border',
        };
      }
    }

    // 2. Solid building / tree / traffic + track race car collisions
    const vehObs: CircleObstacle[] = [
      ...this.traffic.map((t) => ({
        x: t.x,
        z: t.z,
        r: t.radius,
        vx: t.vx,
        vz: t.vz,
        kind: 'vehicle' as const,
      })),
      ...this.trackRacers.map((r) => ({
        x: r.x,
        z: r.z,
        r: r.radius,
        vx: r.vx,
        vz: r.vz,
        kind: 'vehicle' as const,
      })),
    ];
    const vehR = Math.max(0.95, this.vehicleSpec.widthM * 0.52);
    const res = resolveVehicleCollisions(
      nextX,
      nextZ,
      prevX,
      prevZ,
      vehR,
      this.world.buildingBoxes,
      this.world.treeObstacles,
      vehObs
    );
    if (res.blocked) {
      return {
        blocked: true,
        pushX: res.pushX,
        pushZ: res.pushZ,
        normalX: res.normalX,
        normalZ: res.normalZ,
        hitType: res.hitType,
      };
    }
    return { blocked: false };
  };

  private updateCamera(dt: number): void {
    const smooth = 1 - Math.exp(-7.5 * Math.min(0.05, dt));
    if (this.viewMode === 'title') {
      // Sweeping scenic showcase circling Perunila Grand Boulevard showing Villa, Arcade, Hospital, School & Skyline
      const a = this.elapsedSec * 0.14;
      const r = 138;
      const desiredX = Math.sin(a) * r;
      const desiredZ = 18 + Math.cos(a) * r * 1.15;
      const desiredY = 46 + Math.sin(a * 0.7) * 8;
      this.camera.position.set(desiredX, desiredY, desiredZ);
      this.camera.lookAt(0, 6, -32);
      return;
    }

    const px = this.onFootMode ? this.walkX : this.vehicleState.x;
    const py = this.onFootMode ? fictionalGroundHeightAt(this.walkX, this.walkZ) + 1.5 : this.vehicleState.y;
    const pz = this.onFootMode ? this.walkZ : this.vehicleState.z;
    const heading = this.onFootMode ? this.walkHeading : this.vehicleState.heading;

    if (this.viewMode === 'garage') {
      const angle = heading + 0.65 + this.orbitYaw;
      const dist = Math.max(5.8, this.vehicleSpec.lengthM * 1.65);
      // Offset look slightly left so right-docked Garage panel never covers the vehicle
      const rightX = Math.cos(angle);
      const rightZ = -Math.sin(angle);
      this.tmpVec.set(px + Math.sin(angle) * dist, py + 2.05, pz + Math.cos(angle) * dist);
      this.tmpLook.set(px + rightX * 1.15, py + 0.85, pz + rightZ * 1.15);
      this.camPos.lerp(this.tmpVec, smooth);
      this.camTarget.lerp(this.tmpLook, smooth);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camTarget);
      return;
    }

    if (this.onFootMode) {
      const backX = Math.sin(heading + this.orbitYaw) * 5.2;
      const backZ = Math.cos(heading + this.orbitYaw) * 5.2;
      this.tmpVec.set(px + backX, py + 2.2 + this.orbitPitch * 3, pz + backZ);
      this.tmpLook.set(px, py + 0.4, pz);
      this.camPos.lerp(this.tmpVec, smooth);
      this.camTarget.lerp(this.tmpLook, smooth);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camTarget);
      return;
    }

    const fwdX = -Math.sin(heading);
    const fwdZ = -Math.cos(heading);
    if (this.cameraMode === 'hood') {
      this.tmpVec.set(px + fwdX * 0.45, py + this.vehicleSpec.heightM * 0.78, pz + fwdZ * 0.45);
      this.tmpLook.set(px + fwdX * 26, py + 1.15, pz + fwdZ * 26);
      this.camera.position.copy(this.tmpVec);
      this.camera.lookAt(this.tmpLook);
      return;
    }

    if (this.cameraMode === 'orbit') {
      const a = heading + this.orbitYaw;
      const dist = 9.5;
      this.tmpVec.set(
        px + Math.sin(a) * dist * Math.cos(this.orbitPitch),
        py + 2.0 + Math.sin(this.orbitPitch) * dist,
        pz + Math.cos(a) * dist * Math.cos(this.orbitPitch)
      );
      this.tmpLook.set(px, py + 1.0, pz);
    } else {
      const dist = this.cameraMode === 'far' ? 12.2 : 8.2;
      const elev = this.cameraMode === 'far' ? 4.8 : 3.2;
      const speedPull = Math.min(2.6, this.vehicleState.speedKmh * 0.015);
      this.tmpVec.set(px - fwdX * (dist + speedPull), py + elev, pz - fwdZ * (dist + speedPull));
      this.tmpLook.set(px + fwdX * 7.5, py + 1.1, pz + fwdZ * 7.5);
    }

    this.camPos.lerp(this.tmpVec, smooth);
    this.camTarget.lerp(this.tmpLook, smooth);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
  }

  private getActiveObjective(): {
    label: string;
    x: number;
    z: number;
    title: string;
  } | null {
    if (this.raceState && this.raceState.active) {
      const track = NATTUVERSE_RACES.find((r) => r.id === this.raceState!.trackId);
      const cp = track?.checkpoints[this.raceState.nextCheckpointIndex];
      if (track && cp) {
        return {
          title: `${track.name} · Lap ${this.raceState.lap}/${track.laps}`,
          label: `Checkpoint ${this.raceState.nextCheckpointIndex + 1}/${track.checkpoints.length}`,
          x: cp.x,
          z: cp.z,
        };
      }
    }
    if (this.missionStore.activeMissionId) {
      const def = getMissionById(this.missionStore.activeMissionId);
      const st = this.missionStore.states[this.missionStore.activeMissionId];
      if (def && st && st.status === 'ACTIVE') {
        const obj = def.objectives[st.activeObjectiveIndex];
        if (obj) {
          return { title: def.title, label: obj.label, x: obj.targetX, z: obj.targetZ };
        }
      }
    }
    return null;
  }

  private stepSimulation(dt: number): void {
    this.elapsedSec += dt;

    if (this.viewMode === 'playing') {
      const prevX = this.onFootMode ? this.walkX : this.vehicleState.x;
      const prevZ = this.onFootMode ? this.walkZ : this.vehicleState.z;

      if (this.onFootMode) {
        const speed = this.input.handbrake > 0.5 ? 7.8 : 4.6;
        this.walkHeading -= this.input.steer * 2.2 * dt;
        const move = this.input.throttle - this.input.brake;
        const fx = -Math.sin(this.walkHeading);
        const fz = -Math.cos(this.walkHeading);
        const nx = this.walkX + fx * move * speed * dt;
        const nz = this.walkZ + fz * move * speed * dt;
        const chk = this.checkBarriers(nx, nz, this.walkX, this.walkZ);
        if (!chk.blocked) {
          this.walkX = nx;
          this.walkZ = nz;
        }
        const gy = fictionalGroundHeightAt(this.walkX, this.walkZ);
        this.playerNpc.group.position.set(this.walkX, gy, this.walkZ);
        this.playerNpc.group.rotation.y = this.walkHeading + Math.PI;
        if (Math.abs(move) > 0.05) {
          this.walkPhase += dt * (this.input.handbrake > 0.5 ? 11 : 7.5);
          this.playerNpc.setWalkPose(this.walkPhase, 0.55);
        } else {
          this.playerNpc.setWalkPose(0, 0);
        }
      } else {
        // Always pass worldBounds = null so there are zero hidden legacy bounding boxes!
        stepVehiclePhysics(
          this.vehicleState,
          this.input,
          this.vehicleSpec,
          this.getCurrentTune(),
          dt,
          this.getWetness(),
          this.sampleGround,
          this.checkBarriers,
          null
        );
        this.simElapsedSec += dt;
        const braking = this.input.brake > 0.1 || this.input.handbrake > 0.1;
        const reversing = this.vehicleState.gear < 0;
        const headlightsOn = this.getEffectiveHeadlightsOn();
        this.vehicleRig.updateFromState(this.vehicleState, braking, headlightsOn, {
          reversing,
          turnSignal: this.turnSignal,
          elapsedSec: this.simElapsedSec,
          characterId: this.activeCharacterId,
        });
      }

      const curX = this.onFootMode ? this.walkX : this.vehicleState.x;
      const curZ = this.onFootMode ? this.walkZ : this.vehicleState.z;
      const moved = Math.hypot(curX - prevX, curZ - prevZ);
      if (moved < 25) this.totalKmDriven += moved / 1000;

      // District discovery tracking
      const dist = findDistrictAt(curX, curZ);
      if (dist.id !== this.lastDistrictId) {
        this.lastDistrictId = dist.id;
        if (!this.discoveredDistrictIds.has(dist.id)) {
          this.discoveredDistrictIds.add(dist.id);
          this.credits += 100;
          this.audio.playChime('discover');
          this.showToast(`Discovered ${dist.name} · +100 credits`);
          this.onPersistState?.();
        } else {
          this.showToast(`${dist.name} — ${dist.subtitle}`);
        }
      }

      // Mission tick
      const mRes = tickActiveMission(this.missionStore, curX, curZ);
      if (mRes.missionCompleted) {
        this.credits += mRes.creditsAwarded;
        this.audio.playChime('mission');
        this.showToast(
          mRes.creditsAwarded > 0
            ? `Completed "${mRes.missionCompleted.title}" · +${mRes.creditsAwarded} credits!`
            : `Replayed "${mRes.missionCompleted.title}"!`
        );
        this.onPersistState?.();
      } else if (mRes.objectiveCompletedLabel) {
        this.audio.playChime('discover');
        this.showToast(`Objective done: ${mRes.objectiveCompletedLabel}`);
      }

      // Race tick
      if (this.raceState && this.raceState.active) {
        const track = NATTUVERSE_RACES.find((r) => r.id === this.raceState!.trackId);
        if (track) {
          const rRes = tickRaceState(this.raceState, track, curX, curZ, dt);
          if (rRes.finishedNow) {
            this.credits += track.rewardCredits;
            if (this.raceState.bestTimeSec !== null) {
              this.raceBestTimes[track.id] = this.raceState.bestTimeSec;
            }
            this.audio.playChime('mission');
            this.showToast(
              `Finished ${track.name} in ${this.raceState.elapsedSec.toFixed(1)}s · +${track.rewardCredits} credits!`
            );
            this.onPersistState?.();
          } else if (rRes.hitCheckpoint) {
            this.audio.playChime('discover');
          }
        }
      }

      // Update Web Audio engine + diesel air brakes + rain bed
      const rainAmt = this.weather === 'monsoon' ? 1 : this.weather === 'drizzle' ? 0.45 : 0;
      const activeSound = this.activeGlbMeta
        ? this.activeGlbMeta.soundProfile
        : this.vehicleSpec.vehicleClass === 'ev'
          ? 'ev_quiet'
          : this.vehicleSpec.vehicleClass === 'auto'
            ? 'auto_3w'
            : this.vehicleSpec.vehicleClass === 'suv'
              ? 'diesel_suv'
              : 'commuter_i4';
      const isEv =
        activeSound === 'ev_quiet' ||
        activeSound === 'ev_hyper' ||
        this.vehicleSpec.vehicleClass === 'ev';
      const brakeNow = this.input.brake > 0.4 || this.input.handbrake > 0.4 ? 1 : 0;
      if (
        brakeNow &&
        !this.prevBrakeInput &&
        !this.onFootMode &&
        this.vehicleState.speedKmh > 12 &&
        (activeSound === 'diesel_bus' || activeSound === 'diesel_truck')
      ) {
        this.audio.playAirBrakeHiss();
      }
      this.prevBrakeInput = brakeNow;
      this.audio.setSoundProfile(activeSound);
      this.audio.update(
        this.vehicleState.rpm,
        this.vehicleState.speedKmh,
        isEv,
        rainAmt,
        !this.onFootMode,
        activeSound
      );
    } else {
      this.audio.update(900, 0, false, this.weather === 'monsoon' ? 0.5 : 0, false);
    }

    // Traffic always alive even behind title screen
    this.updateTraffic(dt);

    // Water subtle ripple animation
    this.world.animateWater(this.elapsedSec);

    // Objective beacon animation
    const obj = this.getActiveObjective();
    if (obj) {
      this.beaconGroup.visible = true;
      const by = fictionalGroundHeightAt(obj.x, obj.z);
      this.beaconGroup.position.set(obj.x, by, obj.z);
      this.beaconDiamond.rotation.y = this.elapsedSec * 1.8;
      this.beaconDiamond.position.y = 14 + Math.sin(this.elapsedSec * 2.5) * 1.8;
      const sc = 1 + Math.sin(this.elapsedSec * 3.0) * 0.08;
      this.beaconRing.scale.set(sc, sc, sc);
    } else {
      this.beaconGroup.visible = false;
    }

    // Rain streak follow player camera
    if (this.rainPoints.visible) {
      const cx = this.camera.position.x;
      const cy = this.camera.position.y;
      const cz = this.camera.position.z;
      const pos = this.rainPositions;
      const dropSpeed = this.weather === 'monsoon' ? 38 : 22;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] -= dropSpeed * dt;
        if (pos[i + 1] < cy - 16) {
          pos[i] = cx + (Math.random() - 0.5) * 86;
          pos[i + 1] = cy + 16 + Math.random() * 14;
          pos[i + 2] = cz + (Math.random() - 0.5) * 86;
        }
      }
      (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Keep shadow frustum anchored tightly around player for razor-sharp shadows
    const sx = this.onFootMode ? this.walkX : this.vehicleState.x;
    const sz = this.onFootMode ? this.walkZ : this.vehicleState.z;
    const cfg = TIME_PRESETS[this.timePreset];
    this.sunLight.position.set(
      sx + cfg.sunDir[0] * 140,
      Math.max(30, cfg.sunDir[1] * 140),
      sz + cfg.sunDir[2] * 140
    );
    this.sunLight.target.position.set(sx, fictionalGroundHeightAt(sx, sz), sz);
    this.sunLight.target.updateMatrixWorld();

    // Update camera & sky dome
    this.updateCamera(dt);
    this.skyDome.update(this.elapsedSec, this.camera.position, this.weather === 'monsoon' ? 2.4 : 1.0);

    // Periodic distance LOD culling
    this.lodAccum += dt;
    if (this.lodAccum > 0.35) {
      this.lodAccum = 0;
      const profile = QUALITY_PROFILES[this.qualityTier];
      this.world.updateDistanceLOD(sx, sz, profile.viewDistance);
    }

    // Clear expired toast
    if (this.toast && this.elapsedSec > this.toastUntil) {
      this.toast = null;
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;

    // Fixed-timestep physics accumulator (1/60s)
    const fixedStep = 1 / 60;
    this.physicsAccum = Math.min(0.12, this.physicsAccum + rawDt);
    while (this.physicsAccum >= fixedStep) {
      this.stepSimulation(fixedStep);
      this.physicsAccum -= fixedStep;
    }

    this.renderer.render(this.scene, this.camera);

    // Throttled HUD emission (<= 10Hz)
    this.hudAccum += rawDt;
    if (this.hudAccum >= 0.1) {
      this.hudAccum = 0;
      this.emitHud();
    }

    this.afterDraw();
  };

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.softTimerId = window.setTimeout(this.tick, 80);
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(): void {
    if (this.disposed) return;
    if (!this.isSoftwareGl) {
      this.rafId = window.requestAnimationFrame(this.tick);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.clientWaitSync(sync, 0, 0) : gl.ALREADY_SIGNALED;
        if (status === gl.TIMEOUT_EXPIRED) {
          this.softTimerId = window.setTimeout(poll, 16);
        } else {
          if (sync) gl.deleteSync(sync);
          this.softTimerId = window.setTimeout(this.tick, 80);
        }
      };
      this.softTimerId = window.setTimeout(poll, 16);
    } else {
      this.softTimerId = window.setTimeout(this.tick, 80);
    }
  }

  private emitHud(): void {
    const px = this.onFootMode ? this.walkX : this.vehicleState.x;
    const py = this.onFootMode ? fictionalGroundHeightAt(this.walkX, this.walkZ) : this.vehicleState.y;
    const pz = this.onFootMode ? this.walkZ : this.vehicleState.z;
    const dist = findDistrictAt(px, pz);

    let nearbyLm: FictionalLandmark | null = null;
    let bestD = 90;
    for (const lm of FICTIONAL_LANDMARKS) {
      const d = Math.hypot(px - lm.x, pz - lm.z);
      if (d < bestD) {
        bestD = d;
        nearbyLm = lm;
      }
    }

    const obj = this.getActiveObjective();
    const charProf = getCharacterById(this.activeCharacterId);

    this.onHudUpdate({
      x: px,
      y: py,
      z: pz,
      heading: this.onFootMode ? this.walkHeading : this.vehicleState.heading,
      speedKmh: this.onFootMode ? 0 : this.vehicleState.speedKmh,
      gear: this.onFootMode ? 0 : this.vehicleState.gear,
      rpm: this.onFootMode ? 0 : this.vehicleState.rpm,
      surface: this.vehicleState.surface,
      slipRatio: this.vehicleState.slipRatio,
      districtId: dist.id,
      districtName: dist.name,
      districtSubtitle: dist.subtitle,
      nearbyLandmarkId: nearbyLm?.id ?? null,
      nearbyLandmarkName: nearbyLm?.name ?? null,
      credits: this.credits,
      totalKmDriven: this.totalKmDriven,
      activeCharacterId: this.activeCharacterId,
      activeCharacterName: charProf.name,
      selectedVehicleId: this.vehicleSpec.id,
      discoveredDistrictIds: Array.from(this.discoveredDistrictIds),
      missionStore: structuredClone(this.missionStore),
      activeMissionTitle: obj?.title ?? null,
      activeObjectiveLabel: obj?.label ?? null,
      activeObjectiveDistM: obj ? Math.hypot(px - obj.x, pz - obj.z) : null,
      activeObjectiveX: obj?.x ?? null,
      activeObjectiveZ: obj?.z ?? null,
      raceState: this.raceState ? { ...this.raceState } : null,
      raceBestTimes: { ...this.raceBestTimes },
      borderMode: this.borderMode,
      timePreset: this.timePreset,
      weather: this.weather,
      qualityTier: this.qualityTier,
      cameraMode: this.cameraMode,
      onFootMode: this.onFootMode,
      muted: this.muted,
      headlightsOn: this.getEffectiveHeadlightsOn(),
      turnSignal: this.turnSignal,
      braking: this.input.brake > 0.1 || this.input.handbrake > 0.1,
      reversing: !this.onFootMode && this.vehicleState.gear < 0,
      glbVehicles: this.glbVehicles,
      toast: this.toast,
      routePoints: this.routePoints,
    });
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.cameraMode !== 'orbit' && this.viewMode !== 'garage' && !this.onFootMode) return;
    this.pointerDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.pointerDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.orbitYaw -= dx * 0.008;
    this.orbitPitch = Math.max(0.06, Math.min(0.85, this.orbitPitch + dy * 0.006));
  };

  private handlePointerUp = (): void => {
    this.pointerDragging = false;
  };

  // --- Public API for React Shell ---

  showToast(msg: string, durationSec = 3.6): void {
    this.toast = msg;
    this.toastUntil = this.elapsedSec + durationSec;
    this.emitHud();
  }

  unlockAudio(): void {
    this.audio.unlock();
  }

  playHorn(): void {
    this.audio.playHorn();
    if (this.activeGlbMeta?.isPolice) {
      const next = !this.audio.isSirenActive();
      this.audio.setSirenActive(next);
      this.showToast(next ? 'Police siren ON' : 'Police siren OFF', 1.4);
    }
  }

  setViewMode(mode: 'title' | 'playing' | 'paused' | 'garage'): void {
    this.viewMode = mode;
    if (mode === 'playing') {
      document.body.dataset.state = 'playing';
      this.audio.unlock();
    } else if (mode === 'paused') {
      document.body.dataset.state = 'paused';
    } else if (mode === 'title') {
      document.body.dataset.state = 'title';
    }
    this.emitHud();
  }

  setInput(patch: Partial<VehicleInput>): void {
    this.input = { ...this.input, ...patch };
  }

  setCameraMode(mode: EngineCameraMode): void {
    this.cameraMode = mode;
    this.orbitYaw = 0;
    this.emitHud();
  }

  cycleCameraMode(): void {
    const order: EngineCameraMode[] = ['chase', 'far', 'hood', 'orbit'];
    const idx = order.indexOf(this.cameraMode);
    this.setCameraMode(order[(idx + 1) % order.length]);
    this.showToast(`Camera: ${this.cameraMode.toUpperCase()}`, 1.6);
  }

  toggleOnFoot(): void {
    if (!this.onFootMode) {
      if (this.vehicleState.speedKmh > 15) {
        this.showToast('Slow down to exit vehicle.');
        return;
      }
      this.onFootMode = true;
      const rightX = Math.cos(this.vehicleState.heading);
      const rightZ = -Math.sin(this.vehicleState.heading);
      this.walkX = this.vehicleState.x - rightX * 2.2;
      this.walkZ = this.vehicleState.z - rightZ * 2.2;
      this.walkHeading = this.vehicleState.heading;
      this.playerNpc.group.position.set(this.walkX, fictionalGroundHeightAt(this.walkX, this.walkZ), this.walkZ);
      this.playerNpc.group.visible = true;
      this.showToast('On foot — press F near car to drive');
    } else {
      this.onFootMode = false;
      this.playerNpc.group.visible = false;
      this.showToast(`Driving ${this.vehicleSpec.displayName}`);
    }
    this.emitHud();
  }

  resetVehicle(): void {
    const nr = nearestRoadNode(this.vehicleState.x, this.vehicleState.z);
    const y = fictionalGroundHeightAt(nr.x, nr.z);
    this.vehicleState = createInitialVehicleState(nr.x - 2.2, y + 0.08, nr.z, 0);
    this.onFootMode = false;
    this.playerNpc.group.visible = false;
    this.vehicleRig.updateFromState(this.vehicleState, false, this.timePreset === 'night');
    this.showToast(`Recovered to ${nr.name}`);
    this.emitHud();
  }

  travelToLandmark(landmarkId: string): void {
    const lm = FICTIONAL_LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return;
    const y = fictionalGroundHeightAt(lm.spawnX, lm.spawnZ);
    this.vehicleState = createInitialVehicleState(lm.spawnX, y + 0.08, lm.spawnZ, lm.fastTravelHeading);
    this.onFootMode = false;
    this.playerNpc.group.visible = false;
    this.vehicleRig.updateFromState(this.vehicleState, false, this.timePreset === 'night');
    this.discoveredDistrictIds.add(lm.districtId);
    const prof = QUALITY_PROFILES[this.qualityTier];
    this.world.updateDistanceLOD(lm.spawnX, lm.spawnZ, prof.viewDistance);
    this.showToast(`Arrived at ${lm.name}`);
    this.onPersistState?.();
    this.emitHud();
  }

  travelToDistrict(districtId: string): void {
    const d: FictionalDistrict | undefined = FICTIONAL_DISTRICTS.find((x) => x.id === districtId);
    if (!d) return;
    this.travelToLandmark(d.heroLandmarkId);
  }

  previewRouteToNode(targetNodeId: string): void {
    const from = nearestRoadNode(this.vehicleState.x, this.vehicleState.z);
    const route = findFictionalRoute(from.id, targetNodeId);
    this.routePoints = route ? route.points : [];
    this.emitHud();
  }

  clearRoute(): void {
    this.routePoints = [];
    this.emitHud();
  }

  setVehicle(vehicleId: string): void {
    const glbMeta = this.glbVehicles.find((m) => m.id === vehicleId);
    if (glbMeta) {
      const baseSpec = getVehicleSpec('kaveri-rs');
      const spec: VehicleSpec = {
        ...baseSpec,
        id: glbMeta.id,
        displayName: glbMeta.displayName,
        lengthM: glbMeta.lengthM,
        wheelRadiusM: glbMeta.wheelRadiusM,
        massKg: glbMeta.massKg,
        maxSpeedKmh: glbMeta.maxSpeedKmh,
        engineForceN: glbMeta.engineForceN,
        brakeForceN: glbMeta.brakeForceN,
      };
      if (!this.tunes[spec.id]) this.tunes[spec.id] = createDefaultTune(spec);
      this.vehicleSpec = spec;
      this.activeGlbMeta = glbMeta;
      this.audio.setSoundProfile(glbMeta.soundProfile);
      this.audio.setSirenActive(false);
      this.showToast(`Loading ${glbMeta.displayName}...`, 2.0);
      buildGlbVehicleRig(
        glbMeta,
        spec,
        this.tunes[spec.id],
        this.shadowTex,
        this.activeCharacterId
      )
        .then((rig) => {
          if (this.disposed || this.vehicleSpec.id !== spec.id) {
            rig.dispose();
            return;
          }
          this.scene.remove(this.vehicleRig.root);
          this.cleanupActiveGlbRig();
          this.activeGlbRig = rig;
          this.vehicleRig = rig;
          this.vehicleRig.updateFromState(
            this.vehicleState,
            false,
            this.getEffectiveHeadlightsOn(),
            {
              reversing: this.vehicleState.gear < 0,
              turnSignal: this.turnSignal,
              elapsedSec: this.simElapsedSec,
            }
          );
          this.scene.add(rig.root);
          this.audio.previewSound(glbMeta.soundProfile);
          const wheelLabel = rig.supplementalWheels
            ? `${rig.wheelCount} rolling wheels`
            : `${rig.wheelCount} native wheels`;
          this.showToast(
            `${glbMeta.displayName} ready · ${wheelLabel} · ${glbMeta.soundProfile.replace('_', ' ').toUpperCase()}`
          );
          this.emitHud();
        })
        .catch((err) => {
          if (this.disposed) return;
          this.showToast(
            `Could not load ${glbMeta.fileName}: ${err instanceof Error ? err.message : 'invalid GLB'}`
          );
        });
      this.emitHud();
      return;
    }

    const spec = getVehicleSpec(vehicleId);
    if (!this.tunes[spec.id]) this.tunes[spec.id] = createDefaultTune(spec);
    this.vehicleSpec = spec;
    this.activeGlbMeta = null;
    this.audio.setSirenActive(false);
    this.scene.remove(this.vehicleRig.root);
    this.cleanupActiveGlbRig();
    this.vehicleRig = buildPlayerVehicleRig(spec, this.tunes[spec.id], this.shadowTex, this.plateTex);
    this.vehicleRig.updateFromState(this.vehicleState, false, this.getEffectiveHeadlightsOn(), {
      reversing: this.vehicleState.gear < 0,
      turnSignal: this.turnSignal,
      elapsedSec: this.simElapsedSec,
    });
    this.scene.add(this.vehicleRig.root);
    this.onPersistState?.();
    this.emitHud();
  }

  updateTune(patch: Partial<VehicleTune>): void {
    const cur = this.getCurrentTune();
    const next = { ...cur, ...patch };
    this.tunes[this.vehicleSpec.id] = next;
    this.vehicleRig.applyTune(next);
    this.onPersistState?.();
    this.emitHud();
  }

  resetTune(): void {
    const def = createDefaultTune(this.vehicleSpec);
    this.tunes[this.vehicleSpec.id] = def;
    this.vehicleRig.applyTune(def);
    this.onPersistState?.();
    this.emitHud();
  }

  switchCharacter(id: CharacterId): void {
    const check = canSwitchCharacter({
      inRaceCountdown: false,
      inCutscene: false,
      speedKmh: this.vehicleState.speedKmh,
    });
    if (!check.allowed) {
      this.showToast(check.reason ?? 'Cannot switch right now.');
      return;
    }
    this.activeCharacterId = id;
    this.applyCharacterVisuals();
    const prof = getCharacterById(id);
    this.showToast(`Switched to ${prof.name} — ${prof.role}`);
    this.onPersistState?.();
    this.emitHud();
  }

  acceptMission(missionId: string): void {
    if (acceptMission(this.missionStore, missionId)) {
      const def = getMissionById(missionId);
      if (def) {
        const obj = def.objectives[0];
        if (obj) this.previewRouteToNode(nearestRoadNode(obj.targetX, obj.targetZ).id);
        this.showToast(`Mission started: ${def.title}`);
      }
      this.onPersistState?.();
      this.emitHud();
    }
  }

  abandonMission(): void {
    if (abandonActiveMission(this.missionStore)) {
      this.clearRoute();
      this.showToast('Mission paused — progress freely anytime.');
      this.onPersistState?.();
      this.emitHud();
    }
  }

  startRace(raceId = 'race-perunila-ring'): void {
    const track = NATTUVERSE_RACES.find((r) => r.id === raceId);
    if (!track) return;
    this.raceState = createRaceState(track.id, this.raceBestTimes[track.id] ?? null);
    const startCp = track.checkpoints[0];
    const y = fictionalGroundHeightAt(startCp.x, startCp.z);
    this.vehicleState = createInitialVehicleState(startCp.x, y + 0.08, startCp.z + 18, 0);
    this.onFootMode = false;
    this.playerNpc.group.visible = false;
    this.vehicleRig.updateFromState(this.vehicleState, false, this.timePreset === 'night');
    this.showToast(`${track.name} started! Follow the golden gates.`);
    this.emitHud();
  }

  stopRace(): void {
    this.raceState = null;
    this.showToast('Race ended.');
    this.emitHud();
  }

  setBorderMode(mode: FictionalBorderMode): void {
    this.borderMode = mode;
    this.showToast(
      mode === 'region'
        ? 'Border: NATTUVERSE Regional Border'
        : mode === 'district'
          ? 'Border: Current District Only'
          : 'Border: Open (No Limits)'
    );
    this.onPersistState?.();
    this.emitHud();
  }

  setTimePreset(t: EngineTimePreset): void {
    this.timePreset = t;
    this.applyAtmosphere();
    this.onPersistState?.();
    this.emitHud();
  }

  setWeather(w: EngineWeatherId): void {
    this.weather = w;
    this.applyAtmosphere();
    this.onPersistState?.();
    this.emitHud();
  }

  setQualityTier(tier: QualityTierId): void {
    this.qualityTier = this.isSoftwareGl ? 'lite' : tier;
    const prof = QUALITY_PROFILES[this.qualityTier];
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, prof.pixelRatioCap)
    );
    this.sunLight.castShadow = !this.isSoftwareGl && prof.shadowsEnabled;
    this.renderer.shadowMap.enabled = this.sunLight.castShadow;
    this.applyAtmosphere();
    this.onPersistState?.();
    this.emitHud();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    this.audio.setMuted(m);
    this.onPersistState?.();
    this.emitHud();
  }

  captureScreenshot(): void {
    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `nattuverse-${Date.now()}.png`;
    a.click();
    this.showToast('Screenshot saved!');
  }

  getPersistableState() {
    return {
      selectedVehicleId: this.vehicleSpec.id,
      tunes: this.tunes,
      credits: this.credits,
      totalKmDriven: this.totalKmDriven,
      activeCharacterId: this.activeCharacterId,
      missionStore: this.missionStore,
      discoveredDistrictIds: Array.from(this.discoveredDistrictIds),
      raceBestTimes: this.raceBestTimes,
      borderMode: this.borderMode,
      timePreset: this.timePreset,
      weather: this.weather,
      qualityTier: this.qualityTier,
      cameraMode: this.cameraMode,
      muted: this.muted,
    };
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    if (this.softTimerId !== null) window.clearTimeout(this.softTimerId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.audio.dispose();
    this.clearTrafficAndRacers();
    this.cleanupActiveGlbRig();
    this.world.dispose();
    this.tex.dispose();
    this.shadowTex.dispose();
    this.plateTex.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
