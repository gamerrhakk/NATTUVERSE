// Three.js Real-World Kerala Tile Builder & Spatial Chunk Streamer
// Renders live OpenFreeMap vector tiles + AWS/Copernicus Terrarium DEM elevation
// (plus offline pre-built public/tiles/*.json fallback) where every road, building,
// river, forest, railway, and regional tree sits at its exact real-world Kerala
// coordinates draped over real terrain elevation, chunk-bucketed into 128m groups
// via SpatialChunkManager so budget Android phones and 4 GB laptops stay smooth.

import * as THREE from 'three';
import { SpatialChunkManager } from './chunkStreamer';
import { createRng } from './coordinates';
import {
  BuildingAabb,
  RealBuildingFamily,
  RealRoadFeature,
  RealTileMeta,
  RealTownTileData,
  RoadSpawnPoint,
  classifyRealBuildingFamily,
  computeRingAabb,
  isPointInsideAnyBuildingBox,
  isPointOnRealRoad,
  polygonAreaM2,
  roadWidthForClass,
  sampleDemGrid,
  selectRealRoadSpawn,
} from './realTileGeometry';
import {
  BuildingCoverageSummary,
  resolveRoofGeometryKind,
  summarizeBuildingCoverage,
} from './buildingAttributes';
import { ProceduralTexturePack } from './textures';
import {
  EcosystemVehicleSpec,
  TRAFFIC_CAP_BY_QUALITY,
  inferLocalityFromBiome,
  pickTrafficVehicleForRoad,
} from '../data/vehicleEcosystem';
import { buildEcosystemVehicleMesh } from '../vehicles/vehicleFactory';
import {
  RoadEdge,
  buildRoadNetworkGraph,
  getSignalLightAtNode,
  pickNextEdgeAtNode,
  sampleEdgePose,
} from './roadNetwork';
import {
  TrafficAgentState,
  computeTrafficDecision,
  enforceTrafficSeparation,
  safeLeftLaneOffset,
  speedLimitForRoadClass,
} from '../systems/trafficAI';
import { matchHouseBlueprint } from '../data/keralaHouses100';
import { pickFictionalShopName, sanitizeRoadBoardName } from '../data/fictionalShopNames';
import {
  SignalPoleRef,
  buildBusStopShelter,
  buildCompoundWallWithGate,
  buildRoadNameBoard,
  buildTrafficSignalMast,
  buildWalkableKeralaMall,
  buildZebraCrossing,
} from './keralaArchitecture';
import { CircleObstacle } from '../physics/collisions';

export interface RealMinimapData {
  halfW: number;
  halfH: number;
  roads: { k: string; p: [number, number][] }[];
  water: { t: string; p: [number, number][] }[];
  railways: [number, number][][];
  buildings: { cx: number; cz: number; hw: number; hd: number }[];
  baseElevationM: number;
  maxReliefM: number;
  demSourceName?: string;
  source: 'openfreemap_dem' | 'offline_osm';
}

export interface BuiltRealTileWorld {
  root: THREE.Group;
  meta: RealTileMeta;
  spawn: RoadSpawnPoint;
  boundsHalfW: number;
  boundsHalfH: number;
  buildingBoxes: BuildingAabb[];
  treeObstacles: CircleObstacle[];
  roadPaths: { k: string; p: [number, number][] }[];
  chunkManager: SpatialChunkManager;
  minimap: RealMinimapData;
  coverage: BuildingCoverageSummary;
  sampleHeight: (x: number, z: number) => number;
  getTrafficObstacles: () => CircleObstacle[];
  setSimpleColorMode: (simple: boolean) => void;
  update: (elapsed: number, dt?: number, playerPos?: { x: number; z: number }) => void;
  dispose: () => void;
}

interface RealTrafficAgent {
  id: number;
  mesh: THREE.Group;
  spec: EcosystemVehicleSpec | null; // null = train car
  isTrain: boolean;
  edgeId: number;
  allowedClasses: Set<string>;
  pts: [number, number][];
  segLens: number[];
  totalLen: number;
  dist: number;
  speed: number;
  curSpeed: number;
  radius: number;
  laneOffset: number;
  targetLaneOffset: number;
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  vx: number;
  vz: number;
  wheelAngle: number;
  isOvertaking: boolean;
  isStoppedAtSignal: boolean;
}

const WALL_PALETTE = [
  0xf2eadc, // warm Kerala lime cream
  0xede2ce, // antique ivory
  0xe7d3bc, // soft laterite sand
  0xdbe5dc, // coastal sage tint
  0xd7e3ec, // pastel harbour blue
  0xf2dfd3, // soft terracotta blush
  0xeae5d3, // muted paddy linen
];

function createShopLabelTexture(
  title: string,
  bgHex: string,
  subtitle?: string,
  fgHex = '#fff8e8'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  const safeTitle = title.replace(/[^\x20-\x7E]/g, '').trim() || 'LOCAL STORE';
  const cleanTitle = safeTitle.length > 22 ? `${safeTitle.slice(0, 21).trim()}` : safeTitle;
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtitle) {
    const safeSub = subtitle.replace(/[^\x20-\x7E]/g, '').trim().slice(0, 30);
    ctx.fillText(cleanTitle, 160, 30);
    ctx.fillStyle = '#f2d98a';
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(safeSub, 160, 56);
  } else {
    ctx.fillText(cleanTitle, 160, 40);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subdivides a polyline so long segments conform cleanly to undulating terrain hills. */
function subdividePolyline(pts: [number, number][], maxSegM = 18): [number, number][] {
  if (pts.length < 2) return pts;
  const out: [number, number][] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.min(18, Math.ceil(len / maxSegM)));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      out.push([ax + (bx - ax) * t, az + (bz - az) * t]);
    }
  }
  return out;
}

function buildDrapedRoadRibbonMesh(
  road: { p: [number, number][] },
  width: number,
  yOffset: number,
  mat: THREE.Material,
  sampleH: (x: number, z: number) => number,
  hasTerrain: boolean
): THREE.Mesh | null {
  const pts = hasTerrain ? subdividePolyline(road.p, 9) : road.p;
  if (pts.length < 2) return null;
  const hw = width * 0.5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    if (i > 0) accum += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    const tx = next[0] - prev[0];
    const tz = next[1] - prev[1];
    const len = Math.max(1e-4, Math.hypot(tx, tz));
    const nx = -tz / len;
    const nz = tx / len;

    const lx = p[0] - nx * hw;
    const lz = p[1] - nz * hw;
    const rx = p[0] + nx * hw;
    const rz = p[1] + nz * hw;
    const cy = hasTerrain ? sampleH(p[0], p[1]) : 0;
    const lyRaw = sampleH(lx, lz);
    const ryRaw = sampleH(rx, rz);
    const deckY = Math.max(cy, lyRaw, ryRaw) + yOffset + (hasTerrain ? 0.35 : 0);

    positions.push(lx, deckY, lz);
    positions.push(rx, deckY, rz);
    const v = accum / 10;
    uvs.push(0, v, 1, v);

    if (i < pts.length - 1) {
      const idx = i * 2;
      indices.push(idx, idx + 1, idx + 2, idx + 1, idx + 3, idx + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function createKeralaFacadeTexture(hex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(0,0,0,0.06)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.03)');
  grad.addColorStop(1, 'rgba(40,30,20,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 232, 256, 8);
  ctx.fillStyle = 'rgba(30,26,20,0.22)';
  ctx.fillRect(0, 240, 256, 16);

  for (const wx of [44, 156]) {
    ctx.fillStyle = 'rgba(32,26,22,0.34)';
    ctx.fillRect(wx - 8, 72, 72, 10);
    ctx.fillStyle = '#3b2b20';
    ctx.fillRect(wx, 86, 56, 78);
    ctx.fillStyle = '#1b313c';
    ctx.fillRect(wx + 5, 91, 21, 31);
    ctx.fillRect(wx + 30, 91, 21, 31);
    ctx.fillRect(wx + 5, 127, 21, 31);
    ctx.fillRect(wx + 30, 127, 21, 31);
    ctx.fillStyle = 'rgba(170,210,225,0.22)';
    ctx.fillRect(wx + 7, 93, 9, 26);
    ctx.fillRect(wx + 32, 93, 9, 26);
    ctx.fillStyle = '#c8bfb0';
    ctx.fillRect(wx - 4, 164, 64, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildExtrudedPolygonGeometry(ring: [number, number][], height: number): THREE.ExtrudeGeometry | null {
  if (ring.length < 3) return null;
  const shape = new THREE.Shape();
  shape.moveTo(ring[0][0], -ring[0][1]);
  for (let i = 1; i < ring.length; i++) {
    shape.lineTo(ring[i][0], -ring[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / 5.2, uv.getY(i) / 3.2);
    }
    uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

function buildFlatPolygonGeometry(ring: [number, number][], yHeight: number): THREE.ShapeGeometry | null {
  if (ring.length < 3) return null;
  const shape = new THREE.Shape();
  shape.moveTo(ring[0][0], -ring[0][1]);
  for (let i = 1; i < ring.length; i++) {
    shape.lineTo(ring[i][0], -ring[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  if (yHeight !== 0) geo.translate(0, yHeight, 0);
  geo.computeVertexNormals();
  return geo;
}

function buildSimplePalm(
  rng: () => number,
  trunkMat: THREE.Material,
  frondMat: THREE.Material,
  nutMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const h = 7.6 + rng() * 4.2;
  const leanX = (rng() - 0.5) * 1.9;
  const leanZ = (rng() - 0.5) * 1.9;

  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h * 0.55, 7), trunkMat);
  seg1.position.set(leanX * 0.18, h * 0.27, leanZ * 0.18);
  seg1.rotation.z = -leanX * 0.055;
  seg1.rotation.x = leanZ * 0.055;
  g.add(seg1);

  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h * 0.5, 7), trunkMat);
  seg2.position.set(leanX * 0.58, h * 0.75, leanZ * 0.58);
  seg2.rotation.z = -leanX * 0.11;
  seg2.rotation.x = leanZ * 0.11;
  g.add(seg2);

  const crown = new THREE.Group();
  crown.position.set(leanX * 0.85, h, leanZ * 0.85);
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.46, 1.2, 0.28, 2.75);
  frondShape.lineTo(0, 3.85);
  frondShape.lineTo(-0.28, 2.75);
  frondShape.quadraticCurveTo(-0.46, 1.2, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 6);
  const pos = frondGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.max(0, py / 3.85);
    pos.setZ(i, Math.sin(t * Math.PI * 0.78) * 0.65 - t * t * 1.45);
  }
  frondGeo.computeVertexNormals();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rng() * 0.22;
    const holder = new THREE.Group();
    holder.rotation.y = a;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.rotation.x = Math.PI * 0.5 - (i % 2 === 0 ? 0.16 : -0.05);
    holder.add(frond);
    crown.add(holder);
  }
  for (let n = 0; n < 3; n++) {
    const na = (n / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), nutMat);
    nut.position.set(Math.cos(na) * 0.26, -0.22, Math.sin(na) * 0.26);
    crown.add(nut);
  }
  g.add(crown);
  return g;
}

function buildHighlandPineTree(
  rng: () => number,
  trunkMat: THREE.Material,
  pineMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const h = 8.6 + rng() * 5.2;
  const lean = (rng() - 0.5) * 0.05;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, h * 0.72, 7), trunkMat);
  trunk.position.y = h * 0.36;
  trunk.rotation.z = lean;
  g.add(trunk);

  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const radius = (2.35 - t * 1.15) * (0.85 + rng() * 0.25);
    const coneH = (3.4 - t * 0.8) * (0.9 + rng() * 0.18);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, coneH, 7), pineMat);
    cone.position.y = h * 0.44 + i * (h * 0.15);
    cone.rotation.y = rng() * Math.PI;
    cone.rotation.z = lean * 0.7;
    g.add(cone);
  }
  return g;
}

function buildBroadleafShadeTree(
  rng: () => number,
  trunkMat: THREE.Material,
  canopyMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const h = 6.4 + rng() * 3.6;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.36, h * 0.58, 7), trunkMat);
  trunk.position.y = h * 0.29;
  g.add(trunk);

  for (let i = 0; i < 4; i++) {
    const r = (1.65 + rng() * 0.95) * (i === 0 ? 1.15 : 0.88);
    const cluster = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), canopyMat);
    const a = (i / 3) * Math.PI * 2 + rng() * 0.5;
    const dist = i === 0 ? 0 : 1.05 + rng() * 0.55;
    cluster.position.set(
      Math.cos(a) * dist,
      h * 0.64 + (i === 0 ? 0.8 : rng() * 0.45),
      Math.sin(a) * dist
    );
    cluster.scale.set(1.15, 0.74, 1.12);
    g.add(cluster);
  }
  return g;
}

function biomeGroundColor(biome: string): number {
  switch (biome) {
    case 'coastal':
      return 0x5c7f48;
    case 'backwater':
      return 0x4b7740;
    case 'highland_ghat':
      return 0x2f5e34;
    case 'forest_waterfall':
      return 0x285432;
    case 'palakkad_plain':
      return 0x76824b;
    case 'malabar_heritage':
      return 0x647846;
    default:
      return 0x537345;
  }
}

function landcoverColor(cls: string): number {
  switch (cls) {
    case 'forest':
      return 0x234c29;
    case 'farmland':
      return 0x60853a;
    case 'park':
      return 0x3b7638;
    case 'sand':
      return 0xc6ae7d;
    case 'wetland':
      return 0x3d6654;
    default:
      return 0x48763b;
  }
}

export async function fetchRealTileIndex(): Promise<RealTileMeta[]> {
  try {
    const res = await fetch('/tiles/index.json');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function fetchRealTownTile(tileId: string): Promise<RealTownTileData | null> {
  try {
    const res = await fetch(`/tiles/${tileId}.json`);
    if (!res.ok) return null;
    const data = (await res.json()) as RealTownTileData;
    if (!data.source) data.source = 'offline_osm';
    return data;
  } catch {
    return null;
  }
}

export function buildRealTownTileWorld(
  tile: RealTownTileData,
  tex: ProceduralTexturePack,
  foliageScale: number
): BuiltRealTileWorld {
  const root = new THREE.Group();
  const chunkManager = new SpatialChunkManager(128);
  root.add(chunkManager.root);

  const disposableTextures: THREE.Texture[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  const halfW = Math.max(240, tile.boundsM.halfW);
  const halfH = Math.max(240, tile.boundsM.halfH);
  const hasDem = Boolean(tile.demGrid && tile.demGrid.size >= 2 && tile.demGrid.maxReliefM >= 0.4);
  const sampleH = (x: number, z: number): number => sampleDemGrid(tile.demGrid, x, z);

  // Real 3D Terrain Mesh (displaced by ESA Copernicus DEM GLO-30 or Terrarium DEM!) with horizon skirt
  const terrainSpanW = halfW * 2.9;
  const terrainSpanH = halfH * 2.9;
  const segs = hasDem ? 96 : 1;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(terrainSpanW, terrainSpanH, segs, segs));
  terrainGeo.rotateX(-Math.PI / 2);

  const baseColor = new THREE.Color(biomeGroundColor(tile.biome));
  const ridgeColor = new THREE.Color(0x284b36);
  const peakRockColor = new THREE.Color(0x5d6658);
  const valleyColor = new THREE.Color(0x527d42);
  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpCol = new THREE.Color();
  const reliefDenom = hasDem ? Math.max(24, (tile.demGrid?.maxReliefM ?? 26) * 0.55) : 26;

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = hasDem ? sampleH(vx, vz) - 0.05 : -0.05;
    posAttr.setY(i, vy);
    const elevBlend = hasDem ? Math.max(-1, Math.min(1, vy / reliefDenom)) : 0;
    tmpCol.copy(baseColor);
    if (elevBlend > 0) {
      tmpCol.lerp(ridgeColor, Math.min(1, elevBlend * 0.65));
      if (elevBlend > 0.62) tmpCol.lerp(peakRockColor, (elevBlend - 0.62) * 0.85);
    } else if (elevBlend < 0) {
      tmpCol.lerp(valleyColor, -elevBlend * 0.35);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const ground = new THREE.Mesh(terrainGeo, groundMat);
  ground.receiveShadow = true;
  root.add(ground);

  // Persistent non-culled infrastructure group (water, landcover, roads, railways)
  const infraGroup = new THREE.Group();
  root.add(infraGroup);

  // Real Landcover polygons (forests, parks, farmland, sand)
  if (tile.landcover && tile.landcover.length > 0) {
    const lcMats = new Map<string, THREE.MeshStandardMaterial>();
    for (const lc of tile.landcover.slice(0, 140)) {
      if (lc.p.length < 3) continue;
      let mat = lcMats.get(lc.c);
      if (!mat) {
        mat = trackMat(
          new THREE.MeshStandardMaterial({
            color: landcoverColor(lc.c),
            roughness: 0.96,
            metalness: 0.0,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          })
        );
        lcMats.set(lc.c, mat);
      }
      const center = lc.p[Math.floor(lc.p.length / 2)];
      const baseY = sampleH(center[0], center[1]) + 0.015;
      const geo = buildFlatPolygonGeometry(lc.p, baseY);
      if (geo) {
        const mesh = new THREE.Mesh(trackGeo(geo), mat);
        mesh.receiveShadow = true;
        infraGroup.add(mesh);
      }
    }
  }

  // Real Water polygons & canals/rivers
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b6d82,
      roughness: 0.16,
      metalness: 0.38,
      transparent: true,
      opacity: 0.92,
    })
  );
  for (const w of tile.water) {
    if (w.t === 'water' && w.p.length >= 4) {
      let avgY = 0;
      for (const [wx, wz] of w.p) avgY += sampleH(wx, wz);
      avgY = avgY / w.p.length;
      const geo = buildExtrudedPolygonGeometry(w.p, 0.12);
      if (geo) {
        const mesh = new THREE.Mesh(trackGeo(geo), waterMat);
        mesh.position.y = avgY - 0.12;
        infraGroup.add(mesh);
      }
    } else if (w.p.length >= 2) {
      const rMesh = buildDrapedRoadRibbonMesh(
        { p: w.p },
        w.t === 'river' ? 16 : 9,
        0.015,
        waterMat,
        sampleH,
        hasDem
      );
      if (rMesh) {
        trackGeo(rMesh.geometry);
        infraGroup.add(rMesh);
      }
    }
  }

  // Real OSM Railways (only present in districts that actually have rail!)
  if (tile.railways && tile.railways.length > 0) {
    const ballastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b4742, roughness: 0.96 }));
    const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9aa4ac, roughness: 0.32, metalness: 0.85 }));
    for (const rPts of tile.railways) {
      const bed = buildDrapedRoadRibbonMesh({ p: rPts }, 3.2, 0.06, ballastMat, sampleH, hasDem);
      if (bed) {
        trackGeo(bed.geometry);
        infraGroup.add(bed);
      }
      const center = buildDrapedRoadRibbonMesh({ p: rPts }, 1.1, 0.11, railMat, sampleH, hasDem);
      if (center) {
        trackGeo(center.geometry);
        infraGroup.add(center);
      }
    }
  }

  // Shared road materials (draped asphalt + shoulder + dashed yellow Kerala centerlines)
  const mainRoadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex.asphaltMap,
      color: 0x3b4046,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    })
  );
  const laneRoadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x464b52,
      roughness: 0.9,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  const shoulderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c6e59,
      roughness: 0.95,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const dashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe6be46,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    })
  );
  const unitCapGeo = trackGeo(new THREE.CircleGeometry(1, 10));
  unitCapGeo.rotateX(-Math.PI / 2);
  const dashGeo = trackGeo(new THREE.PlaneGeometry(0.18, 2.7));
  dashGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < tile.roads.length; i++) {
    const road = tile.roads[i];
    const width = roadWidthForClass(road.k);
    const isMain = road.k === 'trunk' || road.k === 'primary' || road.k === 'secondary' || road.k === 'tertiary';
    const baseLift = (i % 5) * 0.0012;

    const shoulder = buildDrapedRoadRibbonMesh(
      road,
      width + 1.3,
      0.08 + baseLift,
      shoulderMat,
      sampleH,
      hasDem
    );
    if (shoulder) {
      trackGeo(shoulder.geometry);
      infraGroup.add(shoulder);
    }
    const surface = buildDrapedRoadRibbonMesh(
      road,
      width,
      0.125 + baseLift,
      isMain ? mainRoadMat : laneRoadMat,
      sampleH,
      hasDem
    );
    if (surface) {
      trackGeo(surface.geometry);
      infraGroup.add(surface);
    }

    const hw = width * 0.5;
    const demLift = hasDem ? 0.36 : 0;
    for (const [vx, vz] of road.p) {
      const cap = new THREE.Mesh(unitCapGeo, isMain ? mainRoadMat : laneRoadMat);
      cap.scale.set(hw, 1, hw);
      cap.position.set(vx, sampleH(vx, vz) + 0.128 + demLift + baseLift, vz);
      infraGroup.add(cap);
    }

    if (isMain) {
      for (let s = 0; s < road.p.length - 1; s++) {
        const [ax, az] = road.p[s];
        const [bx, bz] = road.p[s + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 6) continue;
        const rot = Math.atan2(bx - ax, bz - az);
        const nx = -(bz - az) / len;
        const nz = (bx - ax) / len;
        const step = 7.2;
        for (let d = 2.0; d + 2.5 < len; d += step) {
          const t = d / len;
          const dx = ax + (bx - ax) * t;
          const dz = az + (bz - az) * t;
          const cy = sampleH(dx, dz);
          const ly = hasDem ? sampleH(dx - nx * hw, dz - nz * hw) : cy;
          const ry = hasDem ? sampleH(dx + nx * hw, dz + nz * hw) : cy;
          const dashY = Math.max(cy, ly, ry) + 0.155 + demLift + baseLift;
          const dash = new THREE.Mesh(dashGeo, dashMat);
          dash.rotation.y = rot;
          dash.position.set(dx, dashY, dz);
          infraGroup.add(dash);
        }
      }
    }
  }

  // Authentic Kerala building materials & POI signboards
  const wallHexes = WALL_PALETTE.map((h) => `#${h.toString(16).padStart(6, '0')}`);
  const wallMats = wallHexes.map((hex) => {
    const facadeTex = createKeralaFacadeTexture(hex);
    disposableTextures.push(facadeTex);
    return trackMat(new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.84, metalness: 0.04 }));
  });
  const roofMats: Record<RealBuildingFamily, THREE.MeshStandardMaterial> = {
    tiled_house: trackMat(new THREE.MeshStandardMaterial({ map: tex.tileRoofMap, color: 0xbf5b3c, roughness: 0.82 })),
    modern_house: trackMat(new THREE.MeshStandardMaterial({ color: 0xd0c9bd, roughness: 0.78 })),
    commercial: trackMat(new THREE.MeshStandardMaterial({ color: 0x5c6f78, roughness: 0.65, metalness: 0.16 })),
    office: trackMat(new THREE.MeshStandardMaterial({ color: 0x2c4b62, roughness: 0.36, metalness: 0.48 })),
    hotel: trackMat(new THREE.MeshStandardMaterial({ color: 0x2f5f68, roughness: 0.5, metalness: 0.28 })),
    hospital: trackMat(new THREE.MeshStandardMaterial({ color: 0xdbe7ea, roughness: 0.62 })),
    school: trackMat(new THREE.MeshStandardMaterial({ map: tex.tileRoofMap, color: 0xc2653f, roughness: 0.8 })),
    worship: trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a448, roughness: 0.48, metalness: 0.36 })),
    fuel: trackMat(new THREE.MeshStandardMaterial({ color: 0x168a5e, roughness: 0.45, metalness: 0.2 })),
    apartment: trackMat(new THREE.MeshStandardMaterial({ color: 0x899299, roughness: 0.72 })),
  };
  const weatheredTileRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ map: tex.tileRoofMap, color: 0x9e4b34, roughness: 0.86 })
  );
  const metalSheetRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x627380, roughness: 0.42, metalness: 0.62 })
  );
  const glassFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b748f, roughness: 0.22, metalness: 0.58 })
  );
  const parapetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xded9cf, roughness: 0.8 }));
  const pumpBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.45 }));
  const steelPillarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd2d7dc, roughness: 0.35, metalness: 0.72 }));
  const accentMatMap: Partial<Record<RealBuildingFamily, THREE.MeshStandardMaterial>> = {
    hospital: trackMat(new THREE.MeshStandardMaterial({ color: 0xc62f28, roughness: 0.5 })),
    fuel: trackMat(new THREE.MeshStandardMaterial({ color: 0xf4a825, roughness: 0.45 })),
    office: trackMat(new THREE.MeshStandardMaterial({ color: 0x4b8bb4, roughness: 0.32, metalness: 0.52 })),
    hotel: trackMat(new THREE.MeshStandardMaterial({ color: 0xdba93d, roughness: 0.42 })),
    commercial: trackMat(new THREE.MeshStandardMaterial({ color: 0x2a5c4f, roughness: 0.55 })),
  };

  const houseWallMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const houseSolidMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const getHouseWallMat = (colorHex: number): THREE.MeshStandardMaterial => {
    let mat = houseWallMatCache.get(colorHex);
    if (!mat) {
      const hex = `#${colorHex.toString(16).padStart(6, '0')}`;
      const fTex = createKeralaFacadeTexture(hex);
      disposableTextures.push(fTex);
      mat = trackMat(new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.82, metalness: 0.04 }));
      houseWallMatCache.set(colorHex, mat);
    }
    return mat;
  };
  const getSolidMat = (colorHex: number, roughness = 0.78, metalness = 0.06, tiled = false): THREE.MeshStandardMaterial => {
    const key = `${colorHex}-${roughness}-${metalness}-${tiled ? 1 : 0}`;
    let mat = houseSolidMatCache.get(key);
    if (!mat) {
      mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness,
          metalness,
          ...(tiled ? { map: tex.tileRoofMap } : {}),
        })
      );
      houseSolidMatCache.set(key, mat);
    }
    return mat;
  };
  const solarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x182b46, roughness: 0.25, metalness: 0.65 }));

  const buildingBoxes: BuildingAabb[] = [];
  const minimapBuildings: RealMinimapData['buildings'] = [];
  let signCount = 0;

  for (const b of tile.buildings) {
    if (!b.p || b.p.length < 3) continue;
    const area = polygonAreaM2(b.p);
    if (area < 10) continue;
    const family = classifyRealBuildingFamily(b, area);
    const aabb = computeRingAabb(b.p, family);
    buildingBoxes.push(aabb);
    if (minimapBuildings.length < 280) {
      minimapBuildings.push({
        cx: aabb.cx,
        cz: aabb.cz,
        hw: Math.max(2, aabb.halfW),
        hd: Math.max(2, aabb.halfD),
      });
    }

    const isHouse = family === 'tiled_house' || family === 'modern_house';
    const bp = isHouse
      ? matchHouseBlueprint(aabb.halfW * 2, aabb.halfD * 2, b.f || 1, b.id, tile.biome)
      : null;

    // Foundation skirt extends below the lowest corner so buildings NEVER float on hills
    let minGround = Infinity;
    let maxGround = -Infinity;
    for (const [vx, vz] of b.p) {
      const gh = sampleH(vx, vz);
      if (gh < minGround) minGround = gh;
      if (gh > maxGround) maxGround = gh;
    }
    const minH = b.minHeightM && b.minHeightM > 0.2 ? Math.min(24, b.minHeightM) : 0;
    const baseFootY = minH > 0 ? maxGround + minH : minGround - 1.6;
    const topBaseY = maxGround;
    const totalH = bp
      ? Math.max(3.2, Math.min(13.5, Math.max(b.h || 0, bp.floors * bp.floorHeightM)))
      : Math.max(3.2, Math.min(34, b.h || b.f * 3.2));
    const h = minH > 0 ? Math.max(2.0, totalH - minH) : totalH;
    const totalExtrude = minH > 0 ? h : (topBaseY - baseFootY) + h;

    const wallGeo = buildExtrudedPolygonGeometry(b.p, totalExtrude);
    if (!wallGeo) continue;
    trackGeo(wallGeo);

    const bGroup = new THREE.Group();
    const fMatKey = (b.facadeMaterial || '').toLowerCase();
    const wallMat = bp
      ? getHouseWallMat(bp.wallColor)
      : fMatKey === 'glass'
        ? glassFacadeMat
        : family === 'hospital'
          ? wallMats[0]
          : family === 'worship'
            ? wallMats[1]
            : wallMats[Math.abs(b.id) % wallMats.length];

    const body = new THREE.Mesh(wallGeo, wallMat);
    body.position.y = baseFootY;
    body.castShadow = totalH <= 16;
    body.receiveShadow = true;
    bGroup.add(body);

    const roofY = topBaseY + totalH;
    const roofKind = resolveRoofGeometryKind(b.r, b.roofMaterial, family);

    if (bp) {
      // === 100-BLUEPRINT KERALA HOUSE DETAILING (strictly inside OSM plot AABB!) ===
      const fw = Math.max(3.2, aabb.halfW * 2);
      const fd = Math.max(3.2, aabb.halfD * 2);
      const plinthMat = getSolidMat(bp.plinthColor, 0.9, 0.02);
      const accentMat = getSolidMat(bp.accentColor, 0.65, 0.08);
      const trimMat = getSolidMat(bp.trimColor, 0.72, 0.05);
      const isTiledRoof =
        bp.roofStyle === 'hip_tile' || bp.roofStyle === 'gable_tile' || bp.roofStyle === 'courtyard_nalukettu';
      const bpRoofMat = getSolidMat(bp.roofColor, isTiledRoof ? 0.84 : 0.68, isTiledRoof ? 0.04 : 0.14, isTiledRoof);

      // Raised laterite / granite plinth band
      const plinthGeo = buildExtrudedPolygonGeometry(b.p, 0.42);
      if (plinthGeo) {
        const plinth = new THREE.Mesh(trackGeo(plinthGeo), plinthMat);
        plinth.position.y = topBaseY + 0.04;
        bGroup.add(plinth);
      }

      // Floor-divider cornice ledges for 2 & 3 storey houses
      for (let fl = 1; fl < bp.floors; fl++) {
        const bandY = topBaseY + fl * bp.floorHeightM;
        if (bandY + 0.3 < roofY) {
          const ledgeGeo = buildExtrudedPolygonGeometry(b.p, 0.22);
          if (ledgeGeo) {
            const ledge = new THREE.Mesh(trackGeo(ledgeGeo), trimMat);
            ledge.position.y = bandY;
            bGroup.add(ledge);
          }
        }
      }

      // Era-specific roof silhouette strictly kept inside building plot
      const capGeo = buildExtrudedPolygonGeometry(b.p, bp.roofStyle === 'cantilever_modern' ? 0.46 : 0.38);
      if (capGeo) {
        const cap = new THREE.Mesh(trackGeo(capGeo), bpRoofMat);
        cap.position.y = roofY;
        bGroup.add(cap);
      }

      if (isTiledRoof) {
        const ridgeW = Math.max(1.2, Math.min(fw * 0.44, fd * 0.44));
        const coneH = bp.roofStyle === 'gable_tile' ? Math.min(2.3, 1.15 + ridgeW * 0.28) : Math.min(2.0, 0.9 + ridgeW * 0.25);
        const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(ridgeW, coneH, 4)), bpRoofMat);
        cone.rotation.y = Math.PI / 4;
        cone.position.set(aabb.cx, roofY + 0.38 + coneH * 0.46, aabb.cz);
        bGroup.add(cone);

        // Nalukettu central recessed skylight/courtyard frame
        if (bp.hasCourtyard && fw > 6 && fd > 6) {
          const well = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(Math.min(2.8, fw * 0.28), 0.34, Math.min(2.8, fd * 0.28))),
            accentMat
          );
          well.position.set(aabb.cx, roofY + 0.95, aabb.cz);
          bGroup.add(well);
        }
      } else {
        // Modern / Luxury parapet rail + cantilevered accent fascia
        const railGeo = buildExtrudedPolygonGeometry(b.p, 0.32);
        if (railGeo) {
          const rail = new THREE.Mesh(trackGeo(railGeo), accentMat);
          rail.position.y = roofY + 0.34;
          bGroup.add(rail);
        }
      }

      // Upper balcony / sit-out accent slab on 2-3 floor homes (clamped inside footprint)
      if (bp.hasBalcony && bp.floors >= 2 && fw >= 4.5 && fd >= 4.5) {
        const balW = Math.min(fw * 0.56, 4.6);
        const balH = 0.22;
        const bal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(balW, balH, 0.85)), accentMat);
        bal.position.set(aabb.cx, topBaseY + bp.floorHeightM + 0.12, aabb.cz + Math.max(0.8, aabb.halfD - 0.52));
        bGroup.add(bal);
      }

      // Veranda pillars flush along front edge (never extending into roads)
      if (bp.pillarCount >= 2 && fw >= 4.2 && fd >= 4.2) {
        const count = Math.min(bp.pillarCount, 4);
        const span = Math.min(fw * 0.62, 5.2);
        const zFace = aabb.cz + Math.max(0.8, aabb.halfD - 0.28);
        const pHeight = Math.min(2.85, bp.floorHeightM - 0.2);
        for (let pi = 0; pi < count; pi++) {
          const t = count === 1 ? 0 : pi / (count - 1) - 0.5;
          const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, pHeight, 6)), trimMat);
          pillar.position.set(aabb.cx + t * span, topBaseY + pHeight * 0.5 + 0.35, zFace);
          bGroup.add(pillar);
        }
      }

      // Rooftop solar panel (modern/luxury) or Sintex water tank (2-3 storey)
      if (bp.hasSolarPanel && !isTiledRoof && fw >= 5 && fd >= 5) {
        const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(2.4, fw * 0.28), 0.08, Math.min(1.5, fd * 0.22))), solarMat);
        panel.rotation.x = 0.28;
        panel.position.set(aabb.cx - fw * 0.15, roofY + 0.88, aabb.cz);
        bGroup.add(panel);
      } else if (bp.hasWaterTank && fw >= 4.8 && fd >= 4.8 && Math.abs(b.id) % 2 === 0) {
        const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 1.05, 8)), parapetMat);
        tank.position.set(aabb.cx + fw * 0.16, roofY + 0.92, aabb.cz);
        bGroup.add(tank);
      }
    } else if (family === 'fuel') {
      // Custom realistic Kerala fuel station forecourt (canopy + columns + green/amber fascia + dispensers!)
      const fy = sampleH(aabb.cx, aabb.cz);
      const cw = Math.max(8, Math.min(18, aabb.halfW * 2.0));
      const cd = Math.max(6, Math.min(14, aabb.halfD * 2.0));
      const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw + 2.4, 0.16, cd + 2.4)), parapetMat);
      pad.position.set(aabb.cx, fy + 0.08, aabb.cz);
      bGroup.add(pad);
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw, 0.65, cd)), roofMats.fuel);
      canopy.position.set(aabb.cx, fy + 4.85, aabb.cz);
      canopy.castShadow = true;
      bGroup.add(canopy);
      const fascia = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cw + 0.18, 0.24, cd + 0.18)), accentMatMap.fuel!);
      fascia.position.set(aabb.cx, fy + 4.72, aabb.cz);
      bGroup.add(fascia);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 4.7, 8)), steelPillarMat);
          pillar.position.set(aabb.cx + sx * cw * 0.36, fy + 2.4, aabb.cz + sz * cd * 0.3);
          bGroup.add(pillar);
        }
      }
      for (const pxOff of [-cw * 0.2, cw * 0.2]) {
        const pump = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.55, 0.45)), pumpBodyMat);
        pump.position.set(aabb.cx + pxOff, fy + 0.85, aabb.cz);
        bGroup.add(pump);
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.32, 0.5)), roofMats.fuel);
        cap.position.set(aabb.cx + pxOff, fy + 1.68, aabb.cz);
        bGroup.add(cap);
      }
    } else if (roofKind === 'pitched_tile') {
      const rMat = Math.abs(b.id) % 2 === 1 ? weatheredTileRoofMat : roofMats.tiled_house;
      const capGeo = buildExtrudedPolygonGeometry(b.p, 0.42);
      if (capGeo) {
        const cap = new THREE.Mesh(trackGeo(capGeo), rMat);
        cap.position.y = roofY;
        bGroup.add(cap);
      }
      const ridgeW = Math.max(1.4, Math.min(aabb.halfW * 0.9, aabb.halfD * 0.9));
      const coneH = Math.min(2.1, 0.9 + ridgeW * 0.28);
      const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(ridgeW, coneH, 4)), rMat);
      cone.rotation.y = Math.PI / 4;
      cone.position.set(aabb.cx, roofY + 0.42 + coneH * 0.48, aabb.cz);
      bGroup.add(cone);
    } else if (roofKind === 'metal_sheet') {
      const capGeo = buildExtrudedPolygonGeometry(b.p, 0.34);
      if (capGeo) {
        const cap = new THREE.Mesh(trackGeo(capGeo), metalSheetRoofMat);
        cap.position.y = roofY;
        bGroup.add(cap);
      }
    } else {
      const roofSlabGeo = buildExtrudedPolygonGeometry(b.p, 0.48);
      if (roofSlabGeo) {
        const slab = new THREE.Mesh(trackGeo(roofSlabGeo), roofMats[family]);
        slab.position.y = roofY;
        bGroup.add(slab);
      }
      const accent = accentMatMap[family];
      if (accent) {
        const bandGeo = buildExtrudedPolygonGeometry(b.p, family === 'office' ? 0.55 : 0.36);
        if (bandGeo) {
          const band = new THREE.Mesh(trackGeo(bandGeo), accent);
          band.position.y = roofY - 0.18;
          bGroup.add(band);
        }
      }
      if (roofKind === 'dome') {
        const domeR = Math.max(1.4, Math.min(4.2, Math.min(aabb.halfW, aabb.halfD) * 0.55));
        const dome = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(domeR, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
          roofMats.worship
        );
        dome.position.set(aabb.cx, roofY + 0.4, aabb.cz);
        bGroup.add(dome);
      } else if (b.f >= 2 && aabb.halfW > 3.5 && aabb.halfD > 3.5 && Math.abs(b.id) % 3 === 0) {
        const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 1.15, 8)), parapetMat);
        tank.position.set(aabb.cx, roofY + 1.05, aabb.cz);
        bGroup.add(tank);
      }
    }

    // Crisp fictional ASCII signboards for commercial shops, bakeries, thattukadas, hotels, offices, clinics, fuel, schools
    if (
      signCount < 42 &&
      (family === 'commercial' ||
        family === 'office' ||
        family === 'hotel' ||
        family === 'hospital' ||
        family === 'school' ||
        family === 'fuel' ||
        family === 'worship') &&
      (Boolean(b.n) || Math.abs(b.id) % 3 === 0)
    ) {
      signCount++;
      const bg =
        family === 'hospital'
          ? '#a82220'
          : family === 'fuel'
            ? '#0f6848'
            : family === 'office'
              ? '#1a3852'
              : family === 'hotel'
                ? '#1e424e'
                : family === 'worship'
                  ? '#5e3d12'
                  : '#183a30';
      const { title, subtitle } = pickFictionalShopName(family, b.id, b.n);
      const labelTex = createShopLabelTexture(title, bg, subtitle);
      disposableTextures.push(labelTex);
      const signMat = trackMat(new THREE.MeshBasicMaterial({ map: labelTex, side: THREE.DoubleSide }));
      const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(5.8, 1.45)), signMat);
      sign.position.set(aabb.cx, family === 'fuel' ? sampleH(aabb.cx, aabb.cz) + 6.1 : roofY + 2.1, aabb.cz);
      bGroup.add(sign);
    }

    chunkManager.addObject(bGroup, aabb.cx, aabb.cz);
  }

  // Regional Kerala trees strictly cleared of roads, buildings, and water, grounded to real DEM!
  const palmTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c452f, roughness: 0.94, metalness: 0 }));
  const palmFrondMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x255a28,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0,
    })
  );
  const nutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b5c22, roughness: 0.78 }));
  const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e4a2b, roughness: 0.92, metalness: 0 }));
  const shadeCanopyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x285b30, roughness: 0.9, metalness: 0 }));

  const isHighlandBiome = tile.biome === 'highland_ghat' || tile.biome === 'forest_waterfall';
  const isPlainOrUrban = tile.biome === 'palakkad_plain' || tile.biome === 'midland_urban';
  const rng = createRng(tile.id.split('').reduce((s, c) => s + c.charCodeAt(0) * 31, 17));
  const treeTarget = Math.min(105, Math.round(92 * Math.max(0.45, Math.min(1.2, foliageScale))));
  const treeObstacles: CircleObstacle[] = [];
  let placed = 0;
  for (let attempt = 0; attempt < treeTarget * 12 && placed < treeTarget; attempt++) {
    const px = (rng() * 2 - 1) * (halfW - 8);
    const pz = (rng() * 2 - 1) * (halfH - 8);
    if (isPointOnRealRoad(px, pz, tile.roads, 2.8)) continue;
    if (isPointInsideAnyBuildingBox(px, pz, buildingBoxes, 2.8)) continue;
    let tree: THREE.Group;
    if (isHighlandBiome) {
      tree =
        rng() < 0.58
          ? buildHighlandPineTree(rng, palmTrunkMat, pineMat)
          : buildBroadleafShadeTree(rng, palmTrunkMat, shadeCanopyMat);
    } else if (isPlainOrUrban) {
      tree =
        rng() < 0.55
          ? buildBroadleafShadeTree(rng, palmTrunkMat, shadeCanopyMat)
          : buildSimplePalm(rng, palmTrunkMat, palmFrondMat, nutMat);
    } else {
      tree =
        rng() < 0.24
          ? buildBroadleafShadeTree(rng, palmTrunkMat, shadeCanopyMat)
          : buildSimplePalm(rng, palmTrunkMat, palmFrondMat, nutMat);
    }
    tree.position.set(px, sampleH(px, pz), pz);
    chunkManager.addObject(tree, px, pz);
    treeObstacles.push({ x: px, z: pz, r: 0.58, kind: 'tree' });
    placed++;
  }

  // === ROAD NETWORK GRAPH, SIGNALS, ZEBRA CROSSINGS, ROAD BOARDS & WALKABLE BUILDINGS ===
  const roadGraph = buildRoadNetworkGraph(tile.roads, 8.5);
  const locality = inferLocalityFromBiome(tile.biome);
  const streetDecorGroup = new THREE.Group();
  root.add(streetDecorGroup);

  const zebraMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4f0e4 }));
  const signalPoles: SignalPoleRef[] = [];

  const hasRealTerrain = Boolean(tile.demGrid && tile.demGrid.maxReliefM >= 0.5);
  // 1. Zebra crossings & working 3D traffic signals at major Kerala intersections
  for (let i = 0; i < roadGraph.intersections.length && i < 16; i++) {
    const inter = roadGraph.intersections[i];
    const iy = sampleH(inter.x, inter.z) + (hasRealTerrain ? 0.56 : 0.16);
    for (const app of inter.approaches.slice(0, 4)) {
      const distOut = inter.maxRoadWidth * 0.56 + 1.5;
      const zebra = buildZebraCrossing(app.width * 0.88, app.dx, app.dz, zebraMat);
      zebra.position.set(inter.x + app.dx * distOut, iy, inter.z + app.dz * distOut);
      streetDecorGroup.add(zebra);

      if (inter.hasSignal && signalPoles.length < 24) {
        const built = buildTrafficSignalMast(inter, app, sampleH(inter.x + app.dx * distOut, inter.z + app.dz * distOut));
        streetDecorGroup.add(built.group);
        signalPoles.push(built.ref);
      }
    }
  }

  // 2. Crisp pure-ASCII road name boards (eliminates missing Malayalam glyphs)
  const placedBoardNames = new Set<string>();
  for (let ri = 0; ri < tile.roads.length; ri++) {
    const r = tile.roads[ri];
    if (placedBoardNames.size >= 10 || r.p.length < 2) continue;
    const cleanName = sanitizeRoadBoardName(r.n, ri);
    if (placedBoardNames.has(cleanName)) continue;
    const midIdx = Math.floor(r.p.length * 0.5);
    const p0 = r.p[Math.max(0, midIdx - 1)];
    const p1 = r.p[Math.min(r.p.length - 1, midIdx)];
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const l = Math.max(0.1, Math.hypot(dx, dz));
    const nx = -dz / l;
    const nz = dx / l;
    const hw = roadWidthForClass(r.k) * 0.5 + 2.2;
    const bx = p0[0] + nx * hw;
    const bz = p0[1] + nz * hw;
    if (isPointInsideAnyBuildingBox(bx, bz, buildingBoxes, 1.5)) continue;
    placedBoardNames.add(cleanName);
    streetDecorGroup.add(buildRoadNameBoard(cleanName, bx, sampleH(bx, bz), bz, Math.atan2(-dx, -dz)));
  }

  // 3. Compound walls with open gates on representative Kerala houses
  let compoundCount = 0;
  for (let i = 0; i < buildingBoxes.length && compoundCount < 14; i++) {
    const b = buildingBoxes[i];
    if (b.family === 'tiled_house' || b.family === 'modern_house') {
      if (b.halfW > 2.5 && b.halfW < 11 && b.halfD > 2.5 && b.halfD < 11) {
        const wall = buildCompoundWallWithGate(b.cx, b.cz, b.halfW, b.halfD, sampleH(b.cx, b.cz));
        chunkManager.addObject(wall, b.cx, b.cz);
        compoundCount++;
      }
    }
  }

  // 4. Kerala Bus Stop Shelters along major roads
  const spawn = selectRealRoadSpawn(tile.roads, buildingBoxes);
  let busStopCount = 0;
  for (const r of tile.roads) {
    if (busStopCount >= 3 || (r.k !== 'trunk' && r.k !== 'primary' && r.k !== 'secondary')) continue;
    if (r.p.length < 3) continue;
    const mid = Math.floor(r.p.length * 0.4);
    const p0 = r.p[mid];
    const p1 = r.p[Math.min(r.p.length - 1, mid + 1)];
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const l = Math.max(0.1, Math.hypot(dx, dz));
    const nx = -dz / l;
    const nz = dx / l;
    const sx = p0[0] + nx * (roadWidthForClass(r.k) * 0.5 + 2.6);
    const sz = p0[1] + nz * (roadWidthForClass(r.k) * 0.5 + 2.6);
    if (isPointInsideAnyBuildingBox(sx, sz, buildingBoxes, 2.0)) continue;
    const stopLabel = sanitizeRoadBoardName(r.n, busStopCount).slice(0, 14).toUpperCase();
    streetDecorGroup.add(buildBusStopShelter(sx, sampleH(sx, sz), sz, Math.atan2(-nx, -nz), stopLabel || 'TOWN STOP'));
    busStopCount++;
  }

  // 5. Huge Walkable Multi-Storey Kerala Central Mall (open atrium, zero blocking wall at door!)
  let mallPlaced = false;
  for (let attempt = 0; attempt < 24 && !mallPlaced; attempt++) {
    const angle = (attempt / 24) * Math.PI * 2;
    const dist = 42 + (attempt % 3) * 18;
    const mx = spawn.x + Math.cos(angle) * dist;
    const mz = spawn.z + Math.sin(angle) * dist;
    if (isPointOnRealRoad(mx, mz, tile.roads, 14)) continue;
    if (isPointInsideAnyBuildingBox(mx, mz, buildingBoxes, 8)) continue;
    const heading = Math.atan2(spawn.x - mx, spawn.z - mz);
    const mall = buildWalkableKeralaMall(mx, sampleH(mx, mz), mz, heading, `${tile.label.split(' ')[0].toUpperCase()} CENTRAL MALL`);
    streetDecorGroup.add(mall);
    mallPlaced = true;
  }

  // === FULL ECOSYSTEM GRAPH-BASED LEFT-HAND KERALA TRAFFIC AI ===
  const trafficGroup = new THREE.Group();
  root.add(trafficGroup);
  const trafficAgents: RealTrafficAgent[] = [];
  const mainDrivable = tile.roads.filter(
    (r) =>
      r.p.length >= 2 &&
      (r.k === 'trunk' || r.k === 'primary' || r.k === 'secondary' || r.k === 'tertiary' || r.k === 'residential')
  );

  const usableEdges = roadGraph.edges
    .filter((e) => e.lengthM >= 32)
    .sort((a, b) => b.lengthM - a.lengthM);

  const targetCount = Math.min(
    TRAFFIC_CAP_BY_QUALITY.balanced,
    Math.max(8, Math.min(20, usableEdges.length))
  );

  // Guaranteed diverse Kerala mix (auto, bike, scooter, lorry, bus, car, emergency)
  for (let i = 0; i < targetCount && usableEdges.length > 0; i++) {
    const edge = usableEdges[i % usableEdges.length];
    let spec: EcosystemVehicleSpec;
    // Pick guaranteed iconic archetypes on major roads so traffic feels alive & authentically Kerala
    if (i === 0) spec = pickTrafficVehicleForRoad('primary', locality, 0.05);
    else if (i === 1) spec = pickTrafficVehicleForRoad('trunk', 'highway', 0.52); // Bus / Lorry
    else if (i === 2) spec = pickTrafficVehicleForRoad('residential', 'village', 0.35); // Auto / Scooter / Bike
    else spec = pickTrafficVehicleForRoad(edge.roadClass, locality, ((i * 0.371) + 0.13) % 1);

    const mesh = buildEcosystemVehicleMesh(spec, 'balanced');
    trafficGroup.add(mesh);
    const initWidth = roadWidthForClass(edge.roadClass);
    const initLane = safeLeftLaneOffset(initWidth, edge.isOneWay);
    const initLimit = speedLimitForRoadClass(edge.roadClass);
    const startDist = Math.max(4, Math.min(edge.lengthM - 8, ((i * 0.31) % 0.85) * edge.lengthM + 4));
    trafficAgents.push({
      id: i + 1,
      mesh,
      spec,
      isTrain: false,
      edgeId: edge.id,
      allowedClasses: new Set(spec.allowedRoadClasses),
      pts: edge.pts,
      segLens: edge.segLens,
      totalLen: edge.lengthM,
      dist: startDist,
      speed: Math.min(spec.trafficCruiseMs, initLimit),
      curSpeed: Math.min(spec.trafficCruiseMs * 0.8, initLimit),
      radius: spec.collisionProxy.radiusM,
      laneOffset: initLane,
      targetLaneOffset: initLane,
      wx: 0,
      wz: 0,
      fx: 0,
      fz: -1,
      vx: 0,
      vz: 0,
      wheelAngle: 0,
      isOvertaking: false,
      isStoppedAtSignal: false,
    });
  }

  // Non-stop Indian Railways Express Train running along real OSM track!
  const railAgents: RealTrafficAgent[] = [];
  if (tile.railways && tile.railways.length > 0) {
    const longRails = tile.railways
      .map((pts) => {
        const lens: number[] = [];
        let total = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
          lens.push(l);
          total += l;
        }
        return { pts, lens, total };
      })
      .filter((x) => x.total >= 90)
      .sort((a, b) => b.total - a.total);

    if (longRails.length > 0) {
      const track = longRails[0];
      const locoMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbf2c22, roughness: 0.42, metalness: 0.25 }));
      const creamStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4df9c, roughness: 0.5 }));
      const coachMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e4c8a, roughness: 0.46, metalness: 0.18 }));
      const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c6368, roughness: 0.65 }));
      const headlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff5c0 }));
      const numCars = 5;
      for (let ci = 0; ci < numCars; ci++) {
        const car = new THREE.Group();
        const isLoco = ci === 0;
        const body = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.9, isLoco ? 3.55 : 3.35, 13.8)),
          isLoco ? locoMat : coachMat
        );
        body.position.y = 2.1;
        body.castShadow = true;
        car.add(body);
        const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.98, 0.36, 13.85)), creamStripeMat);
        stripe.position.y = 1.9;
        car.add(stripe);
        const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.38, 13.7)), roofMat);
        roof.position.y = isLoco ? 3.95 : 3.85;
        car.add(roof);
        if (isLoco) {
          const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.45, 0.15)), headlightMat);
          lamp.position.set(0, 2.95, -6.95);
          car.add(lamp);
        }
        trafficGroup.add(car);
        railAgents.push({
          id: 900 + ci,
          mesh: car,
          spec: null,
          isTrain: true,
          edgeId: -1,
          allowedClasses: new Set(),
          pts: track.pts,
          segLens: track.lens,
          totalLen: track.total,
          dist: Math.max(2, track.total * 0.15 + (numCars - 1 - ci) * 14.8),
          speed: 22.0,
          curSpeed: 22.0,
          radius: 3.1,
          laneOffset: 0,
          targetLaneOffset: 0,
          wx: 0,
          wz: 0,
          fx: 0,
          fz: -1,
          vx: 0,
          vz: 0,
          wheelAngle: 0,
          isOvertaking: false,
          isStoppedAtSignal: false,
        });
      }
    }
  }

  const placeAgentAtEdgePose = (a: RealTrafficAgent, pose: { x: number; z: number; fx: number; fz: number }, yOff: number, dt: number) => {
    // Indian Left-Hand Traffic: left vector relative to forward (fx, fz) is (fz, -fx)
    const leftX = pose.fz;
    const leftZ = -pose.fx;
    const wx = pose.x + leftX * a.laneOffset;
    const wz = pose.z + leftZ * a.laneOffset;
    const wy = sampleH(wx, wz) + yOff;
    a.wx = wx;
    a.wz = wz;
    a.fx = pose.fx;
    a.fz = pose.fz;
    a.vx = pose.fx * a.curSpeed;
    a.vz = pose.fz * a.curSpeed;
    a.mesh.position.set(wx, wy, wz);
    a.mesh.rotation.y = Math.atan2(-pose.fx, -pose.fz);
    const hyF = sampleH(wx + pose.fx * 1.5, wz + pose.fz * 1.5);
    const hyB = sampleH(wx - pose.fx * 1.5, wz - pose.fz * 1.5);
    a.mesh.rotation.x = Math.atan2(hyF - hyB, 3.0) * 0.65;

    const wheels = a.mesh.userData.wheels as THREE.Object3D[] | undefined;
    if (wheels && dt > 0) {
      const wheelR = (a.mesh.userData.wheelRadius as number | undefined) ?? 0.36;
      a.wheelAngle -= (a.curSpeed * dt) / Math.max(0.18, wheelR);
      for (let wi = 0; wi < wheels.length; wi++) {
        wheels[wi].rotation.x = a.wheelAngle;
      }
    }
    const mixerDrum = a.mesh.userData.mixerDrum as THREE.Object3D | undefined;
    if (mixerDrum && dt > 0) {
      mixerDrum.rotation.y += dt * 1.4;
    }
  };

  const updateSignals = (elapsed: number) => {
    for (let i = 0; i < signalPoles.length; i++) {
      const p = signalPoles[i];
      const state = getSignalLightAtNode(elapsed, p.phaseOffsetSec, p.approachDx, p.approachDz);
      p.redMat.emissiveIntensity = state === 'red' ? 3.4 : 0.08;
      p.amberMat.emissiveIntensity = state === 'amber' ? 3.2 : 0.08;
      p.greenMat.emissiveIntensity = state === 'green' ? 3.2 : 0.08;
    }
  };

  const updateTraffic = (elapsed: number, dt: number, playerPos?: { x: number; z: number }) => {
    updateSignals(elapsed);

    // Find any active emergency vehicle for traffic yielding
    let emergencyPos: { x: number; z: number } | undefined;
    for (let i = 0; i < trafficAgents.length; i++) {
      if (trafficAgents[i].spec?.hasEmergencyLights) {
        emergencyPos = { x: trafficAgents[i].wx, z: trafficAgents[i].wz };
        break;
      }
    }

    const states: TrafficAgentState[] = trafficAgents.map((a) => ({
      id: a.id,
      edgeId: a.edgeId,
      distM: a.dist,
      cruiseSpeedMs: a.speed,
      curSpeedMs: a.curSpeed,
      radiusM: a.radius,
      laneOffsetM: a.laneOffset,
      targetLaneOffsetM: a.targetLaneOffset,
      wx: a.wx,
      wz: a.wz,
      fx: a.fx,
      fz: a.fz,
      isEmergency: Boolean(a.spec?.hasEmergencyLights),
      isOvertaking: a.isOvertaking,
      isStoppedAtSignal: a.isStoppedAtSignal,
    }));

    for (let i = 0; i < trafficAgents.length; i++) {
      const a = trafficAgents[i];
      const edge: RoadEdge | undefined = roadGraph.edges[a.edgeId];
      if (!edge) continue;
      const toNode = roadGraph.nodes[edge.toNodeId];
      let signalAhead: 'green' | 'amber' | 'red' | 'none' = 'none';
      const distToEnd = edge.lengthM - a.dist;
      if (toNode && toNode.hasTrafficSignal) {
        signalAhead = getSignalLightAtNode(elapsed, toNode.signalPhaseOffsetSec, a.fx, a.fz);
      }

      const roadWidthM = roadWidthForClass(edge.roadClass);
      const speedLimitMs = speedLimitForRoadClass(edge.roadClass);
      const isNearJunction = Boolean(toNode?.isJunction && distToEnd < 12) || a.dist < 8;

      const decision = computeTrafficDecision(states[i], {
        dt,
        edgeLengthM: edge.lengthM,
        signalAheadState: signalAhead,
        distToSignalM: distToEnd,
        roadWidthM,
        isOneWay: edge.isOneWay,
        isNearJunction,
        speedLimitMs,
        playerPos,
        emergencyAhead: emergencyPos,
        others: states,
      });

      a.targetLaneOffset = decision.targetLaneOffsetM;
      a.isOvertaking = decision.shouldOvertake;
      a.isStoppedAtSignal = decision.isStoppedAtSignal;
      a.laneOffset += (a.targetLaneOffset - a.laneOffset) * Math.min(1, 3.6 * dt);
      a.curSpeed += (decision.targetSpeedMs - a.curSpeed) * Math.min(1, 5.5 * dt);
      a.curSpeed = Math.max(0, Math.min(speedLimitMs, a.curSpeed));
      a.dist += a.curSpeed * dt;

      if (a.dist >= edge.lengthM) {
        const nextEdge = pickNextEdgeAtNode(
          roadGraph,
          edge.toNodeId,
          edge,
          a.allowedClasses,
          ((elapsed * 0.13) + a.id * 0.29) % 1
        );
        if (nextEdge) {
          a.edgeId = nextEdge.id;
          a.pts = nextEdge.pts;
          a.segLens = nextEdge.segLens;
          a.totalLen = nextEdge.lengthM;
          a.dist = 0.5;
          // Clamp lane immediately on entering a narrower road!
          const nextSafeLane = safeLeftLaneOffset(roadWidthForClass(nextEdge.roadClass), nextEdge.isOneWay);
          a.laneOffset = Math.min(Math.max(a.laneOffset, -nextSafeLane), nextSafeLane);
        } else {
          a.dist = 0.5;
        }
      }

      const curEdge = roadGraph.edges[a.edgeId] ?? edge;
      const pose = sampleEdgePose(curEdge, a.dist);
      placeAgentAtEdgePose(a, pose, 0.08, dt);

      // Keep states array live for subsequent agents in this tick
      states[i].edgeId = a.edgeId;
      states[i].distM = a.dist;
      states[i].curSpeedMs = a.curSpeed;
      states[i].laneOffsetM = a.laneOffset;
      states[i].wx = a.wx;
      states[i].wz = a.wz;
      states[i].fx = a.fx;
      states[i].fz = a.fz;

      if (a.mesh.userData.hasEmergencyLights) {
        const red = a.mesh.getObjectByName('beaconRed') as THREE.Mesh | undefined;
        const blue = a.mesh.getObjectByName('beaconBlue') as THREE.Mesh | undefined;
        const phase = Math.floor(elapsed / 0.16) % 2 === 0;
        if (red) (red.material as THREE.MeshStandardMaterial).emissiveIntensity = phase ? 3.5 : 0.2;
        if (blue) (blue.material as THREE.MeshStandardMaterial).emissiveIntensity = phase ? 0.2 : 3.5;
      }
    }

    // Hard anti-overlap enforcement pass: guarantees ZERO 2-vehicles-as-1 merging!
    if (enforceTrafficSeparation(states, 2.4, 0.45) > 0) {
      for (let i = 0; i < trafficAgents.length; i++) {
        const a = trafficAgents[i];
        const st = states[i];
        a.dist = st.distM;
        a.curSpeed = st.curSpeedMs;
        a.wx = st.wx;
        a.wz = st.wz;
        a.vx = a.fx * a.curSpeed;
        a.vz = a.fz * a.curSpeed;
        const wy = sampleH(a.wx, a.wz) + 0.08;
        a.mesh.position.set(a.wx, wy, a.wz);
      }
    }

    for (const tr of railAgents) {
      tr.curSpeed = tr.speed;
      tr.dist = (tr.dist + tr.speed * dt) % Math.max(1, tr.totalLen);
      const fakeEdge: RoadEdge = {
        id: -1,
        fromNodeId: -1,
        toNodeId: -1,
        roadClass: 'rail',
        pts: tr.pts,
        segLens: tr.segLens,
        lengthM: tr.totalLen,
      };
      placeAgentAtEdgePose(tr, sampleEdgePose(fakeEdge, tr.dist), 0.18, dt);
    }
  };
  updateTraffic(0, 0);

  const getTrafficObstacles = (): CircleObstacle[] => {
    const out: CircleObstacle[] = [];
    for (let i = 0; i < trafficAgents.length; i++) {
      const a = trafficAgents[i];
      out.push({ x: a.wx, z: a.wz, r: a.radius, vx: a.vx, vz: a.vz, kind: 'vehicle' });
    }
    for (let i = 0; i < railAgents.length; i++) {
      const tr = railAgents[i];
      out.push({ x: tr.wx, z: tr.wz, r: tr.radius, vx: tr.vx, vz: tr.vz, kind: 'train' });
    }
    return out;
  };

  const roadPaths = mainDrivable.map((r) => ({ k: r.k, p: r.p }));
  let lastElapsed = 0;

  return {
    root,
    meta: tile,
    spawn,
    boundsHalfW: halfW,
    boundsHalfH: halfH,
    buildingBoxes,
    treeObstacles,
    roadPaths,
    chunkManager,
    minimap: {
      halfW,
      halfH,
      roads: tile.roads.map((r) => ({ k: r.k, p: r.p })),
      water: tile.water.map((w) => ({ t: w.t, p: w.p })),
      railways: tile.railways ?? [],
      buildings: minimapBuildings,
      baseElevationM: tile.demGrid?.baseElevationM ?? 0,
      maxReliefM: tile.demGrid?.maxReliefM ?? 0,
      demSourceName: tile.demGrid?.sourceName,
      source: tile.source ?? 'offline_osm',
    },
    coverage: summarizeBuildingCoverage(tile.buildings),
    sampleHeight: sampleH,
    getTrafficObstacles,
    setSimpleColorMode: (simple: boolean) => {
      mainRoadMat.map = simple ? null : tex.asphaltMap;
      mainRoadMat.needsUpdate = true;
    },
    update: (elapsed: number, dtOverride?: number, playerPos?: { x: number; z: number }) => {
      const dt = dtOverride !== undefined ? dtOverride : Math.min(0.08, Math.max(0, elapsed - lastElapsed));
      lastElapsed = elapsed;
      if (dt > 0) updateTraffic(elapsed, dt, playerPos);
    },
    dispose: () => {
      for (const g of disposableGeometries) g.dispose();
      for (const m of disposableMaterials) m.dispose();
      for (const t of disposableTextures) t.dispose();
    },
  };
}
