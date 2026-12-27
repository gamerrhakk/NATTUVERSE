import { BuildingAabb } from '../world/realTileGeometry';

export type BoxObstacle = BuildingAabb & { kind?: 'building' };

export interface CircleObstacle {
  x: number;
  z: number;
  r: number;
  vx?: number;
  vz?: number;
  kind?: 'tree' | 'vehicle' | 'train';
}

export type CollisionHitType = 'building' | 'tree' | 'vehicle' | 'train' | 'border' | 'barrier';

export interface CollisionResolution {
  blocked: boolean;
  pushX: number;
  pushZ: number;
  normalX: number;
  normalZ: number;
  hitType?: CollisionHitType;
  penetration: number;
}

export interface SlideVelocityResult {
  vx: number;
  vz: number;
  impactSpeed: number;
}

/**
 * Resolves a circle (vehicle footprint) against an axis-aligned bounding box (house/building).
 * Always returns the shortest outward push vector and unit normal so vehicles slide cleanly
 * along building facades instead of sticking or tunneling.
 */
export function resolveCircleVsAabb(
  cx: number,
  cz: number,
  radius: number,
  box: BuildingAabb,
  pad = 0
): CollisionResolution | null {
  const minX = box.minX - pad;
  const maxX = box.maxX + pad;
  const minZ = box.minZ - pad;
  const maxZ = box.maxZ + pad;

  const closestX = Math.max(minX, Math.min(maxX, cx));
  const closestZ = Math.max(minZ, Math.min(maxZ, cz));
  const dx = cx - closestX;
  const dz = cz - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) return null;

  // Circle center is outside the box but overlapping by radius
  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const nz = dz / dist;
    const penetration = radius - dist;
    return {
      blocked: true,
      pushX: cx + nx * penetration,
      pushZ: cz + nz * penetration,
      normalX: nx,
      normalZ: nz,
      hitType: 'building',
      penetration,
    };
  }

  // Circle center is directly inside the box — push out through the nearest face
  const dLeft = cx - minX;
  const dRight = maxX - cx;
  const dTop = cz - minZ;
  const dBottom = maxZ - cz;
  const minEdge = Math.min(dLeft, dRight, dTop, dBottom);

  if (minEdge === dLeft) {
    return { blocked: true, pushX: minX - radius, pushZ: cz, normalX: -1, normalZ: 0, hitType: 'building', penetration: dLeft + radius };
  }
  if (minEdge === dRight) {
    return { blocked: true, pushX: maxX + radius, pushZ: cz, normalX: 1, normalZ: 0, hitType: 'building', penetration: dRight + radius };
  }
  if (minEdge === dTop) {
    return { blocked: true, pushX: cx, pushZ: minZ - radius, normalX: 0, normalZ: -1, hitType: 'building', penetration: dTop + radius };
  }
  return { blocked: true, pushX: cx, pushZ: maxZ + radius, normalX: 0, normalZ: 1, hitType: 'building', penetration: dBottom + radius };
}

/**
 * Resolves a circle (player vehicle) against a circular obstacle (tree trunk, traffic vehicle, train car).
 */
export function resolveCircleVsCircle(
  cx: number,
  cz: number,
  radius: number,
  obs: CircleObstacle,
  fallbackDx = 0,
  fallbackDz = -1
): CollisionResolution | null {
  const sumR = radius + obs.r;
  const dx = cx - obs.x;
  const dz = cz - obs.z;
  const distSq = dx * dx + dz * dz;

  if (distSq >= sumR * sumR) return null;

  let nx: number;
  let nz: number;
  let dist: number;
  if (distSq > 1e-8) {
    dist = Math.sqrt(distSq);
    nx = dx / dist;
    nz = dz / dist;
  } else {
    const fl = Math.hypot(fallbackDx, fallbackDz) || 1;
    nx = -fallbackDx / fl;
    nz = -fallbackDz / fl;
    dist = 0;
  }

  const penetration = sumR - dist;
  return {
    blocked: true,
    pushX: cx + nx * penetration,
    pushZ: cz + nz * penetration,
    normalX: nx,
    normalZ: nz,
    hitType: obs.kind ?? 'vehicle',
    penetration,
  };
}

/**
 * Resolves the player vehicle circle against real-world tile bounds, building AABBs,
 * tree trunks, and live traffic/train obstacles. Uses 2 relaxation passes so corner
 * contacts between two adjacent houses or a house + tree stay clean and non-jittery.
 */
export function resolveVehicleCollisions(
  nextX: number,
  nextZ: number,
  prevX: number,
  prevZ: number,
  vehicleRadius: number,
  buildings: BuildingAabb[],
  trees: CircleObstacle[],
  vehicles: CircleObstacle[],
  boundsHalfW?: number,
  boundsHalfH?: number
): CollisionResolution {
  let x = nextX;
  let z = nextZ;
  let bestHit: CollisionResolution | null = null;
  const moveDx = nextX - prevX;
  const moveDz = nextZ - prevZ;

  const recordHit = (hit: CollisionResolution) => {
    x = hit.pushX;
    z = hit.pushZ;
    if (!bestHit || hit.penetration >= bestHit.penetration) {
      bestHit = { ...hit };
    }
  };

  for (let pass = 0; pass < 2; pass++) {
    // 1. Tile perimeter bounds
    if (boundsHalfW !== undefined && boundsHalfH !== undefined) {
      const limX = boundsHalfW - Math.max(2.5, vehicleRadius + 1.5);
      const limZ = boundsHalfH - Math.max(2.5, vehicleRadius + 1.5);
      if (x < -limX) {
        recordHit({ blocked: true, pushX: -limX, pushZ: z, normalX: 1, normalZ: 0, hitType: 'border', penetration: -limX - x });
      } else if (x > limX) {
        recordHit({ blocked: true, pushX: limX, pushZ: z, normalX: -1, normalZ: 0, hitType: 'border', penetration: x - limX });
      }
      if (z < -limZ) {
        recordHit({ blocked: true, pushX: x, pushZ: -limZ, normalX: 0, normalZ: 1, hitType: 'border', penetration: -limZ - z });
      } else if (z > limZ) {
        recordHit({ blocked: true, pushX: x, pushZ: limZ, normalX: 0, normalZ: -1, hitType: 'border', penetration: z - limZ });
      }
    }

    // 2. Real OSM buildings & houses (fast AABB reject first)
    const searchR = vehicleRadius + 2.0;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (x + searchR < b.minX || x - searchR > b.maxX || z + searchR < b.minZ || z - searchR > b.maxZ) {
        continue;
      }
      const hit = resolveCircleVsAabb(x, z, vehicleRadius, b, 0.05);
      if (hit) recordHit(hit);
    }

    // 3. Trees (trunk collision radius)
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (Math.abs(x - t.x) > vehicleRadius + t.r + 0.5 || Math.abs(z - t.z) > vehicleRadius + t.r + 0.5) {
        continue;
      }
      const hit = resolveCircleVsCircle(x, z, vehicleRadius, { ...t, kind: 'tree' }, moveDx, moveDz);
      if (hit) recordHit(hit);
    }

    // 4. Live traffic vehicles & trains
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (Math.abs(x - v.x) > vehicleRadius + v.r + 0.5 || Math.abs(z - v.z) > vehicleRadius + v.r + 0.5) {
        continue;
      }
      const hit = resolveCircleVsCircle(x, z, vehicleRadius, { ...v, kind: v.kind ?? 'vehicle' }, moveDx, moveDz);
      if (hit) recordHit(hit);
    }
  }

  if (!bestHit) {
    return {
      blocked: false,
      pushX: nextX,
      pushZ: nextZ,
      normalX: 0,
      normalZ: 0,
      penetration: 0,
    };
  }

  return {
    ...(bestHit as CollisionResolution),
    pushX: x,
    pushZ: z,
  };
}

/**
 * Projects velocity onto the collision tangent plane so a vehicle glides cleanly along
 * building walls, curbs, or side-swiped cars with realistic bounce and friction.
 */
export function computeSlideVelocity(
  vx: number,
  vz: number,
  normalX: number,
  normalZ: number,
  restitution = 0.22,
  tangentDamping = 0.88
): SlideVelocityResult {
  const nLen = Math.hypot(normalX, normalZ);
  if (nLen < 1e-6) {
    return { vx: vx * 0.5, vz: vz * 0.5, impactSpeed: Math.hypot(vx, vz) };
  }
  const nx = normalX / nLen;
  const nz = normalZ / nLen;
  const vn = vx * nx + vz * nz;

  if (vn >= 0) {
    // Already moving away from the contact surface
    return { vx, vz, impactSpeed: 0 };
  }

  const impactSpeed = -vn;
  const tx = vx - vn * nx;
  const tz = vz - vn * nz;
  // Slightly softer bounce at low grazing speeds so parallel wall slides feel butter-smooth
  const effRest = impactSpeed < 1.8 ? 0.04 : restitution;
  const outVx = tx * tangentDamping - vn * effRest * nx;
  const outVz = tz * tangentDamping - vn * effRest * nz;

  return { vx: outVx, vz: outVz, impactSpeed };
}
