// Optional glTF 2.0 / GLB Override Loader Scaffold for NATTUVERSE: Kerala
// Keeps runtime 100% zero-404 by falling back to procedural buildEcosystemVehicleMesh()
// when no local .glb override exists under /public/models/vehicles/<id>.glb.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EcosystemVehicleSpec, QualityTier } from '../data/vehicleEcosystem';
import { buildEcosystemVehicleMesh } from './vehicleFactory';

const glbCache = new Map<string, THREE.Group>();
const loader = new GLTFLoader();

/** Normalizes any imported GLB mesh to bottom-center origin, matching target lengthM. */
export function normalizeGlbPivot(model: THREE.Group, targetLengthM: number): THREE.Group {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxHoriz = Math.max(0.01, size.z, size.x);
  const scale = targetLengthM / maxHoriz;
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  const wrapper = new THREE.Group();
  wrapper.add(model);
  return wrapper;
}

/**
 * Loads an optional local GLB override if configured in glbUrl.
 * Falls back immediately to the procedural rig on missing URL or load failure.
 */
export async function loadVehicleWithFallback(
  spec: EcosystemVehicleSpec,
  quality: QualityTier = 'balanced',
  glbUrl?: string
): Promise<THREE.Group> {
  if (!glbUrl) {
    return buildEcosystemVehicleMesh(spec, quality);
  }
  const cached = glbCache.get(glbUrl);
  if (cached) {
    return cached.clone(true);
  }
  try {
    const gltf = await loader.loadAsync(glbUrl);
    const normalized = normalizeGlbPivot(gltf.scene, spec.lengthM);
    glbCache.set(glbUrl, normalized);
    return normalized.clone(true);
  } catch {
    return buildEcosystemVehicleMesh(spec, quality);
  }
}
