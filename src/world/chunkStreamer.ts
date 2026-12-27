// Car-Centered Spatial Chunk Streaming Manager
// Reuses the shared floating-origin chunk grid math from chunkGrid.ts so the
// playable pilot corridor and future real-world PMTiles/GLB chunks speak the exact same IDs.

import * as THREE from 'three';
import {
  ChunkGridSizeM,
  ChunkKey,
  getActiveChunkRing,
  getPrefetchChunkIds,
  localMetersToChunk,
} from './chunkGrid';

export type ChunkState = 'active' | 'prefetched' | 'culled';

export interface ChunkStreamStats {
  currentChunkId: string;
  gridSizeM: ChunkGridSizeM;
  radiusChunks: number;
  activeChunks: number;
  prefetchedChunks: number;
  culledChunks: number;
  totalChunks: number;
}

export interface ChunkVisibilityPlan {
  center: ChunkKey;
  activeSet: Set<string>;
  prefetchSet: Set<string>;
  states: Map<string, ChunkState>;
  stats: ChunkStreamStats;
}

/** Pure planner decoupled from Three.js for fast deterministic unit testing */
export function computeChunkVisibility(
  registeredIds: string[],
  playerX: number,
  playerZ: number,
  velX: number,
  velZ: number,
  radiusChunks: number,
  gridSizeM: ChunkGridSizeM = 128
): ChunkVisibilityPlan {
  const center = localMetersToChunk({ x: playerX, z: playerZ }, gridSizeM);
  const activeRing = getActiveChunkRing(center, radiusChunks);
  const activeSet = new Set(activeRing.map((k) => k.chunkId));
  const prefetchIds = getPrefetchChunkIds(center, radiusChunks, velX, velZ);
  const prefetchSet = new Set(prefetchIds);

  const states = new Map<string, ChunkState>();
  let activeChunks = 0;
  let prefetchedChunks = 0;
  let culledChunks = 0;

  for (const id of registeredIds) {
    if (activeSet.has(id)) {
      states.set(id, 'active');
      activeChunks++;
    } else if (prefetchSet.has(id)) {
      states.set(id, 'prefetched');
      prefetchedChunks++;
    } else {
      states.set(id, 'culled');
      culledChunks++;
    }
  }

  return {
    center,
    activeSet,
    prefetchSet,
    states,
    stats: {
      currentChunkId: center.chunkId,
      gridSizeM,
      radiusChunks,
      activeChunks,
      prefetchedChunks,
      culledChunks,
      totalChunks: registeredIds.length,
    },
  };
}

/** Three.js scene bucket wrapper toggling distant chunk groups out of render work */
export class SpatialChunkManager {
  public readonly root = new THREE.Group();
  public readonly gridSizeM: ChunkGridSizeM;
  private readonly buckets = new Map<string, THREE.Group>();
  private registeredIds: string[] = [];
  private lastSignature = '';
  private stats: ChunkStreamStats;

  constructor(gridSizeM: ChunkGridSizeM = 128) {
    this.gridSizeM = gridSizeM;
    this.stats = {
      currentChunkId: localMetersToChunk({ x: 0, z: 0 }, gridSizeM).chunkId,
      gridSizeM,
      radiusChunks: 1,
      activeChunks: 0,
      prefetchedChunks: 0,
      culledChunks: 0,
      totalChunks: 0,
    };
  }

  public addObject(obj: THREE.Object3D, worldX: number, worldZ: number): string {
    const key = localMetersToChunk({ x: worldX, z: worldZ }, this.gridSizeM);
    let bucket = this.buckets.get(key.chunkId);
    if (!bucket) {
      bucket = new THREE.Group();
      bucket.name = key.chunkId;
      this.buckets.set(key.chunkId, bucket);
      this.registeredIds.push(key.chunkId);
      this.root.add(bucket);
      this.lastSignature = '';
    }
    bucket.add(obj);
    return key.chunkId;
  }

  public update(playerX: number, playerZ: number, velX: number, velZ: number, radiusChunks: number): ChunkStreamStats {
    const center = localMetersToChunk({ x: playerX, z: playerZ }, this.gridSizeM);
    const speed = Math.hypot(velX, velZ);
    const dirX = speed >= 1.5 ? Math.sign(Math.abs(velX / speed) >= 0.35 ? velX : 0) : 0;
    const dirZ = speed >= 1.5 ? Math.sign(Math.abs(velZ / speed) >= 0.35 ? velZ : 0) : 0;
    const sig = `${center.chunkId}|${radiusChunks}|${dirX}|${dirZ}|${this.registeredIds.length}`;

    if (sig === this.lastSignature) {
      return this.stats;
    }
    this.lastSignature = sig;

    const plan = computeChunkVisibility(
      this.registeredIds,
      playerX,
      playerZ,
      velX,
      velZ,
      radiusChunks,
      this.gridSizeM
    );

    for (const [id, state] of plan.states) {
      const bucket = this.buckets.get(id);
      if (bucket) {
        bucket.visible = state !== 'culled';
      }
    }

    this.stats = plan.stats;
    return this.stats;
  }

  public getStats(): ChunkStreamStats {
    return this.stats;
  }
}
