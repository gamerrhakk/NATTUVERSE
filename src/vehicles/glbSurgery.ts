// Pure geometry surgery helpers: exact wheel cluster detection from vertex positions
// and non-destructive triangle removal for baked tires & auto-rickshaw windshield glass.
// Zero Three.js or DOM dependencies so every function is unit-tested via node:test.

import type { VehicleCategory } from './vehicleRigMath';

export interface DetectedWheelSpec {
  centerX: number;
  innerX: number;
  outerX: number;
  centerY: number;
  centerZ: number;
  radiusM: number;
  widthM: number;
  isFront: boolean;
  isCenter: boolean;
  side: 'left' | 'right' | 'center';
}

export interface WheelCutCylinder {
  innerX: number;
  outerX: number;
  centerY: number;
  centerZ: number;
  radiusM: number;
}

export interface WindshieldCutBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  minAbsNormalZ: number;
}

/**
 * Detects real wheel positions, exact tire radii, and tire widths directly from
 * normalized vehicle-space vertex coordinates (front = -Z, ground = Y=0, meters).
 */
export function detectWheelsFromNormalizedPositions(
  positions: ArrayLike<number>,
  vertexCount: number,
  category: VehicleCategory,
  widthM: number,
  lengthM: number,
  heightM: number
): DetectedWheelSpec[] {
  const isBike = category === 'bike';
  const isAuto = category === 'auto';
  const isBus = category === 'bus';
  const isTruck = category === 'truck';
  const isRace = category === 'race';
  const isSuv = category === 'suv';
  const isHatch = category === 'hatch';

  // Tight real-world tire radius band per class (meters) so surgery never bites into fenders/doors
  const rMin = isAuto ? 0.21 : isBike ? 0.28 : isBus || (isTruck && lengthM > 6.5) ? 0.46 : isSuv ? 0.36 : isRace ? 0.33 : isHatch ? 0.29 : 0.31;
  const rMax = isAuto
    ? 0.24
    : isBike
      ? 0.34
      : isBus || (isTruck && lengthM > 6.5)
        ? 0.52
        : isSuv
          ? 0.41
          : isHatch
            ? 0.32
            : isRace
              ? 0.36
              : 0.35;
  const maxGroundY = rMin * 0.38; // slice right near road contact (ignores low side skirts!)

  // Helper: find contiguous Z clusters from ground-contact points in a given X predicate
  const findZClusters = (
    xPred: (x: number) => boolean,
    expectedMinGapM: number,
    minCount: number,
    zPred?: (z: number) => boolean
  ): { zMin: number; zMax: number; zCenter: number; count: number }[] => {
    const binSize = Math.max(0.06, lengthM / 80);
    const numBins = Math.max(16, Math.ceil(lengthM / binSize));
    const bins = new Int32Array(numBins);
    const halfL = lengthM * 0.5;

    for (let i = 0; i < vertexCount; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      if (y > maxGroundY || y < -0.05) continue;
      if (!xPred(x)) continue;
      if (zPred && !zPred(z)) continue;
      const bi = Math.max(0, Math.min(numBins - 1, Math.floor((z + halfL) / binSize)));
      bins[bi]++;
    }

    const rawPeak = Math.max(...bins);
    if (rawPeak < minCount) return [];
    const thresh = Math.max(minCount, Math.floor(rawPeak * 0.32));

    const clusters: { zMin: number; zMax: number; zCenter: number; count: number }[] = [];
    let inRun = false;
    let start = 0;
    let runSum = 0;
    let runWSum = 0;

    for (let i = 0; i <= numBins; i++) {
      const active = i < numBins && bins[i] >= thresh;
      if (active && !inRun) {
        inRun = true;
        start = i;
        runSum = 0;
        runWSum = 0;
      }
      if (active) {
        const zc = -halfL + (i + 0.5) * binSize;
        runSum += bins[i];
        runWSum += bins[i] * zc;
      } else if (inRun) {
        inRun = false;
        const zMin = -halfL + start * binSize;
        const zMax = -halfL + i * binSize;
        const zCenter = runSum > 0 ? runWSum / runSum : (zMin + zMax) * 0.5;
        clusters.push({ zMin, zMax, zCenter, count: runSum });
      }
    }

    // Merge clusters whose centers are closer than expectedMinGapM
    const merged: typeof clusters = [];
    for (const c of clusters) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(c.zCenter - prev.zCenter) < expectedMinGapM) {
        const tot = prev.count + c.count;
        prev.zCenter = (prev.zCenter * prev.count + c.zCenter * c.count) / tot;
        prev.zMin = Math.min(prev.zMin, c.zMin);
        prev.zMax = Math.max(prev.zMax, c.zMax);
        prev.count = tot;
      } else {
        merged.push({ ...c });
      }
    }
    return merged;
  };

  // Refine exact radius & lateral width around a detected (side, zCenter) wheel
  const refineWheel = (
    zCenter: number,
    side: 'left' | 'right' | 'center'
  ): DetectedWheelSpec => {
    const zHalfWin = Math.max(rMax * 1.1, 0.45);
    const xInnerLimit = side === 'center' ? 0 : widthM * (isRace ? 0.28 : 0.22);
    const sampleXs: number[] = [];
    let bestLowY = Infinity;
    let zMinTight = Infinity;
    let zMaxTight = -Infinity;

    for (let i = 0; i < vertexCount; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      if (y < -0.05 || y > rMax * 1.9) continue;
      if (Math.abs(z - zCenter) > zHalfWin) continue;
      if (side === 'left' && x > -xInnerLimit) continue;
      if (side === 'right' && x < xInnerLimit) continue;
      if (side === 'center' && Math.abs(x) > Math.max(0.2, widthM * 0.32)) continue;

      if (y < rMax * 0.5) {
        sampleXs.push(Math.abs(x));
        if (y < bestLowY) bestLowY = y;
        if (z < zMinTight) zMinTight = z;
        if (z > zMaxTight) zMaxTight = z;
      }
    }

    sampleXs.sort((a, b) => a - b);
    const pLow = sampleXs.length > 4 ? sampleXs[Math.floor(sampleXs.length * 0.14)] : widthM * 0.32;
    const pHigh = sampleXs.length > 4 ? sampleXs[Math.floor(sampleXs.length * 0.94)] : widthM * 0.46;

    const minY = Number.isFinite(bestLowY) ? Math.max(0, bestLowY) : 0;
    const rawRFromZ = zMaxTight > zMinTight ? (zMaxTight - zMinTight) * 0.48 : (rMin + rMax) * 0.5;
    const radiusM = Math.max(rMin, Math.min(rMax, Math.min(rawRFromZ, heightM * 0.32)));

    const maxClassW = isRace ? 0.36 : isBus || isTruck ? 0.34 : isAuto ? 0.15 : isBike ? 0.14 : 0.25;
    const minClassW = isBike ? 0.11 : isAuto ? 0.13 : isRace ? 0.26 : 0.18;
    const rawW = side === 'center' ? (isBike ? 0.12 : 0.14) : pHigh - pLow;
    const widthWheel = Math.max(minClassW, Math.min(maxClassW, rawW));

    const outerAbsX = side === 'center' ? widthWheel * 0.5 : Math.min(widthM * 0.49, Math.max(pHigh, widthWheel + 0.12));
    const innerAbsX = side === 'center' ? -widthWheel * 0.5 : Math.max(0.14, outerAbsX - widthWheel);

    const centerX = side === 'center' ? 0 : (side === 'left' ? -1 : 1) * ((innerAbsX + outerAbsX) * 0.5);
    const innerX = side === 'center' ? -widthWheel * 0.5 : side === 'left' ? -outerAbsX : innerAbsX;
    const outerX = side === 'center' ? widthWheel * 0.5 : side === 'left' ? -innerAbsX : outerAbsX;

    return {
      centerX,
      innerX,
      outerX,
      centerY: minY + radiusM,
      centerZ: zCenter,
      radiusM,
      widthM: widthWheel,
      isFront: zCenter < 0,
      isCenter: side === 'center',
      side,
    };
  };

  if (isBike) {
    const zClusters = findZClusters((x) => Math.abs(x) < Math.max(0.24, widthM * 0.36), lengthM * 0.42, 4);
    const frontZ = zClusters.find((c) => c.zCenter < 0)?.zCenter ?? -lengthM * 0.33;
    const rearZ = zClusters.find((c) => c.zCenter > 0)?.zCenter ?? lengthM * 0.33;
    const f = refineWheel(frontZ, 'center');
    const r = refineWheel(rearZ, 'center');
    f.isFront = true;
    r.isFront = false;
    return [f, r];
  }

  if (isAuto) {
    const fClusters = findZClusters((x) => Math.abs(x) < 0.2, lengthM * 0.4, 6);
    const frontZ = fClusters.find((c) => c.zCenter < -0.2)?.zCenter ?? -lengthM * 0.35;
    const rClusters = findZClusters((x) => Math.abs(x) > 0.28, lengthM * 0.35, 6);
    const rearZ = rClusters.find((c) => c.zCenter > 0.2)?.zCenter ?? lengthM * 0.33;
    const fw = refineWheel(frontZ, 'center');
    const rl = refineWheel(rearZ, 'left');
    const rr = refineWheel(rearZ, 'right');
    fw.isFront = true;
    rl.isFront = false;
    rr.isFront = false;
    return [fw, rl, rr];
  }

  // Standard 4-wheel, F1 open-wheel & heavy multi-axle vehicles
  const xTrackThresh = isRace ? widthM * 0.34 : widthM * 0.26;
  const minGap = isBus || (isTruck && lengthM > 7) ? 1.5 : lengthM * 0.38;
  const frontClusters = isRace
    ? findZClusters((x) => Math.abs(x) > xTrackThresh, 0.5, 4, (z) => z < -lengthM * 0.2)
    : [];
  const rearClusters = isRace
    ? findZClusters((x) => Math.abs(x) > xTrackThresh, 0.5, 4, (z) => z > lengthM * 0.18)
    : [];
  const sideClusters = isRace
    ? []
    : findZClusters((x) => Math.abs(x) > xTrackThresh, minGap, 8);

  let axleZs: number[] = [];
  if (isRace) {
    const fz = frontClusters.length > 0 ? frontClusters[0].zCenter : -lengthM * 0.32;
    const rz = rearClusters.length > 0 ? rearClusters[rearClusters.length - 1].zCenter : lengthM * 0.33;
    axleZs = [fz, rz];
  } else if (sideClusters.length >= 2) {
    const frontMost = sideClusters[0];
    const rearMost = sideClusters[sideClusters.length - 1];
    if (isTruck && lengthM > 8.5 && sideClusters.length >= 3) {
      axleZs = sideClusters
        .filter((c) => c.count >= frontMost.count * 0.25)
        .slice(0, 4)
        .map((c) => c.zCenter);
    } else {
      axleZs = [frontMost.zCenter, rearMost.zCenter];
    }
  } else {
    axleZs = [-lengthM * 0.3, lengthM * 0.3];
  }

  const frontZThreshold = Math.min(...axleZs) + Math.max(0.25, (Math.max(...axleZs) - Math.min(...axleZs)) * 0.35);
  const wheels: DetectedWheelSpec[] = [];
  for (const az of axleZs) {
    const l = refineWheel(az, 'left');
    const r = refineWheel(az, 'right');
    l.isFront = az <= frontZThreshold;
    r.isFront = az <= frontZThreshold;
    const avgAbsX = (Math.abs(l.centerX) + Math.abs(r.centerX)) * 0.5;
    const avgR = (l.radiusM + r.radiusM) * 0.5;
    const avgW = (l.widthM + r.widthM) * 0.5;
    l.centerX = -avgAbsX;
    r.centerX = avgAbsX;
    l.innerX = -avgAbsX - avgW * 0.5;
    l.outerX = -avgAbsX + avgW * 0.5;
    r.innerX = avgAbsX - avgW * 0.5;
    r.outerX = avgAbsX + avgW * 0.5;
    l.radiusM = avgR;
    r.radiusM = avgR;
    l.centerY = avgR;
    r.centerY = avgR;
    l.widthM = avgW;
    r.widthM = avgW;
    wheels.push(l, r);
  }
  return wheels;
}

/**
 * Filters indexed triangle list to cleanly REMOVE baked static tire triangles inside exact
 * detected wheel cylinders (and optional windshield pane triangles for transparent glass).
 * Leaves fenders, bodywork, A-pillars, and roof completely intact!
 */
export function filterBakedGeometryIndices(
  indices: ArrayLike<number>,
  positions: ArrayLike<number>,
  normals: ArrayLike<number> | null,
  wheelCuts: WheelCutCylinder[],
  windshieldCut?: WindshieldCutBox | null
): { keptIndices: Uint32Array; removedTriangles: number; removedWindshieldTriangles: number } {
  const triCount = Math.floor(indices.length / 3);
  const kept: number[] = [];
  let removedTriangles = 0;
  let removedWindshieldTriangles = 0;

  const insideWheel = (x: number, y: number, z: number): boolean => {
    for (let w = 0; w < wheelCuts.length; w++) {
      const c = wheelCuts[w];
      if (x < c.innerX - 0.04 || x > c.outerX + 0.04) continue;
      const dy = y - c.centerY;
      const dz = z - c.centerZ;
      const rr = c.radiusM * 1.03;
      if (dy * dy + dz * dz <= rr * rr) return true;
    }
    return false;
  };

  const insideWindshield = (
    x: number,
    y: number,
    z: number,
    nz: number
  ): boolean => {
    if (!windshieldCut) return false;
    if (x < windshieldCut.minX || x > windshieldCut.maxX) return false;
    if (y < windshieldCut.minY || y > windshieldCut.maxY) return false;
    if (z < windshieldCut.minZ || z > windshieldCut.maxZ) return false;
    return Math.abs(nz) >= windshieldCut.minAbsNormalZ;
  };

  for (let t = 0; t < triCount; t++) {
    const i0 = indices[t * 3];
    const i1 = indices[t * 3 + 1];
    const i2 = indices[t * 3 + 2];

    const cx = (positions[i0 * 3] + positions[i1 * 3] + positions[i2 * 3]) / 3;
    const cy = (positions[i0 * 3 + 1] + positions[i1 * 3 + 1] + positions[i2 * 3 + 1]) / 3;
    const cz = (positions[i0 * 3 + 2] + positions[i1 * 3 + 2] + positions[i2 * 3 + 2]) / 3;

    if (insideWheel(cx, cy, cz)) {
      removedTriangles++;
      continue;
    }

    if (windshieldCut && normals) {
      const nz = (normals[i0 * 3 + 2] + normals[i1 * 3 + 2] + normals[i2 * 3 + 2]) / 3;
      if (insideWindshield(cx, cy, cz, nz)) {
        removedWindshieldTriangles++;
        continue;
      }
    }

    kept.push(i0, i1, i2);
  }

  return {
    keptIndices: Uint32Array.from(kept),
    removedTriangles,
    removedWindshieldTriangles,
  };
}
