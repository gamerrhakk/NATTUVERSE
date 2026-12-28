import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VehicleSpec, VehicleTune } from '../data/vehicles';
import { VehicleState } from '../physics/vehiclePhysics';
import { VehicleLightingInput, VehicleRig } from './vehicleRig';
import {
  classifyLightNodeName,
  classifyWheelNodeName,
  computeEmergencyStrobePhase,
  computeGlbNormalizeTransform,
  computeTurnSignalActive,
  isFrontWheelByZ,
  LightRole,
  TurnSignalMode,
  VehicleCategory,
  VehicleRarity,
  VehicleSoundProfile,
} from './vehicleRigMath';
import {
  DetectedWheelSpec,
  detectWheelsFromNormalizedPositions,
  filterBakedGeometryIndices,
  WindshieldCutBox,
} from './glbSurgery';
import { buildProperAlloyWheel, pickAlloyStyle } from './wheelBuilder';
import { buildSeatedDriverRig, SeatedDriverRig } from './driverRig';
import type { CharacterId } from '../systems/characterSystem';

export interface DiscoveredGlbVehicle {
  id: string;
  fileName: string;
  url: string;
  displayName: string;
  category: VehicleCategory;
  lengthM: number;
  yawOffsetDeg: number;
  rarity: VehicleRarity;
  roadAllowed: boolean;
  soundProfile: VehicleSoundProfile;
  isPolice: boolean;
  wheelRadiusM: number;
  massKg: number;
  maxSpeedKmh: number;
  engineForceN: number;
  brakeForceN: number;
  byteSize: number;
}

interface RiggedGlbWheel {
  steerPivot: THREE.Group;
  spinPivot: THREE.Group;
  isFront: boolean;
  radiusM: number;
}

interface LightMaterialSlot {
  mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  role: LightRole;
  baseEmissive: THREE.Color;
  baseIntensity: number;
}

export interface GlbVehicleRig extends VehicleRig {
  wheelCount: number;
  detectedLightCount: number;
  supplementalWheels: boolean;
  dispose: () => void;
}

export interface AmbientGlbRig {
  root: THREE.Group;
  wheelCount: number;
  radiusM: number;
  update: (params: {
    x: number;
    y: number;
    z: number;
    heading: number;
    speedMps: number;
    steerAngle: number;
    braking: boolean;
    headlightsOn: boolean;
    turnSignal: TurnSignalMode;
    elapsedSec: number;
    dt: number;
  }) => void;
  dispose: () => void;
}

interface CachedSurgeryResult {
  carvedGeo: THREE.BufferGeometry;
  wheels: DetectedWheelSpec[];
  removedTris: number;
  removedWindshieldTris: number;
}

const loader = new GLTFLoader();
const gltfSceneCache = new Map<string, Promise<THREE.Group>>();
const surgeryCache = new Map<string, CachedSurgeryResult>();
let sharedHeadlightGlowTex: THREE.CanvasTexture | null = null;

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();
const _worldScale = new THREE.Vector3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _normalMat = new THREE.Matrix3();

function getSharedGlowTex(): THREE.CanvasTexture {
  if (sharedHeadlightGlowTex) return sharedHeadlightGlowTex;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const ctx = glowCanvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 118, 4, 64, 58, 58);
  grad.addColorStop(0, 'rgba(255, 246, 206, 0.7)');
  grad.addColorStop(0.5, 'rgba(255, 232, 170, 0.22)');
  grad.addColorStop(1, 'rgba(255, 232, 170, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(glowCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedHeadlightGlowTex = tex;
  return tex;
}

function loadCachedGltfScene(url: string): Promise<THREE.Group> {
  let promise = gltfSceneCache.get(url);
  if (!promise) {
    promise = loader
      .loadAsync(url)
      .then((gltf) => gltf.scene)
      .catch((err) => {
        gltfSceneCache.delete(url);
        throw err;
      });
    gltfSceneCache.set(url, promise);
  }
  return promise;
}

/**
 * Adds a real transparent curved PBR windshield glass pane (with black rubber gasket & wiper)
 * and a clean properly sculpted rear black rexine rain cover + clear rear window + chrome bumper
 * for auto-rickshaw / tuk-tuk GLBs.
 */
function installAutoRickshawGlassAndBackCover(
  bodyGroup: THREE.Group,
  widthM: number,
  lengthM: number,
  heightM: number,
  fileName: string,
  disposableGeos: THREE.BufferGeometry[],
  disposableMats: THREE.Material[]
): void {
  const isThaiTukTuk = /thai|tuk-tuk/i.test(fileName);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8f0ed,
    transparent: true,
    opacity: 0.24,
    roughness: 0.04,
    metalness: 0.08,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x16191d,
    roughness: 0.85,
    metalness: 0.05,
  });
  const rexineMat = new THREE.MeshStandardMaterial({
    color: 0x191d21,
    roughness: 0.82,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2c333a,
    roughness: 0.72,
    metalness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd4dce2,
    roughness: 0.2,
    metalness: 0.9,
  });
  disposableMats.push(glassMat, gasketMat, rexineMat, trimMat, chromeMat);

  // 1. Tapered, bowed transparent PBR front windshield seated FLUSH inside the baked A-pillars
  // Measured directly from auto-rickshaw.glb (L=2.75: bottom y=1.13,z=-1.095; top y=1.73,z=-0.85 => rake 0.388 rad)
  const wsWBottom = isThaiTukTuk ? widthM * 0.62 : 0.84;
  const wsTopRatio = 0.86;
  const wsH = isThaiTukTuk ? heightM * 0.29 : 0.61;
  const wsGeo = new THREE.PlaneGeometry(wsWBottom, wsH, 8, 3);
  const wsPos = wsGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < wsPos.count; i++) {
    const px = wsPos.getX(i);
    const py = wsPos.getY(i);
    const tY = (py + wsH * 0.5) / wsH; // 0 bottom .. 1 top
    const taper = 1 - tY * (1 - wsTopRatio);
    const xTapered = px * taper;
    const nx = xTapered / (wsWBottom * 0.5 * taper);
    wsPos.setX(i, xTapered);
    // Subtle outward bow matching the curved steel bezel
    wsPos.setZ(i, -(1 - nx * nx) * 0.036);
  }
  wsGeo.computeVertexNormals();
  disposableGeos.push(wsGeo);

  const wsGroup = new THREE.Group();
  if (isThaiTukTuk) {
    wsGroup.position.set(0, heightM * 0.72, -lengthM * 0.295);
    wsGroup.rotation.x = 0.36;
  } else {
    wsGroup.position.set(0, 1.43, -0.972);
    wsGroup.rotation.x = 0.388;
  }
  const wsMesh = new THREE.Mesh(wsGeo, glassMat);
  wsGroup.add(wsMesh);

  // Slim tubular rubber weatherstripping gasket closely hugging the tapered windshield rim
  const topW = wsWBottom * wsTopRatio;
  const gasketRadius = 0.015;
  const botTrimGeo = new THREE.CylinderGeometry(gasketRadius, gasketRadius, wsWBottom + 0.01, 8);
  botTrimGeo.rotateZ(Math.PI / 2);
  const topTrimGeo = new THREE.CylinderGeometry(gasketRadius, gasketRadius, topW + 0.01, 8);
  topTrimGeo.rotateZ(Math.PI / 2);
  const sideEdgeLen = Math.hypot(wsH, (wsWBottom - topW) * 0.5);
  const sideTrimGeo = new THREE.CylinderGeometry(gasketRadius, gasketRadius, sideEdgeLen, 8);
  const sideTilt = Math.atan2((wsWBottom - topW) * 0.5, wsH);
  disposableGeos.push(botTrimGeo, topTrimGeo, sideTrimGeo);

  const botTrim = new THREE.Mesh(botTrimGeo, gasketMat);
  botTrim.position.set(0, -wsH * 0.5, -0.008);
  const topTrim = new THREE.Mesh(topTrimGeo, gasketMat);
  topTrim.position.set(0, wsH * 0.5, -0.008);
  const lTrim = new THREE.Mesh(sideTrimGeo, gasketMat);
  lTrim.position.set(-(wsWBottom + topW) * 0.25, 0, -0.004);
  lTrim.rotation.z = -sideTilt;
  const rTrim = new THREE.Mesh(sideTrimGeo, gasketMat);
  rTrim.position.set((wsWBottom + topW) * 0.25, 0, -0.004);
  rTrim.rotation.z = sideTilt;

  // Classic thin center windshield wiper resting flush against the outer glass curve
  const wiperGeo = new THREE.BoxGeometry(0.012, wsH * 0.6, 0.012);
  disposableGeos.push(wiperGeo);
  const wiper = new THREE.Mesh(wiperGeo, gasketMat);
  wiper.position.set(0.05, -0.06, -0.042);
  wiper.rotation.z = -0.32;
  wsGroup.add(botTrim, topTrim, lTrim, rTrim, wiper);
  bodyGroup.add(wsGroup);

  // 2. Softly contoured FLUSH rear black rexine back cover WITH genuine cutout transparent rear window
  // (No sticking-out flat slab wings — hugs the exact baked rear canopy profile y=1.10..1.86!)
  const backW = isThaiTukTuk ? widthM * 0.84 : 1.06;
  const backH = isThaiTukTuk ? heightM * 0.34 : 0.72;
  const backCenterY = isThaiTukTuk ? heightM * 0.73 : 1.48;
  const backZ = isThaiTukTuk ? lengthM * 0.455 : 1.185;
  const cornerR = 0.09;

  const shape = new THREE.Shape();
  const hw = backW * 0.5;
  const hh = backH * 0.5;
  const topHw = hw * 0.94;
  shape.moveTo(-hw + cornerR, -hh);
  shape.lineTo(hw - cornerR, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cornerR);
  shape.lineTo(topHw, hh - cornerR);
  shape.quadraticCurveTo(topHw, hh, topHw - cornerR, hh);
  shape.lineTo(-topHw + cornerR, hh);
  shape.quadraticCurveTo(-topHw, hh, -topHw, hh - cornerR);
  shape.lineTo(-hw, -hh + cornerR);
  shape.quadraticCurveTo(-hw, -hh, -hw + cornerR, -hh);

  // Punch a real see-through rounded horizontal viewing window hole in the rexine curtain!
  const winW = backW * 0.48;
  const winH = backH * 0.38;
  const winCy = 0.05;
  const winR = 0.04;
  const hole = new THREE.Path();
  const whw = winW * 0.5;
  const whh = winH * 0.5;
  hole.moveTo(-whw + winR, winCy - whh);
  hole.lineTo(whw - winR, winCy - whh);
  hole.quadraticCurveTo(whw, winCy - whh, whw, winCy - whh + winR);
  hole.lineTo(whw, winCy + whh - winR);
  hole.quadraticCurveTo(whw, winCy + whh, whw - winR, winCy + whh);
  hole.lineTo(-whw + winR, winCy + whh);
  hole.quadraticCurveTo(-whw, winCy + whh, -whw, winCy + whh - winR);
  hole.lineTo(-whw, winCy - whh + winR);
  hole.quadraticCurveTo(-whw, winCy - whh, -whw + winR, winCy - whh);
  shape.holes.push(hole);

  const curtainGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 8,
  });
  // Gently bend the curtain horizontally so it hugs the rounded rear canopy
  const cPos = curtainGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const nx = Math.min(1, Math.abs(px) / hw);
    cPos.setZ(i, cPos.getZ(i) - nx * nx * 0.042);
  }
  curtainGeo.computeVertexNormals();
  disposableGeos.push(curtainGeo);

  const curtainMesh = new THREE.Mesh(curtainGeo, rexineMat);
  curtainMesh.position.set(0, backCenterY, backZ);
  curtainMesh.castShadow = true;
  curtainMesh.receiveShadow = true;
  bodyGroup.add(curtainMesh);

  // Clear transparent rear vinyl glass sheet sitting inside the punched cutout hole
  const rWinGeo = new THREE.PlaneGeometry(winW + 0.02, winH + 0.02);
  disposableGeos.push(rWinGeo);
  const rWin = new THREE.Mesh(rWinGeo, glassMat);
  rWin.position.set(0, backCenterY + winCy, backZ + 0.012);
  bodyGroup.add(rWin);

  // Slim stitched piping seams along bottom & top edges of the rexine curtain
  const seamBotGeo = new THREE.BoxGeometry(backW * 0.9, 0.02, 0.026);
  const seamTopGeo = new THREE.BoxGeometry(backW * 0.84, 0.02, 0.026);
  disposableGeos.push(seamBotGeo, seamTopGeo);
  const sBot = new THREE.Mesh(seamBotGeo, trimMat);
  sBot.position.set(0, backCenterY - hh + 0.03, backZ + 0.018);
  const sTop = new THREE.Mesh(seamTopGeo, trimMat);
  sTop.position.set(0, backCenterY + hh - 0.03, backZ + 0.016);
  bodyGroup.add(sBot, sTop);

  // Sleek chrome rear guard bumper bar cleanly hugging the lower rear apron
  const bumpGeo = new THREE.CylinderGeometry(0.02, 0.02, Math.min(1.12, widthM * 0.84), 10);
  bumpGeo.rotateZ(Math.PI / 2);
  disposableGeos.push(bumpGeo);
  const bumper = new THREE.Mesh(bumpGeo, chromeMat);
  bumper.position.set(0, 0.37, isThaiTukTuk ? lengthM * 0.48 : 1.295);
  bodyGroup.add(bumper);
}

/**
 * Performs non-destructive runtime geometry surgery on single-mesh GLBs:
 * 1) Detects exact real wheel centers, radii & widths from vertex data.
 * 2) Carves out baked static tire triangles inside exact cylinders (keeping fenders/arches intact!).
 * 3) On auto-rickshaw / tuk-tuk, cuts out both opaque front windshield & rear window opening so you can see right through.
 * Cached per URL so traffic clones reuse the carved geometry instantaneously.
 */
function runSingleMeshSurgery(
  mesh: THREE.Mesh,
  meta: DiscoveredGlbVehicle,
  root: THREE.Group,
  widthM: number,
  lengthM: number,
  heightM: number
): CachedSurgeryResult | null {
  const srcGeo = mesh.geometry;
  if (!srcGeo || !srcGeo.attributes.position || !srcGeo.index) return null;

  const cacheKey = `${meta.url}::${lengthM.toFixed(2)}::${meta.yawOffsetDeg}`;
  const existing = surgeryCache.get(cacheKey);
  if (existing) return existing;

  mesh.updateMatrixWorld(true);
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const toRoot = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
  _normalMat.getNormalMatrix(toRoot);

  const posAttr = srcGeo.attributes.position;
  const normAttr = srcGeo.attributes.normal;
  const count = posAttr.count;
  const normPos = new Float32Array(count * 3);
  const normN = normAttr ? new Float32Array(count * 3) : null;

  for (let i = 0; i < count; i++) {
    _v.fromBufferAttribute(posAttr, i).applyMatrix4(toRoot);
    normPos[i * 3] = _v.x;
    normPos[i * 3 + 1] = _v.y;
    normPos[i * 3 + 2] = _v.z;
    if (normAttr && normN) {
      _n.fromBufferAttribute(normAttr, i).applyMatrix3(_normalMat).normalize();
      normN[i * 3] = _n.x;
      normN[i * 3 + 1] = _n.y;
      normN[i * 3 + 2] = _n.z;
    }
  }

  const detectedWheels = detectWheelsFromNormalizedPositions(
    normPos,
    count,
    meta.category,
    widthM,
    lengthM,
    heightM
  );

  // Carve opaque front windshield + rear viewing window cleanly on auto-rickshaw / tuk-tuk
  const isAuto = meta.category === 'auto';
  const windshieldCut: WindshieldCutBox | null = isAuto
    ? {
        minX: -widthM * 0.325,
        maxX: widthM * 0.325,
        minY: heightM * 0.54,
        maxY: heightM * 0.87,
        minZ: -lengthM * 0.44,
        maxZ: -lengthM * 0.24,
        minAbsNormalZ: 0.34,
      }
    : null;

  const rearWindowCut: WindshieldCutBox | null = isAuto
    ? {
        minX: -0.27,
        maxX: 0.27,
        minY: heightM * 0.65,
        maxY: heightM * 0.83,
        minZ: lengthM * 0.35,
        maxZ: lengthM * 0.5,
        minAbsNormalZ: 0.35,
      }
    : null;

  const idxArray = srcGeo.index.array;
  const cut = filterBakedGeometryIndices(
    idxArray,
    normPos,
    normN,
    detectedWheels.map((w) => ({
      innerX: w.innerX,
      outerX: w.outerX,
      centerY: w.centerY,
      centerZ: w.centerZ,
      radiusM: w.radiusM,
    })),
    windshieldCut,
    rearWindowCut
  );

  const carvedGeo = srcGeo.clone();
  carvedGeo.setIndex(new THREE.BufferAttribute(cut.keptIndices, 1));
  carvedGeo.computeBoundingSphere();

  const res: CachedSurgeryResult = {
    carvedGeo,
    wheels: detectedWheels,
    removedTris: cut.removedTriangles,
    removedWindshieldTris: cut.removedWindshieldTriangles,
  };
  surgeryCache.set(cacheKey, res);
  return res;
}

interface CoreRigInternals {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  riggedWheels: RiggedGlbWheel[];
  wheelPivots: THREE.Group[];
  wheelSpinners: THREE.Group[];
  supplementalWheels: boolean;
  driverRig: SeatedDriverRig | null;
  lightSlots: LightMaterialSlot[];
  headLightMat: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  reverseLightMat: THREE.MeshStandardMaterial;
  leftTurnMat: THREE.MeshStandardMaterial;
  rightTurnMat: THREE.MeshStandardMaterial;
  emRedMat: THREE.MeshStandardMaterial;
  emBlueMat: THREE.MeshStandardMaterial;
  headlightGlow: THREE.Mesh;
  frontBeamLight: THREE.SpotLight | null;
  widthM: number;
  lengthM: number;
  heightM: number;
  isEmergency: boolean;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

async function assembleGlbRigCore(
  meta: DiscoveredGlbVehicle,
  targetLengthM: number,
  shadowTex: THREE.CanvasTexture,
  withSpotLight: boolean,
  withDriver: boolean,
  characterId?: CharacterId
): Promise<CoreRigInternals> {
  const sourceScene = await loadCachedGltfScene(meta.url);
  const sceneRoot = sourceScene.clone(true);

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const orientGroup = new THREE.Group();
  bodyGroup.add(orientGroup);

  sceneRoot.updateMatrixWorld(true);
  _box.setFromObject(sceneRoot);
  if (_box.isEmpty()) {
    throw new Error(`GLB model "${meta.fileName}" contains no visible geometry.`);
  }

  const tf = computeGlbNormalizeTransform(
    {
      minX: _box.min.x,
      maxX: _box.max.x,
      minY: _box.min.y,
      maxY: _box.max.y,
      minZ: _box.min.z,
      maxZ: _box.max.z,
    },
    targetLengthM,
    meta.yawOffsetDeg
  );

  sceneRoot.position.set(tf.offsetX, tf.offsetY, tf.offsetZ);
  orientGroup.add(sceneRoot);
  orientGroup.rotation.y = tf.totalYawRad;
  orientGroup.scale.setScalar(tf.scale);
  root.updateMatrixWorld(true);

  const normalizedBox = new THREE.Box3().setFromObject(orientGroup);
  const widthM = Math.max(0.8, normalizedBox.max.x - normalizedBox.min.x);
  const lengthM = Math.max(1.6, normalizedBox.max.z - normalizedBox.min.z);
  const heightM = Math.max(0.8, normalizedBox.max.y - normalizedBox.min.y);
  const halfW = widthM * 0.5;
  const halfL = lengthM * 0.5;

  const lightSlots: LightMaterialSlot[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const wheelCandidates: THREE.Object3D[] = [];
  const meshes: THREE.Mesh[] = [];

  sceneRoot.traverse((obj) => {
    const parentIsWheel = (() => {
      let p = obj.parent;
      while (p && p !== sceneRoot) {
        if (classifyWheelNodeName(p.name)) return true;
        p = p.parent;
      }
      return false;
    })();
    if (!parentIsWheel && classifyWheelNodeName(obj.name)) {
      let hasMesh = obj instanceof THREE.Mesh;
      if (!hasMesh) {
        obj.traverse((c) => {
          if (c instanceof THREE.Mesh) hasMesh = true;
        });
      }
      if (hasMesh) wheelCandidates.push(obj);
    }

    if (!(obj instanceof THREE.Mesh)) return;
    meshes.push(obj);
    obj.castShadow = withSpotLight;
    obj.receiveShadow = true;

    const meshLocalBox = new THREE.Box3().setFromObject(obj);
    meshLocalBox.getCenter(_center);
    root.worldToLocal(_center);

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const nextMats = mats.map((rawMat) => {
      if (!(rawMat instanceof THREE.MeshStandardMaterial || rawMat instanceof THREE.MeshPhysicalMaterial)) {
        return rawMat;
      }
      const roleFromNode = classifyLightNodeName(obj.name, _center.x);
      const roleFromMat = classifyLightNodeName(rawMat.name, _center.x);
      const role: LightRole = roleFromNode !== 'none' ? roleFromNode : roleFromMat;

      if (role === 'none') {
        rawMat.envMapIntensity = 1.05;
        return rawMat;
      }

      const cloned = rawMat.clone();
      disposableMats.push(cloned);
      cloned.envMapIntensity = 1.0;

      lightSlots.push({
        mat: cloned,
        role,
        baseEmissive: cloned.emissive.clone(),
        baseIntensity: cloned.emissiveIntensity,
      });
      return cloned;
    });

    obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
  });

  // 1) Try native wheel node rigging (e.g. mint-drivable-1920s-roadster-car.glb)
  const wheelEntries: { node: THREE.Object3D; center: THREE.Vector3; radiusM: number }[] = [];
  for (const wNode of wheelCandidates) {
    _box.setFromObject(wNode);
    if (_box.isEmpty()) continue;
    _box.getCenter(_center);
    _box.getSize(_size);
    const radiusM = Math.max(0.18, Math.min(0.85, Math.max(_size.y, _size.z) * 0.5));
    wheelEntries.push({ node: wNode, center: _center.clone(), radiusM });
  }

  let minWheelZ = Infinity;
  let maxWheelZ = -Infinity;
  for (const we of wheelEntries) {
    minWheelZ = Math.min(minWheelZ, we.center.z);
    maxWheelZ = Math.max(maxWheelZ, we.center.z);
  }

  const riggedWheels: RiggedGlbWheel[] = [];
  let supplementalWheels = false;
  for (const we of wheelEntries) {
    we.node.updateMatrixWorld(true);
    we.node.matrixWorld.decompose(_worldPos, _worldQuat, _worldScale);

    const steerPivot = new THREE.Group();
    steerPivot.position.copy(we.center);
    const spinPivot = new THREE.Group();
    steerPivot.add(spinPivot);
    root.add(steerPivot);
    root.updateMatrixWorld(true);
    spinPivot.attach(we.node);

    const isFront = isFrontWheelByZ(we.center.z, minWheelZ, maxWheelZ);
    riggedWheels.push({ steerPivot, spinPivot, isFront, radiusM: we.radiusM });
  }

  const isBike = meta.category === 'bike';
  const isAuto = meta.category === 'auto';
  const isFormula = /formula|f1/i.test(meta.fileName);
  const isVintage = /1920s|1940s/i.test(meta.fileName);
  const isRace = meta.category === 'race';
  const isOpenCabin =
    isAuto ||
    isBike ||
    isFormula ||
    /open-top|golf-cart|roadster/i.test(meta.fileName);

  // 2) Single-mesh surgery: REMOVE baked static tires & mount real sculpted class-matched alloy wheels!
  if (riggedWheels.length === 0 && meshes.length === 1) {
    const surgery = runSingleMeshSurgery(meshes[0], meta, root, widthM, lengthM, heightM);
    if (surgery && surgery.wheels.length > 0) {
      meshes[0].geometry = surgery.carvedGeo;
      // Preserve single-mesh interior look inside carved wheel arches
      const mList = Array.isArray(meshes[0].material) ? meshes[0].material : [meshes[0].material];
      for (const m of mList) {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.side = THREE.DoubleSide;
        }
      }

      const style = pickAlloyStyle(meta.category, meta.fileName);
      for (const wSpec of surgery.wheels) {
        const built = buildProperAlloyWheel(wSpec, style, disposableGeos);
        root.add(built.steerPivot);
        riggedWheels.push({
          steerPivot: built.steerPivot,
          spinPivot: built.spinPivot,
          isFront: wSpec.isFront,
          radiusM: wSpec.radiusM,
        });
      }
      supplementalWheels = true;
    }
  }

  // 3) Auto-Rickshaw / Tuk-Tuk: transparent PBR glass windshield + clean curved black rexine back cover
  if (isAuto) {
    installAutoRickshawGlassAndBackCover(
      bodyGroup,
      widthM,
      lengthM,
      heightM,
      disposableGeos,
      disposableMats
    );
  }

  // 4) Seated driver character (with live steering, body lean, accel/brake pitch & head look!)
  const driverRig =
    withDriver || isOpenCabin
      ? buildSeatedDriverRig({
          category: meta.category,
          fileName: meta.fileName,
          widthM,
          lengthM,
          heightM,
          characterId,
        })
      : null;
  if (driverRig) {
    bodyGroup.add(driverRig.group);
  }

  const wheelPivots = riggedWheels.map((w) => w.steerPivot);
  const wheelSpinners = riggedWheels.map((w) => w.spinPivot);

  // Ground contact shadow
  const shadowGeo = new THREE.PlaneGeometry(widthM * 1.4, lengthM * 1.2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  disposableGeos.push(shadowGeo);
  disposableMats.push(shadowMat);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.022, 0);
  root.add(shadow);

  // 5) Sleek, smoked-glass recessed automotive LED strips & classic round bezels (zero blocky bricks!)
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf2,
    emissive: 0xfff0c4,
    emissiveIntensity: 0.25,
    roughness: 0.08,
    metalness: 0.2,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x420b0a,
    emissive: 0xff1e16,
    emissiveIntensity: 0.12,
    roughness: 0.14,
    metalness: 0.15,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ab,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
    roughness: 0.12,
    metalness: 0.2,
  });
  const leftTurnMat = new THREE.MeshStandardMaterial({
    color: 0x4a3109,
    emissive: 0xff9d00,
    emissiveIntensity: 0.0,
    roughness: 0.18,
  });
  const rightTurnMat = new THREE.MeshStandardMaterial({
    color: 0x4a3109,
    emissive: 0xff9d00,
    emissiveIntensity: 0.0,
    roughness: 0.18,
  });
  const emRedMat = new THREE.MeshStandardMaterial({
    color: 0x8f1414,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.0,
    roughness: 0.14,
  });
  const emBlueMat = new THREE.MeshStandardMaterial({
    color: 0x133c94,
    emissive: 0x2688ff,
    emissiveIntensity: 0.0,
    roughness: 0.14,
  });
  disposableMats.push(
    headLightMat,
    brakeLightMat,
    reverseLightMat,
    leftTurnMat,
    rightTurnMat,
    emRedMat,
    emBlueMat
  );

  // Ultra-slim contoured lens dimensions (tucked flush — never sticking out like bricks!)
  const ledGeo = new THREE.BoxGeometry(Math.min(0.24, widthM * 0.115), 0.044, 0.018);
  const turnGeo = new THREE.BoxGeometry(Math.min(0.11, widthM * 0.055), 0.038, 0.018);
  const revGeo = new THREE.BoxGeometry(Math.min(0.11, widthM * 0.052), 0.03, 0.016);
  const roundLensGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.022, 16);
  roundLensGeo.rotateX(Math.PI / 2);
  const roundSmallGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.018, 12);
  roundSmallGeo.rotateX(Math.PI / 2);
  disposableGeos.push(ledGeo, turnGeo, revGeo, roundLensGeo, roundSmallGeo);

  const rc = new THREE.Raycaster();
  const raycastSurfaceZ = (x: number, y: number, fromFront: boolean): number | null => {
    const startZ = fromFront ? -halfL - 1.2 : halfL + 1.2;
    rc.set(new THREE.Vector3(x, y, startZ), new THREE.Vector3(0, 0, fromFront ? 1 : -1));
    const hits = rc.intersectObject(orientGroup, true);
    if (hits.length === 0) return null;
    // Reject hits way far back inside wheel arches or hollow cabin
    if (Math.abs(hits[0].point.z) < halfL * 0.55) return null;
    return hits[0].point.z + (fromFront ? -0.008 : 0.008);
  };

  const addLens = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    bodyGroup.add(m);
    return m;
  };

  const lampYFront = Math.max(isRace ? 0.32 : 0.46, Math.min(1.04, heightM * (isBike ? 0.56 : 0.36)));
  const lampYRear = Math.max(isRace ? 0.36 : 0.52, Math.min(1.2, heightM * (isBike ? 0.58 : 0.4)));

  if (isFormula) {
    // Authentic single center vertical F1 rear rain/brake LED bar
    const rearZ = raycastSurfaceZ(0, 0.34, false) ?? halfL - 0.1;
    const f1BarGeo = new THREE.BoxGeometry(0.068, 0.135, 0.022);
    disposableGeos.push(f1BarGeo);
    addLens(f1BarGeo, brakeLightMat, 0, 0.34, rearZ);
  } else if (isBike || isAuto) {
    // Classic round center headlamp + compact round rear tail/turn lenses
    const frontZ = raycastSurfaceZ(0, lampYFront, true) ?? -halfL + 0.05;
    addLens(roundLensGeo, headLightMat, 0, lampYFront, frontZ);
    const rX = isAuto ? Math.min(0.42, halfW * 0.62) : Math.min(0.2, halfW * 0.44);
    for (const sx of [-1, 1]) {
      const fTurnZ = raycastSurfaceZ(sx * (isAuto ? 0.3 : 0.2), lampYFront, true);
      if (fTurnZ !== null) addLens(roundSmallGeo, sx < 0 ? leftTurnMat : rightTurnMat, sx * (isAuto ? 0.3 : 0.2), lampYFront, fTurnZ);
      const rZ = raycastSurfaceZ(sx * rX, 0.62, false) ?? halfL - 0.04;
      addLens(roundSmallGeo, sx < 0 ? leftTurnMat : rightTurnMat, sx * rX, 0.62, rZ);
      if (isAuto) {
        addLens(ledGeo, brakeLightMat, sx * (rX * 0.68), 0.62, rZ);
      }
    }
    if (isBike) {
      const rearZ = raycastSurfaceZ(0, lampYRear, false) ?? halfL - 0.05;
      addLens(turnGeo, brakeLightMat, 0, lampYRear, rearZ);
    }
  } else {
    // Modern cars, SUVs, vans, buses, trucks: sleek flush slim LED blades well inside mirror width
    const lampX = Math.max(0.28, halfW * 0.5);
    const turnX = Math.max(0.38, halfW * 0.64);
    const frontLensGeo = isVintage ? roundLensGeo : ledGeo;
    for (const sx of [-1, 1]) {
      const fHeadZ = raycastSurfaceZ(sx * lampX, lampYFront, true);
      if (fHeadZ !== null) addLens(frontLensGeo, headLightMat, sx * lampX, lampYFront, fHeadZ);
      const fTurnZ = raycastSurfaceZ(sx * turnX, lampYFront, true);
      if (fTurnZ !== null) addLens(turnGeo, sx < 0 ? leftTurnMat : rightTurnMat, sx * turnX, lampYFront, fTurnZ);

      const rBrakeZ = raycastSurfaceZ(sx * lampX, lampYRear, false);
      if (rBrakeZ !== null) {
        addLens(isVintage ? roundSmallGeo : ledGeo, brakeLightMat, sx * lampX, lampYRear, rBrakeZ);
        addLens(revGeo, reverseLightMat, sx * (lampX * 0.64), lampYRear - 0.052, rBrakeZ);
      }
      const rTurnZ = raycastSurfaceZ(sx * turnX, lampYRear, false);
      if (rTurnZ !== null) addLens(turnGeo, sx < 0 ? leftTurnMat : rightTurnMat, sx * turnX, lampYRear, rTurnZ);
    }
  }

  // Ultra-slim flush police roof strobe lens strips hugging the baked lightbar (zero floating black box!)
  const isEmergency = meta.isPolice || meta.category === 'emergency';
  if (isEmergency) {
    rc.set(new THREE.Vector3(0, heightM + 1.5, -halfL * 0.05), new THREE.Vector3(0, -1, 0));
    const roofHits = rc.intersectObject(orientGroup, true);
    const roofY = roofHits.length > 0 ? roofHits[0].point.y : heightM;
    const roofZ = roofHits.length > 0 ? roofHits[0].point.z : -halfL * 0.05;
    const strobeGeo = new THREE.BoxGeometry(Math.min(0.36, widthM * 0.19), 0.055, 0.13);
    disposableGeos.push(strobeGeo);
    const redPod = new THREE.Mesh(strobeGeo, emRedMat);
    redPod.position.set(-Math.min(0.22, widthM * 0.12), roofY + 0.02, roofZ);
    bodyGroup.add(redPod);
    const bluePod = new THREE.Mesh(strobeGeo, emBlueMat);
    bluePod.position.set(Math.min(0.22, widthM * 0.12), roofY + 0.02, roofZ);
    bodyGroup.add(bluePod);
  }

  const glowGeo = new THREE.PlaneGeometry(Math.max(3.2, widthM * 2.4), Math.max(9.5, lengthM * 1.9));
  const glowMat = new THREE.MeshBasicMaterial({
    map: getSharedGlowTex(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: withSpotLight ? 0.78 : 0.45,
  });
  disposableGeos.push(glowGeo);
  disposableMats.push(glowMat);
  const headlightGlow = new THREE.Mesh(glowGeo, glowMat);
  headlightGlow.rotation.x = -Math.PI / 2;
  headlightGlow.position.set(0, 0.075, -halfL - Math.max(4.5, lengthM * 0.85));
  headlightGlow.visible = false;
  root.add(headlightGlow);

  let frontBeamLight: THREE.SpotLight | null = null;
  if (withSpotLight) {
    frontBeamLight = new THREE.SpotLight(0xfff0c8, 0, 26, Math.PI / 5, 0.55, 1.4);
    frontBeamLight.position.set(0, lampYFront + 0.15, -halfL - 0.1);
    frontBeamLight.target.position.set(0, 0, -halfL - 12);
    bodyGroup.add(frontBeamLight);
    bodyGroup.add(frontBeamLight.target);
  }

  return {
    root,
    bodyGroup,
    riggedWheels,
    wheelPivots,
    wheelSpinners,
    supplementalWheels,
    driverRig,
    lightSlots,
    headLightMat,
    brakeLightMat,
    reverseLightMat,
    leftTurnMat,
    rightTurnMat,
    emRedMat,
    emBlueMat,
    headlightGlow,
    frontBeamLight,
    widthM,
    lengthM,
    heightM,
    isEmergency,
    disposableGeos,
    disposableMats,
  };
}

function applyLightingToCore(
  core: CoreRigInternals,
  braking: boolean,
  reversing: boolean,
  headlightsOn: boolean,
  turnSignal: TurnSignalMode,
  elapsedSec: number
): void {
  const turn = computeTurnSignalActive(turnSignal, elapsedSec);
  const strobe = computeEmergencyStrobePhase(elapsedSec);

  core.headLightMat.emissiveIntensity = headlightsOn ? 3.2 : 0.18;
  core.brakeLightMat.emissiveIntensity = braking ? 3.8 : headlightsOn ? 1.1 : 0.08;
  core.reverseLightMat.emissiveIntensity = reversing ? 3.0 : 0.0;
  core.leftTurnMat.emissiveIntensity = turn.left ? 3.6 : 0.0;
  core.rightTurnMat.emissiveIntensity = turn.right ? 3.6 : 0.0;
  core.emRedMat.emissiveIntensity = core.isEmergency && strobe.red ? 4.4 : 0.08;
  core.emBlueMat.emissiveIntensity = core.isEmergency && strobe.blue ? 4.4 : 0.08;

  core.headlightGlow.visible = headlightsOn;
  if (core.frontBeamLight) {
    core.frontBeamLight.intensity = headlightsOn ? 14 : 0;
  }

  for (const slot of core.lightSlots) {
    switch (slot.role) {
      case 'headlight':
        slot.mat.emissive.setHex(0xfff0c4);
        slot.mat.emissiveIntensity = headlightsOn ? 3.2 : 0.3;
        break;
      case 'brake':
        slot.mat.emissive.setHex(0xff2218);
        slot.mat.emissiveIntensity = braking ? 3.8 : headlightsOn ? 0.9 : 0.1;
        break;
      case 'tail':
        slot.mat.emissive.setHex(0xff261a);
        slot.mat.emissiveIntensity = braking ? 3.4 : headlightsOn ? 1.3 : 0.15;
        break;
      case 'reverse':
        slot.mat.emissive.setHex(0xffffff);
        slot.mat.emissiveIntensity = reversing ? 3.2 : 0.0;
        break;
      case 'indicator_left':
        slot.mat.emissive.setHex(0xff9a00);
        slot.mat.emissiveIntensity = turn.left ? 3.6 : 0.0;
        break;
      case 'indicator_right':
        slot.mat.emissive.setHex(0xff9a00);
        slot.mat.emissiveIntensity = turn.right ? 3.6 : 0.0;
        break;
      case 'indicator_any':
        slot.mat.emissive.setHex(0xff9a00);
        slot.mat.emissiveIntensity = turn.left || turn.right ? 3.4 : 0.0;
        break;
      case 'emergency_red':
        slot.mat.emissive.setHex(0xff1e1e);
        slot.mat.emissiveIntensity = strobe.red ? 4.4 : 0.1;
        break;
      case 'emergency_blue':
        slot.mat.emissive.setHex(0x2688ff);
        slot.mat.emissiveIntensity = strobe.blue ? 4.4 : 0.1;
        break;
      default:
        slot.mat.emissive.copy(slot.baseEmissive);
        slot.mat.emissiveIntensity = slot.baseIntensity;
    }
  }
}

/**
 * Loads a player-drivable .glb vehicle with carved & replaced sculpted alloy wheels,
 * sleek recessed LED lights, transparent auto-rickshaw glass & back cover, and animated seated driver.
 */
export async function buildGlbVehicleRig(
  meta: DiscoveredGlbVehicle,
  spec: VehicleSpec,
  tune: VehicleTune,
  shadowTex: THREE.CanvasTexture,
  characterId?: CharacterId
): Promise<GlbVehicleRig> {
  const core = await assembleGlbRigCore(meta, meta.lengthM || spec.lengthM, shadowTex, true, true, characterId);

  const lipSpoiler = new THREE.Mesh();
  lipSpoiler.visible = false;
  const gtWing = new THREE.Group();
  gtWing.visible = false;

  let prevSpinAngle = 0;

  const applyTune = (t: VehicleTune) => {
    const lift = t.suspension === 'high_clearance' ? 0.1 : t.suspension === 'sport' ? -0.04 : 0;
    core.bodyGroup.userData.lift = lift;
  };
  applyTune(tune);

  const updateFromState = (
    state: VehicleState,
    braking: boolean,
    headlightsOn: boolean,
    lighting?: VehicleLightingInput
  ) => {
    core.root.position.set(state.x, state.y, state.z);
    core.root.rotation.set(0, state.heading, 0);
    const lift = (core.bodyGroup.userData.lift as number) ?? 0;
    core.bodyGroup.position.y = lift;
    core.bodyGroup.rotation.set(state.pitch * 0.72, 0, -state.roll * 0.9);

    const reversing = lighting?.reversing ?? state.gear < 0;
    const elapsedSec = lighting?.elapsedSec ?? performance.now() * 0.001;
    applyLightingToCore(core, braking, reversing, headlightsOn, lighting?.turnSignal ?? 'off', elapsedSec);

    const steer = state.wheels[0]?.steerAngle ?? 0;
    const rawSpin = state.wheels[0]?.spinAngle ?? 0;
    const deltaSpin = rawSpin - prevSpinAngle;
    prevSpinAngle = rawSpin;
    const refRadius = Math.max(0.18, spec.wheelRadiusM);

    for (const w of core.riggedWheels) {
      if (w.isFront) w.steerPivot.rotation.y = steer;
      const ratio = refRadius / Math.max(0.18, w.radiusM);
      w.spinPivot.rotation.x -= deltaSpin * ratio;
    }

    if (core.driverRig) {
      core.driverRig.update({
        steerAngle: steer,
        accelPitch: state.pitch,
        speedKmh: state.speedKmh,
        elapsedSec,
        characterId: lighting?.characterId as CharacterId | undefined,
      });
    }
  };

  return {
    root: core.root,
    bodyGroup: core.bodyGroup,
    paintMaterials: [],
    rimMaterials: [],
    brakeLightMat: core.brakeLightMat,
    headLightMat: core.headLightMat,
    lipSpoiler,
    gtWing,
    wheelPivots: core.wheelPivots,
    wheelSpinners: core.wheelSpinners,
    headlightGlow: core.headlightGlow,
    wheelCount: core.riggedWheels.length,
    detectedLightCount: core.lightSlots.length,
    supplementalWheels: core.supplementalWheels,
    applyTune,
    updateFromState,
    dispose: () => {
      core.driverRig?.dispose();
      for (const g of core.disposableGeos) g.dispose();
      for (const m of core.disposableMats) m.dispose();
    },
  };
}

/**
 * Loads a lightweight AI traffic / track race-car GLB rig sharing the exact carved geometry,
 * proper alloy wheels, sleek recessed lights, auto-rickshaw glass, and open-cabin driver.
 */
export async function buildAmbientGlbVehicleRig(
  meta: DiscoveredGlbVehicle,
  shadowTex: THREE.CanvasTexture
): Promise<AmbientGlbRig> {
  const core = await assembleGlbRigCore(meta, meta.lengthM, shadowTex, false, false);
  const radiusM = Math.max(0.95, Math.min(3.4, meta.lengthM * 0.34));

  return {
    root: core.root,
    wheelCount: core.riggedWheels.length,
    radiusM,
    update: ({ x, y, z, heading, speedMps, steerAngle, braking, headlightsOn, turnSignal, elapsedSec, dt }) => {
      core.root.position.set(x, y, z);
      core.root.rotation.set(0, heading, 0);

      applyLightingToCore(core, braking, false, headlightsOn, turnSignal, elapsedSec);

      const distStep = speedMps * dt;
      for (const w of core.riggedWheels) {
        if (w.isFront) w.steerPivot.rotation.y = steerAngle;
        w.spinPivot.rotation.x -= distStep / Math.max(0.18, w.radiusM);
      }

      if (core.driverRig) {
        core.driverRig.update({
          steerAngle,
          accelPitch: braking ? 0.08 : 0,
          speedKmh: speedMps * 3.6,
          elapsedSec,
        });
      }
    },
    dispose: () => {
      core.driverRig?.dispose();
      for (const g of core.disposableGeos) g.dispose();
      for (const m of core.disposableMats) m.dispose();
    },
  };
}
