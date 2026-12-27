import * as THREE from 'three';
import {
  ROAD_SEGMENTS,
  WATER_LEVEL,
  RAIL_X,
  STATION_Z,
  BuildingExclusionBox,
  groundHeightAt,
  isClearForProp,
  isInsideExclusionBoxes,
  isPointOnAnyRoad,
  isPointOnOtherRoad,
  queryNearestRoadTangent,
  createRng,
  canalCenterZ,
} from './coordinates';
import { ProceduralTexturePack } from './textures';
import {
  createKeralaHouse,
  createKeralaShop,
  createCivicBuilding,
  buildPowerGrid,
  buildTransformerStation,
  HouseStyle,
  CivicBuildingType,
  KeralaShopType,
  NightEmissiveRegistry,
} from './architecture';
import { buildKeralaFoliage } from './foliage';
import { buildRailwaySystem, RailwaySystemRig } from './railway';
import { buildKeralaLandmarks, LandmarksRig } from './landmarks';
import { buildBiomeLandmarkSets } from './biomeLandmarks';
import { LANDMARK_POIS } from '../data/missions';
import { PlaceRecord } from '../data/gazetteer';
import { BIOME_VISUAL_PROFILES } from './biomeHubs';
import { SpatialChunkManager } from './chunkStreamer';
import type { TrafficVehicleType } from '../vehicles/vehicleRig';

export type NpcRole = 'shopkeeper' | 'commuter' | 'tourist' | 'worker' | 'woman';

export interface ParkedVehicleAnchor {
  x: number;
  z: number;
  rotY: number;
  type: TrafficVehicleType;
  color: number;
}

export interface HubEnvironmentOptions {
  hasRailway?: boolean;
  hasSeaCoast?: boolean;
}

export interface BuiltKeralaWorld {
  root: THREE.Group;
  waterMesh: THREE.Mesh;
  roadMaterials: THREE.MeshStandardMaterial[];
  nightRegistry: NightEmissiveRegistry;
  railway: RailwaySystemRig;
  landmarks: LandmarksRig;
  npcAnchors: { x: number; z: number; role: NpcRole; rotY: number }[];
  parkedVehicleAnchors: ParkedVehicleAnchor[];
  missionBeacon: THREE.Group;
  poiMarkers: Map<string, THREE.Mesh>;
  chunkManager: SpatialChunkManager;
  setWeatherWetness: (wetness: number) => void;
  setSimpleColorMode: (simple: boolean) => void;
  setActiveHub: (
    place: PlaceRecord,
    districtName: string,
    neighbors: { name: string; km: number }[],
    options?: HubEnvironmentOptions
  ) => void;
  update: (elapsed: number, dt: number, windStrength?: number) => void;
}

function buildRoadRibbon(
  segPoints: { x: number; y: number; z: number }[],
  width: number,
  material: THREE.MeshStandardMaterial,
  yOffset: number
): THREE.Mesh {
  const hw = width * 0.5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accumDist = 0;
  for (let i = 0; i < segPoints.length; i++) {
    const p = segPoints[i];
    const prev = segPoints[Math.max(0, i - 1)];
    const next = segPoints[Math.min(segPoints.length - 1, i + 1)];
    if (i > 0) {
      accumDist += Math.hypot(p.x - prev.x, p.z - prev.z);
    }
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.max(1e-4, Math.hypot(tx, tz));
    const nx = -tz / len;
    const nz = tx / len;

    positions.push(p.x - nx * hw, p.y + yOffset, p.z - nz * hw);
    positions.push(p.x + nx * hw, p.y + yOffset, p.z + nz * hw);

    const v = accumDist / 12;
    uvs.push(0, v, 1, v);

    if (i < segPoints.length - 1) {
      const idx = i * 2;
      indices.push(idx, idx + 1, idx + 2);
      indices.push(idx + 1, idx + 3, idx + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildKeralaWorld(tex: ProceduralTexturePack, foliageScale: number): BuiltKeralaWorld {
  const root = new THREE.Group();
  const chunkManager = new SpatialChunkManager(128);
  root.add(chunkManager.root);
  const nightRegistry: NightEmissiveRegistry = { lampMaterials: [], windowMaterials: [] };
  const roadMaterials: THREE.MeshStandardMaterial[] = [];

  // 1. Extended Kerala Terrain Heightmap (coastal sand -> midland meadow -> laterite hills -> Western Ghats ridge)
  const size = 620;
  const segs = 108;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const h = groundHeightAt(x, z);
    posAttr.setY(i, h);

    if (x < -114) {
      // Golden Fort Kochi beach sand
      col.setHex(h < -0.5 ? 0x9c8b6d : 0xd2bd94);
    } else if (x > -24 && Math.abs(z - canalCenterZ(x)) < 13 && h < 0.25) {
      // Moist canal bank
      col.setHex(0x6e6a46);
    } else if (h > 14) {
      // Distant Western Ghats misty peaks
      col.setHex(0x3a614b);
    } else if (h > 3.0) {
      // Munnar tea-estate hillside emerald
      col.setHex(0x47823e);
    } else if (Math.abs(x - 20) < 42 && Math.abs(z - 10) < 35) {
      // Town laterite / lush grass edge
      col.setHex(0x748a4c);
    } else {
      // Lush Kerala coconut & paddy green
      col.setHex(0x558842);
    }
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.grassMap,
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  root.add(terrain);

  // 2. Arabian Sea & Backwater Canal Water Surface (wide horizon skirt)
  const waterGeo = new THREE.PlaneGeometry(1600, 1600, 24, 24);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x166b78,
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = WATER_LEVEL;
  root.add(waterMesh);

  // 3. Textured Road Network Ribbons
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.asphaltMap,
    bumpMap: tex.asphaltBump,
    bumpScale: 0.04,
    roughness: 0.72,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const cobbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.cobbleMap,
    roughness: 0.78,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const gravelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.gravelMap,
    roughness: 0.94,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.sandMap,
    roughness: 0.72,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  roadMaterials.push(asphaltMat, cobbleMat, gravelMat, sandMat);

  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xdbd7ce, roughness: 0.8 });
  const redBarrierMat = new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.65 });

  for (const seg of ROAD_SEGMENTS) {
    const mat =
      seg.surface === 'cobble'
        ? cobbleMat
        : seg.surface === 'gravel'
        ? gravelMat
        : seg.surface === 'sand'
        ? sandMat
        : asphaltMat;
    const isMain = seg.id === 'nh-main-ew';
    const yOff = seg.isBridge
      ? 0.14
      : seg.surface === 'sand'
      ? 0.055
      : seg.surface === 'gravel'
      ? 0.025
      : seg.surface === 'cobble'
      ? 0.06
      : isMain
      ? 0.095
      : 0.075;
    const ribbon = buildRoadRibbon(seg.points, seg.width, mat, yOff);
    root.add(ribbon);

    // Bridge concrete deck underside + side parapets / Munnar red-white crash posts
    if (seg.isBridge) {
      const under = buildRoadRibbon(seg.points, seg.width + 0.6, parapetMat, -0.45);
      root.add(under);
      // Support piers beneath bridge span
      for (const p of seg.points) {
        if (Math.abs(p.z - canalCenterZ(p.x)) < 14 && p.y > 0.4) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(seg.width * 0.72, 4.2, 1.2), parapetMat);
          pier.position.set(p.x, p.y - 2.3, p.z);
          root.add(pier);
        }
      }
    }

    if (seg.hasGuardrail) {
      const hw = seg.width * 0.5 + 0.55;
      for (let i = 0; i < seg.points.length - 1; i += 2) {
        const p = seg.points[i];
        const next = seg.points[i + 1];
        if (!seg.isBridge && p.y < 1.2) continue;
        const tx = next.x - p.x;
        const tz = next.z - p.z;
        const len = Math.max(1e-4, Math.hypot(tx, tz));
        const nx = -tz / len;
        const nz = tx / len;
        for (const side of [-1, 1]) {
          const px = p.x + nx * hw * side;
          const pz = p.z + nz * hw * side;
          // Never place guardrail/barrier posts inside intersecting roads or junctions!
          if (isPointOnOtherRoad(px, pz, seg.id, 1.0)) continue;
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.92, 0.32),
            (i / 2) % 2 === 0 ? redBarrierMat : parapetMat
          );
          post.position.set(px, p.y + 0.42, pz);
          root.add(post);
        }
      }
    }
  }

  // Track strict building footprint exclusion boxes so ZERO trees/shrubs spawn inside any building or fuel station!
  const exclusionBoxes: BuildingExclusionBox[] = [];

  // 4. Market & Highway Town Buildings (Chayakada, Bakery, Provision, Hotel, Garage, EV Fuel, KSRTC Bus Stand)
  const shopPlacements: {
    type: KeralaShopType;
    x: number;
    z: number;
    rotY: number;
    halfW: number;
    halfD: number;
  }[] = [
    { type: 'chayakada', x: -16, z: 22.5, rotY: Math.PI, halfW: 4.5, halfD: 4.0 },
    { type: 'bakery', x: -25, z: -2.0, rotY: 0, halfW: 5.0, halfD: 4.2 },
    { type: 'provision', x: 2, z: -2.0, rotY: 0, halfW: 4.6, halfD: 4.0 },
    { type: 'hotel', x: 26, z: -4.2, rotY: 0, halfW: 7.5, halfD: 6.2 },
    { type: 'garage', x: 62, z: -4.2, rotY: 0, halfW: 7.8, halfD: 6.4 },
    { type: 'ev_fuel', x: 18, z: 26.5, rotY: Math.PI, halfW: 9.5, halfD: 7.8 }, // Full canopy & forecourt!
    { type: 'bus_stand', x: 1.5, z: 21.5, rotY: Math.PI, halfW: 6.4, halfD: 4.8 },
    { type: 'chayakada', x: -102, z: 46, rotY: -Math.PI / 2, halfW: 4.5, halfD: 4.0 },
    { type: 'bus_shelter', x: 56, z: 21.0, rotY: Math.PI, halfW: 4.5, halfD: 3.4 },
  ];
  for (const sp of shopPlacements) {
    const shop = createKeralaShop(sp.type, tex, nightRegistry);
    shop.position.set(sp.x, groundHeightAt(sp.x, sp.z), sp.z);
    shop.rotation.y = sp.rotY;
    chunkManager.addObject(shop, sp.x, sp.z);
    exclusionBoxes.push({ x: sp.x, z: sp.z, halfW: sp.halfW, halfD: sp.halfD, rotY: sp.rotY });
  }

  // Eastbound Kerala Bus Waiting Shelters right along the north footpath of nh-main-ew (stopping bay x = -14 & x = 49!)
  const eastBusStops: { x: number; z: number }[] = [
    { x: -14, z: 2.85 },
    { x: 49, z: 2.85 },
  ];
  for (const bs of eastBusStops) {
    const shelter = createKeralaShop('bus_shelter', tex, nightRegistry);
    shelter.position.set(bs.x, groundHeightAt(bs.x, bs.z), bs.z);
    shelter.rotation.y = 0; // faces +Z (towards the road & stopping bus doorway!)
    shelter.scale.set(0.88, 0.92, 0.72);
    chunkManager.addObject(shelter, bs.x, bs.z);
    exclusionBoxes.push({ x: bs.x, z: bs.z, halfW: 4.2, halfD: 3.2 });
    // Classic bright yellow Kerala "BUS STOP" post on curb edge
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b3036, metalness: 0.6, roughness: 0.4 });
    const signMat = new THREE.MeshStandardMaterial({ color: 0xf4c428, roughness: 0.45 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.8, 8), poleMat);
    post.position.set(bs.x + 3.2, groundHeightAt(bs.x + 3.2, 4.15) + 1.4, 4.15);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 0.08), signMat);
    signBoard.position.set(bs.x + 3.2, groundHeightAt(bs.x + 3.2, 4.15) + 2.65, 4.15);
    chunkManager.addObject(post, bs.x + 3.2, 4.15);
    chunkManager.addObject(signBoard, bs.x + 3.2, 4.15);
  }

  // 4b. Authentic Kerala Civic & Tourist Landmarks (Police, Village Office, Post Office, Krishi Bhavan, Tourism Hub)
  const civicPlacements: { type: CivicBuildingType; x: number; z: number; rotY: number; halfW: number; halfD: number }[] = [
    { type: 'police', x: -79, z: 24.5, rotY: Math.PI, halfW: 7.2, halfD: 5.8 },
    { type: 'village_office', x: -56, z: 24.5, rotY: Math.PI, halfW: 6.8, halfD: 5.5 },
    { type: 'post_office', x: 98, z: 24.0, rotY: Math.PI, halfW: 6.2, halfD: 5.2 },
    { type: 'krishi_bhavan', x: 98, z: -4.0, rotY: 0, halfW: 6.6, halfD: 5.2 },
    { type: 'tourist_lodge', x: 114, z: -4.5, rotY: 0, halfW: 6.8, halfD: 5.6 },
    { type: 'tourist_lodge', x: -96, z: 90, rotY: -Math.PI / 2, halfW: 6.8, halfD: 5.6 },
  ];
  for (const cp of civicPlacements) {
    const bld = createCivicBuilding(cp.type, tex, nightRegistry);
    bld.position.set(cp.x, groundHeightAt(cp.x, cp.z), cp.z);
    bld.rotation.y = cp.rotY;
    chunkManager.addObject(bld, cp.x, cp.z);
    exclusionBoxes.push({ x: cp.x, z: cp.z, halfW: cp.halfW, halfD: cp.halfD, rotY: cp.rotY });
  }

  // Reserve Railway Station platform + Ticket Office footprint so no trees grow through the platform!
  exclusionBoxes.push({ x: RAIL_X - 7.0, z: STATION_Z, halfW: 8.5, halfD: 30.0 });

  // 4c. Muzhappilangad Drive-in Beach Animated Surf Foam Waves & Black Coastal Breakwater Rocks
  // Grouped into seaCoastGroup so landlocked districts (Idukki, Wayanad, Palakkad, Pathanamthitta, Kottayam)
  // replace the Arabian Sea surf with green inland valleys!
  const seaCoastGroup = new THREE.Group();
  root.add(seaCoastGroup);

  const inlandWestMeadowMat = new THREE.MeshStandardMaterial({
    color: 0x4b823f,
    map: tex.grassMap,
    roughness: 0.94,
    metalness: 0.01,
  });
  const inlandWestMeadow = new THREE.Mesh(new THREE.PlaneGeometry(760, 1600), inlandWestMeadowMat);
  inlandWestMeadow.rotation.x = -Math.PI / 2;
  inlandWestMeadow.position.set(-508, WATER_LEVEL + 0.36, 0);
  inlandWestMeadow.visible = false;
  inlandWestMeadow.receiveShadow = true;
  root.add(inlandWestMeadow);

  const surfWaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseX: number; phase: number; amp: number }[] = [];
  const waveDefs = [
    { baseX: -133.2, width: 2.3, phase: 0.0, amp: 2.1, opacity: 0.68, y: -0.26 },
    { baseX: -139.0, width: 3.1, phase: 2.1, amp: 2.8, opacity: 0.5, y: -0.29 },
    { baseX: -147.2, width: 4.0, phase: 4.2, amp: 3.2, opacity: 0.36, y: -0.32 },
  ];
  for (const wd of waveDefs) {
    const wGeo = new THREE.PlaneGeometry(wd.width, 195, 1, 28);
    wGeo.rotateX(-Math.PI / 2);
    const wPos = wGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wPos.count; i++) {
      const wz = wPos.getZ(i);
      wPos.setX(i, wPos.getX(i) + Math.sin(wz * 0.09 + wd.phase) * 0.9);
    }
    wGeo.computeVertexNormals();
    const wMat = new THREE.MeshBasicMaterial({
      color: 0xeefbff,
      transparent: true,
      opacity: wd.opacity,
      depthWrite: false,
    });
    const wMesh = new THREE.Mesh(wGeo, wMat);
    wMesh.position.set(wd.baseX, wd.y, 24);
    seaCoastGroup.add(wMesh);
    surfWaves.push({ mesh: wMesh, mat: wMat, baseX: wd.baseX, phase: wd.phase, amp: wd.amp });
  }
  // Black Malabar breakwater boulders framing north/south beach ends
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x35393d, roughness: 0.9, metalness: 0.05 });
  const rockSpots: [number, number, number][] = [
    [-131.5, -36, 1.8],
    [-133.2, -32, 1.3],
    [-130.8, -40, 1.5],
    [-131.8, 76, 1.9],
    [-133.6, 80, 1.4],
    [-130.4, 83, 1.6],
  ];
  for (const [rx, rz, rs] of rockSpots) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    rock.scale.set(1.3, 0.72, 1.15);
    rock.position.set(rx, groundHeightAt(rx, rz) + rs * 0.25, rz);
    rock.rotation.set(rx * 0.4, rz * 0.3, 0.2);
    seaCoastGroup.add(rock);
  }

  // 5. Procedural Kerala Houses (6 architectural families, strictly cleared from roads/rail/water!)
  const rng = createRng(4207);
  const houseStyles: HouseStyle[] = ['traditional_tile', 'nalukettu', 'modern_flat', 'villa', 'coastal', 'hillside'];
  const houseSlots: { x: number; z: number; rotY: number; style: HouseStyle }[] = [
    // Fort Kochi coastal bungalows
    { x: -96, z: -8, rotY: -Math.PI / 2, style: 'coastal' },
    { x: -95, z: 26, rotY: -Math.PI / 2, style: 'coastal' },
    { x: -95, z: 62, rotY: -Math.PI / 2, style: 'traditional_tile' },
    { x: -78, z: -8, rotY: 0, style: 'nalukettu' },
    { x: -72, z: 38, rotY: Math.PI, style: 'traditional_tile' },
    { x: -56, z: -12, rotY: 0, style: 'modern_flat' },
    // Market town 2-3 floor modern villas & commercial arcades
    { x: -24, z: 38, rotY: Math.PI / 2, style: 'modern_3f' },
    { x: -24, z: 62, rotY: Math.PI / 2, style: 'traditional_tile' },
    { x: 14, z: 42, rotY: -Math.PI / 2, style: 'villa' },
    { x: -2, z: -20, rotY: Math.PI / 2, style: 'modern_3f' },
    { x: -100, z: -34, rotY: -Math.PI / 2, style: 'nalukettu' },
    { x: 60, z: 32, rotY: Math.PI, style: 'modern_flat' },
    // Alappuzha waterfront homes
    { x: 18, z: 122, rotY: Math.PI, style: 'coastal' },
    { x: -34, z: 124, rotY: Math.PI, style: 'traditional_tile' },
    { x: -76, z: 124, rotY: Math.PI, style: 'coastal' },
    { x: 108, z: 122, rotY: Math.PI, style: 'villa' },
    // East / Munnar hillside cottages & arcade
    { x: 142, z: 28, rotY: -Math.PI / 2, style: 'modern_3f' },
    { x: 142, z: 46, rotY: -Math.PI / 2, style: 'arcade' },
    { x: 144, z: -24, rotY: -Math.PI / 2, style: 'hillside' },
    { x: 108, z: -36, rotY: 0, style: 'hillside' },
    { x: 64, z: -98, rotY: Math.PI, style: 'hillside' },
  ];

  // Fill extra neighborhood plots deterministically
  for (let i = 0; i < houseSlots.length; i++) {
    const hs = houseSlots[i];
    if (!isClearForProp(hs.x, hs.z, 3.0)) continue;
    const house = createKeralaHouse(hs.style, 1000 + i * 37, tex, nightRegistry);
    house.position.set(hs.x, groundHeightAt(hs.x, hs.z) - 0.1, hs.z);
    house.rotation.y = hs.rotY;
    chunkManager.addObject(house, hs.x, hs.z);
    exclusionBoxes.push({ x: hs.x, z: hs.z, halfW: 6.8, halfD: 6.2, rotY: hs.rotY });
  }
  void houseStyles;
  void rng;

  // KSEB 11kV Double-Pole Distribution Transformer near Market Junction
  const txStation = buildTransformerStation(tex);
  txStation.position.set(14, groundHeightAt(14, 1.5), 1.5);
  chunkManager.addObject(txStation, 14, 1.5);
  exclusionBoxes.push({ x: 14, z: 1.5, halfW: 3.5, halfD: 3.0 });

  // 6. KSEB Concrete Electric Posts & Sagging Catenary Wires along Main Avenue + Promenade
  const poleList: { x: number; z: number; hasLamp: boolean; lampDirX?: number; lampDirZ?: number }[] = [];
  for (let x = -104; x <= 116; x += 22) {
    if (Math.abs(x - 78) < 10) continue; // skip railway track gap
    poleList.push({ x, z: 2.6, hasLamp: x % 44 === 0, lampDirX: 0, lampDirZ: 1 });
  }
  root.add(buildPowerGrid(poleList, nightRegistry));

  const coastalPoles: { x: number; z: number; hasLamp: boolean; lampDirX?: number; lampDirZ?: number }[] = [];
  for (let z = -36; z <= 84; z += 24) {
    coastalPoles.push({ x: -105.5, z, hasLamp: true, lampDirX: -1, lampDirZ: 0 });
  }
  root.add(buildPowerGrid(coastalPoles, nightRegistry));

  // 7. Foliage (strictly clear of EVERY building/fuel station/house/station!), Railway, Landmarks & Toggleable Biome Sets
  const foliage = buildKeralaFoliage(foliageScale, tex, exclusionBoxes);
  root.add(foliage.group);
  const railway = buildRailwaySystem();
  root.add(railway.group);
  const landmarks = buildKeralaLandmarks(tex, nightRegistry);
  root.add(landmarks.group);
  const biomeLandmarks = buildBiomeLandmarkSets(exclusionBoxes);
  root.add(biomeLandmarks.group);

  // 8. Diverse Kerala NPC Sidewalk Anchors (shops, hotel, garage, bus stand, village office, beach, viewpoints)
  const npcAnchors: BuiltKeralaWorld['npcAnchors'] = [
    { x: -15.5, z: 18.8, role: 'shopkeeper', rotY: Math.PI },
    { x: -2.0, z: 17.8, role: 'commuter', rotY: Math.PI },
    { x: 3.5, z: 18.2, role: 'woman', rotY: Math.PI },
    { x: 5.5, z: 18.0, role: 'commuter', rotY: -Math.PI / 2 },
    { x: -24.5, z: 2.2, role: 'shopkeeper', rotY: 0 },
    { x: 2.5, z: 2.0, role: 'woman', rotY: 0 },
    { x: 22.8, z: 2.4, role: 'tourist', rotY: 0 },
    { x: 28.6, z: 2.4, role: 'woman', rotY: 0.2 },
    { x: 58.2, z: 1.8, role: 'worker', rotY: 0 },
    { x: 64.0, z: 2.2, role: 'worker', rotY: -0.3 },
    { x: 16.5, z: 21.5, role: 'worker', rotY: Math.PI },
    { x: -55.0, z: 19.2, role: 'woman', rotY: Math.PI },
    { x: -58.0, z: 19.0, role: 'commuter', rotY: Math.PI },
    { x: -78.5, z: 19.2, role: 'worker', rotY: Math.PI },
    { x: 98.0, z: 19.2, role: 'woman', rotY: Math.PI },
    { x: 98.0, z: 1.8, role: 'shopkeeper', rotY: 0 },
    { x: 113.5, z: 1.5, role: 'tourist', rotY: 0 },
    { x: -106.0, z: 34.0, role: 'tourist', rotY: -Math.PI / 2 },
    { x: -105.5, z: 42.0, role: 'woman', rotY: -Math.PI / 2 },
    { x: -104.5, z: 88.0, role: 'tourist', rotY: -Math.PI / 2 },
    { x: 124.0, z: -98.0, role: 'tourist', rotY: -Math.PI / 2 },
    { x: 36.0, z: 98.0, role: 'commuter', rotY: 0 },
  ];

  // 8b. Parked Vibrant Modern Vehicles neatly off active lanes (Hotel, Garage, EV Fuel, Bus Stand, Civic & Houses)
  const parkedVehicleAnchors: ParkedVehicleAnchor[] = [
    { x: 20.5, z: 2.2, rotY: Math.PI / 2, type: 'suv', color: 0x1e66b8 },
    { x: 30.5, z: 2.2, rotY: Math.PI / 2, type: 'sedan', color: 0xd94832 },
    { x: 60.0, z: 1.2, rotY: 0, type: 'hatch', color: 0xf4b41a },
    { x: 65.5, z: 1.8, rotY: 0.15, type: 'suv', color: 0xf2f4f6 },
    { x: 21.3, z: 24.5, rotY: Math.PI / 2, type: 'sedan', color: 0x229972 }, // EV charging bay!
    { x: -52.5, z: 19.6, rotY: Math.PI / 2, type: 'hatch', color: 0xc23b68 },
    { x: -75.0, z: 19.6, rotY: Math.PI / 2, type: 'police', color: 0xf2f4f6 },
    { x: -3.2, z: 18.8, rotY: Math.PI / 2, type: 'auto', color: 0x1b7a4f }, // Emerald E-Auto at Bus Stand
    { x: -17.8, z: 19.2, rotY: Math.PI / 2, type: 'auto', color: 0x1f2226 },
    { x: 102.0, z: 18.8, rotY: Math.PI / 2, type: 'van', color: 0x2f85a8 },
    { x: 112.0, z: 1.8, rotY: Math.PI / 2, type: 'suv', color: 0xe66a2e },
    { x: -102.5, z: 26.0, rotY: 0, type: 'sedan', color: 0x6250b8 },
  ];

  // 9. Landmark subtle rings & Active Mission Waypoint Beacon
  const poiMarkers = new Map<string, THREE.Mesh>();
  for (const poi of LANDMARK_POIS) {
    const ringGeo = new THREE.RingGeometry(2.8, 3.45, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(poi.color),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: poi.id === 'chayakada-market' ? 0.2 : 0.42,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(poi.x, groundHeightAt(poi.x, poi.z) + 0.18, poi.z);
    root.add(ring);
    poiMarkers.set(poi.id, ring);
  }

  const missionBeacon = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xe6b85c,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.8, 34, 16, 1, true), beamMat);
  beam.position.y = 17;
  missionBeacon.add(beam);
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 4.4, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xf4c95d, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
  );
  beaconRing.position.y = 0.25;
  missionBeacon.add(beaconRing);
  root.add(missionBeacon);

  // 10. Dynamic Kerala PWD Highway Welcome & Real-km Distance Gantry (repositioned per hub)
  const gantryGroup = new THREE.Group();
  const gantrySteelMat = new THREE.MeshStandardMaterial({ color: 0xc2c8cc, metalness: 0.55, roughness: 0.4 });
  const gantryPostGeo = new THREE.CylinderGeometry(0.18, 0.24, 8.2, 8);
  const postL = new THREE.Mesh(gantryPostGeo, gantrySteelMat);
  postL.position.set(0, 4.1, -6.5);
  const postR = new THREE.Mesh(gantryPostGeo, gantrySteelMat);
  postR.position.set(0, 4.1, 6.5);
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 13.8), gantrySteelMat);
  crossBeam.position.set(0, 7.6, 0);
  gantryGroup.add(postL, postR, crossBeam);

  let currentBoardTex: THREE.CanvasTexture | null = null;
  const boardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.26,
    roughness: 0.42,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 8.8), boardMat);
  boardMesh.position.set(0, 6.4, 0);
  gantryGroup.add(boardMesh);
  gantryGroup.position.set(-1, groundHeightAt(-1, 10), 10);
  root.add(gantryGroup);

  // Classic yellow-and-white Indian NH roadside km milestone stones
  const mileBaseMat = new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.85 });
  const mileTopMat = new THREE.MeshStandardMaterial({ color: 0xe6b83c, roughness: 0.7 });
  const mileSpots: [number, number][] = [
    [-68, 17.5],
    [-46, 17.5],
    [10, 17.5],
    [32, 17.5],
    [62, 17.5],
    [102, 17.5],
  ];
  for (const [mx, mz] of mileSpots) {
    if (isPointOnAnyRoad(mx, mz, 1.35)) continue;
    if (isInsideExclusionBoxes(mx, mz, exclusionBoxes, 0.8)) continue;
    const stone = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.68, 0.28), mileBaseMat);
    base.position.y = 0.34;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.28, 10, 1, false, 0, Math.PI), mileTopMat);
    cap.rotation.x = Math.PI / 2;
    cap.rotation.z = Math.PI / 2;
    cap.position.y = 0.68;
    stone.add(base, cap);
    stone.position.set(mx, groundHeightAt(mx, mz), mz);
    chunkManager.addObject(stone, mx, mz);
  }

  const paintTerrainForBiome = (biomeId: PlaceRecord['biome'], hasSeaCoast = true) => {
    const p = BIOME_VISUAL_PROFILES[biomeId];
    const colorAttr = terrainGeo.attributes.color as THREE.BufferAttribute;
    const c = new THREE.Color();
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const h = posAttr.getY(i);
      if (x < -114) {
        c.setHex(hasSeaCoast ? (h < -0.5 ? 0x9c8b6d : p.beachColor) : p.meadowColor);
      } else if (x > -24 && Math.abs(z - canalCenterZ(x)) < 13 && h < 0.25) {
        c.setHex(p.canalBankColor);
      } else if (h > 14) {
        c.setHex(p.peakColor);
      } else if (h > 3.0) {
        c.setHex(p.hillColor);
      } else if (Math.abs(x - 20) < 42 && Math.abs(z - 10) < 35) {
        c.setHex(p.townEdgeColor);
      } else {
        c.setHex(p.meadowColor);
      }
      colorAttr.setXYZ(i, c.r, c.g, c.b);
    }
    colorAttr.needsUpdate = true;
    waterMat.color.setHex(p.waterColor);
    inlandWestMeadowMat.color.setHex(p.meadowColor);
  };

  // Helper: guarantee Welcome Gantry posts stand STRICTLY outside every road & intersection!
  const placeGantryClearly = (ax: number, az: number, heading: number) => {
    const fwdX = -Math.sin(heading);
    const fwdZ = -Math.cos(heading);
    const tryDistances = [24, 29, 19, 34, 15, 40, -24];
    for (const d of tryDistances) {
      const cx = ax + fwdX * d;
      const cz = az + fwdZ * d;
      const info = queryNearestRoadTangent(cx, cz);
      const nx = -info.tz;
      const nz = info.tx;
      const spanHalf = Math.max(6.4, info.halfWidth + 1.85);
      const lx = info.cx + nx * spanHalf;
      const lz = info.cz + nz * spanHalf;
      const rx = info.cx - nx * spanHalf;
      const rz = info.cz - nz * spanHalf;
      if (isPointOnAnyRoad(lx, lz, 0.9) || isPointOnAnyRoad(rx, rz, 0.9)) continue;
      if (isInsideExclusionBoxes(lx, lz, exclusionBoxes, 0.6) || isInsideExclusionBoxes(rx, rz, exclusionBoxes, 0.6)) continue;
      postL.position.z = -spanHalf;
      postR.position.z = spanHalf;
      crossBeam.scale.z = (spanHalf * 2 + 0.8) / 13.8;
      gantryGroup.visible = true;
      gantryGroup.position.set(info.cx, groundHeightAt(info.cx, info.cz), info.cz);
      gantryGroup.rotation.y = Math.atan2(info.tz, info.tx) + Math.PI / 2;
      return;
    }
    // Fallback: hide rather than ever standing on asphalt!
    gantryGroup.visible = false;
  };

  const setActiveHub = (
    place: PlaceRecord,
    districtName: string,
    neighbors: { name: string; km: number }[],
    options?: HubEnvironmentOptions
  ) => {
    const hasRailway = options?.hasRailway ?? true;
    const hasSeaCoast = options?.hasSeaCoast ?? true;

    paintTerrainForBiome(place.biome, hasSeaCoast);
    biomeLandmarks.setBiome(place.biome);
    foliage.setPalmsVisible(place.biome !== 'highland_ghat');
    railway.group.visible = hasRailway;
    seaCoastGroup.visible = hasSeaCoast;
    inlandWestMeadow.visible = !hasSeaCoast;
    if (hasRailway) {
      railway.setStationName(place.name_en, place.name_ml);
    }

    const gpsText = `${place.lat.toFixed(4)}°N, ${place.lon.toFixed(4)}°E`;
    const elevText = `${place.elevationM}m`;
    const nextTex = tex.makeHighwayBoardTexture(place.name_ml, place.name_en, districtName, gpsText, elevText, neighbors);
    boardMat.map = nextTex;
    boardMat.emissiveMap = nextTex;
    boardMat.needsUpdate = true;
    if (currentBoardTex) {
      currentBoardTex.dispose();
    }
    currentBoardTex = nextTex;

    // Place welcome gantry strictly straddling the road clear of all junctions & buildings
    if (place.spawnAnchor) {
      placeGantryClearly(place.spawnAnchor.x, place.spawnAnchor.z, place.spawnAnchor.heading);
    } else {
      placeGantryClearly(-26, 10, -Math.PI / 2);
    }
  };

  return {
    root,
    waterMesh,
    roadMaterials,
    nightRegistry,
    railway,
    landmarks,
    npcAnchors,
    parkedVehicleAnchors,
    missionBeacon,
    poiMarkers,
    chunkManager,
    setWeatherWetness: (wetness: number) => {
      const w = Math.max(0, Math.min(1, wetness));
      // Smooth monsoon wet asphalt reflection boost (never a flat mirror!)
      asphaltMat.roughness = 0.78 - w * 0.58;
      asphaltMat.metalness = 0.06 + w * 0.22;
      cobbleMat.roughness = 0.82 - w * 0.5;
      cobbleMat.metalness = 0.04 + w * 0.16;
      gravelMat.roughness = 0.94 - w * 0.28;
      sandMat.roughness = 0.72 - w * 0.34;
    },
    setSimpleColorMode: (simple: boolean) => {
      // Crisp simple daylight shading on Lite/Medium avoids heavy bump math on budget mobile GPUs
      asphaltMat.bumpScale = simple ? 0 : 0.04;
      terrainMat.roughness = simple ? 0.96 : 0.92;
      waterMat.metalness = simple ? 0.08 : 0.25;
      waterMat.roughness = simple ? 0.28 : 0.16;
      asphaltMat.needsUpdate = true;
      terrainMat.needsUpdate = true;
      waterMat.needsUpdate = true;
    },
    setActiveHub,
    update: (elapsed: number, dt: number, windStrength = 1.0) => {
      waterMesh.position.y = WATER_LEVEL + Math.sin(elapsed * 1.1) * 0.045;
      for (const sw of surfWaves) {
        const waveCycle = Math.sin(elapsed * 1.25 + sw.phase);
        sw.mesh.position.x = sw.baseX + waveCycle * sw.amp;
        sw.mat.opacity = Math.max(0.18, 0.48 + waveCycle * 0.24);
      }
      foliage.update(elapsed, windStrength);
      landmarks.update(elapsed, dt);
      biomeLandmarks.update(elapsed);
      beaconRing.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.08);
    },
  };
}
