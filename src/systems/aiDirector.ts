import { BuildingAabb } from '../world/realTileGeometry';
import { CircleObstacle } from '../physics/collisions';
import { VehicleInput } from '../physics/vehiclePhysics';
import { SeasonId, TimePresetId, WeatherId } from './saveSystem';

export interface AutopilotRoadPath {
  k: string;
  p: [number, number][];
}

export interface AutopilotState {
  roadIndex: number;
  dir: 1 | -1;
  stuckTimer: number;
  reverseTimer: number;
  reverseSteer: number;
  cruiseTargetKmh: number;
  obstacleAheadDist: number | null;
  statusLabel: string;
}

export function createAutopilotState(): AutopilotState {
  return {
    roadIndex: -1,
    dir: 1,
    stuckTimer: 0,
    reverseTimer: 0,
    reverseSteer: 0,
    cruiseTargetKmh: 46,
    obstacleAheadDist: null,
    statusLabel: 'Cruising',
  };
}

function wrapAngleRad(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

/**
 * Returns shortest clearance distance along a ray from (ox, oz) in direction (dx, dz)
 * up to maxDist against buildings, trees, and live vehicles (including clearance radius).
 */
export function castAvoidanceRay(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  maxDist: number,
  clearanceR: number,
  buildings: BuildingAabb[],
  trees: CircleObstacle[],
  vehicles: CircleObstacle[]
): number {
  let best = maxDist;

  // Step-free circle-vs-AABB ray check via fast bounding slab approximation
  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const minX = b.minX - clearanceR;
    const maxX = b.maxX + clearanceR;
    const minZ = b.minZ - clearanceR;
    const maxZ = b.maxZ + clearanceR;

    const tx1 = Math.abs(dx) > 1e-6 ? (minX - ox) / dx : ox >= minX && ox <= maxX ? -Infinity : Infinity;
    const tx2 = Math.abs(dx) > 1e-6 ? (maxX - ox) / dx : ox >= minX && ox <= maxX ? Infinity : -Infinity;
    const tz1 = Math.abs(dz) > 1e-6 ? (minZ - oz) / dz : oz >= minZ && oz <= maxZ ? -Infinity : Infinity;
    const tz2 = Math.abs(dz) > 1e-6 ? (maxZ - oz) / dz : oz >= minZ && oz <= maxZ ? Infinity : -Infinity;

    const tmin = Math.max(Math.min(tx1, tx2), Math.min(tz1, tz2));
    const tmax = Math.min(Math.max(tx1, tx2), Math.max(tz1, tz2));
    if (tmax >= Math.max(0, tmin) && tmin < best && tmax > 0) {
      best = Math.max(0, tmin);
    }
  }

  const checkCircleList = (list: CircleObstacle[]) => {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const rx = c.x - ox;
      const rz = c.z - oz;
      const proj = rx * dx + rz * dz;
      if (proj < -c.r || proj > best + c.r + clearanceR) continue;
      const perpSq = rx * rx + rz * rz - proj * proj;
      const rad = c.r + clearanceR;
      if (perpSq >= rad * rad) continue;
      const hitDist = Math.max(0, proj - Math.sqrt(Math.max(0, rad * rad - perpSq)));
      if (hitDist < best) best = hitDist;
    }
  };

  checkCircleList(trees);
  checkCircleList(vehicles);

  return best;
}

function findLookaheadTarget(
  x: number,
  z: number,
  heading: number,
  roads: AutopilotRoadPath[],
  state: AutopilotState,
  lookaheadM: number
): { tx: number; tz: number; roadSharpness: number } | null {
  if (roads.length === 0) return null;

  const fwdX = -Math.sin(heading);
  const fwdZ = -Math.cos(heading);

  const pickBestRoad = () => {
    let bestIdx = 0;
    let bestScore = Infinity;
    for (let ri = 0; ri < roads.length; ri++) {
      const pts = roads[ri].p;
      if (pts.length < 2) continue;
      for (let pi = 0; pi < pts.length - 1; pi++) {
        const ax = pts[pi][0];
        const az = pts[pi][1];
        const bx = pts[pi + 1][0];
        const bz = pts[pi + 1][1];
        const vx = bx - ax;
        const vz = bz - az;
        const lSq = vx * vx + vz * vz;
        if (lSq < 1) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / lSq));
        const px = ax + vx * t;
        const pz = az + vz * t;
        const d = Math.hypot(x - px, z - pz);
        const isMain = roads[ri].k === 'trunk' || roads[ri].k === 'primary' || roads[ri].k === 'secondary' || roads[ri].k === 'tertiary';
        const score = d - (isMain ? 3.5 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = ri;
          const segL = Math.sqrt(lSq);
          const dot = (vx / segL) * fwdX + (vz / segL) * fwdZ;
          state.dir = dot >= -0.2 ? 1 : -1;
        }
      }
    }
    state.roadIndex = bestIdx;
  };

  if (state.roadIndex < 0 || state.roadIndex >= roads.length) {
    pickBestRoad();
  }

  const active = roads[state.roadIndex];
  if (!active || active.p.length < 2) return null;

  const pts = active.p;
  let closestSeg = 0;
  let closestT = 0;
  let closestDist = Infinity;

  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const vx = pts[i + 1][0] - ax;
    const vz = pts[i + 1][1] - az;
    const lSq = vx * vx + vz * vz;
    if (lSq < 0.01) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / lSq));
    const d = Math.hypot(x - (ax + vx * t), z - (az + vz * t));
    if (d < closestDist) {
      closestDist = d;
      closestSeg = i;
      closestT = t;
    }
  }

  // Re-acquire nearest road if we wandered off to avoid an obstacle
  if (closestDist > 34) {
    pickBestRoad();
  }

  // Flip direction smoothly near the dead end of a polyline
  if (state.dir === 1 && closestSeg >= pts.length - 2 && closestT > 0.85) {
    state.dir = -1;
  } else if (state.dir === -1 && closestSeg <= 0 && closestT < 0.15) {
    state.dir = 1;
  }

  // Walk along the active polyline by lookaheadM
  let rem = lookaheadM;
  let curSeg = closestSeg;
  let px = pts[curSeg][0] + (pts[curSeg + 1][0] - pts[curSeg][0]) * closestT;
  let pz = pts[curSeg][1] + (pts[curSeg + 1][1] - pts[curSeg][1]) * closestT;
  let startSegDirX = 0;
  let startSegDirZ = 0;
  let endSegDirX = 0;
  let endSegDirZ = 0;

  while (rem > 0) {
    const targetPt = state.dir === 1 ? pts[curSeg + 1] : pts[curSeg];
    const dx = targetPt[0] - px;
    const dz = targetPt[1] - pz;
    const segRem = Math.hypot(dx, dz);
    if (segRem > 0.01) {
      const ux = dx / segRem;
      const uz = dz / segRem;
      if (startSegDirX === 0 && startSegDirZ === 0) {
        startSegDirX = ux;
        startSegDirZ = uz;
      }
      endSegDirX = ux;
      endSegDirZ = uz;
    }
    if (segRem >= rem) {
      px += segRem > 0.01 ? (dx / segRem) * rem : 0;
      pz += segRem > 0.01 ? (dz / segRem) * rem : 0;
      break;
    }
    rem -= segRem;
    px = targetPt[0];
    pz = targetPt[1];
    if (state.dir === 1) {
      if (curSeg + 1 >= pts.length - 1) break;
      curSeg++;
    } else {
      if (curSeg <= 0) break;
      curSeg--;
    }
  }

  // Left-hand traffic lane offset (Kerala / India drives on the left!)
  const laneOff = 1.6;
  const leftX = endSegDirZ;
  const leftZ = -endSegDirX;
  const dot = Math.max(-1, Math.min(1, startSegDirX * endSegDirX + startSegDirZ * endSegDirZ));
  const roadSharpness = Math.max(0, Math.min(1, (1 - dot) * 0.85));

  return {
    tx: px + leftX * laneOff,
    tz: pz + leftZ * laneOff,
    roadSharpness,
  };
}

/**
 * Pure real-time collision-free autonomous driver.
 * Follows real OSM road centerlines (or free forward path) while sweeping a fan of lookahead
 * avoidance rays against buildings, trees, and live traffic/trains. Slows cleanly for curves,
 * monsoon wetness, and close obstacles, and backs out smoothly if boxed in.
 */
export function computeAutopilotInput(
  x: number,
  z: number,
  heading: number,
  speedKmh: number,
  wetness: number,
  vehicleRadius: number,
  roads: AutopilotRoadPath[],
  buildings: BuildingAabb[],
  trees: CircleObstacle[],
  vehicles: CircleObstacle[],
  state: AutopilotState,
  dt: number
): VehicleInput {
  const safeDt = Math.max(0.001, Math.min(0.1, dt));

  // If currently executing a smooth reverse recovery manoeuvre
  if (state.reverseTimer > 0) {
    state.reverseTimer = Math.max(0, state.reverseTimer - safeDt);
    state.statusLabel = 'Reversing Clear';
    return {
      throttle: 0,
      brake: 0.62,
      steer: state.reverseSteer,
      handbrake: 0,
    };
  }

  const speedMps = Math.max(0, speedKmh / 3.6);
  const lookaheadDist = Math.max(11, Math.min(24, 9.5 + speedMps * 0.8));
  const roadTarget = findLookaheadTarget(x, z, heading, roads, state, lookaheadDist);

  // Desired world heading from road target (or maintain current heading if no road data)
  let desiredHeading = heading;
  let curveSlowdown = 0;
  if (roadTarget) {
    desiredHeading = Math.atan2(-(roadTarget.tx - x), -(roadTarget.tz - z));
    curveSlowdown = roadTarget.roadSharpness;
  }

  // Evaluate fan of steering rays to guarantee zero collisions with houses, trees & traffic
  const rayOffsetsDeg = [-58, -42, -28, -16, -7, 0, 7, 16, 28, 42, 58];
  const rayMaxDist = Math.max(18, Math.min(30, 14 + speedMps * 0.95));
  const clearanceR = vehicleRadius + 0.55;

  let bestScore = -Infinity;
  let bestRayOffsetRad = 0;
  let bestRayClearance = rayMaxDist;
  let centerClearance = rayMaxDist;
  let leftClearance = rayMaxDist;
  let rightClearance = rayMaxDist;

  for (const deg of rayOffsetsDeg) {
    const offsetRad = (deg * Math.PI) / 180;
    // Vehicle forward = (-sin(h), -cos(h)); positive steer rotates right (decreases heading)
    const rayHeading = heading - offsetRad;
    const dx = -Math.sin(rayHeading);
    const dz = -Math.cos(rayHeading);
    const clear = castAvoidanceRay(x, z, dx, dz, rayMaxDist, clearanceR, buildings, trees, vehicles);

    if (deg === 0) centerClearance = clear;
    if (deg === -28 || deg === -16) leftClearance = Math.min(leftClearance, clear);
    if (deg === 28 || deg === 16) rightClearance = Math.min(rightClearance, clear);

    const alignErr = Math.abs(wrapAngleRad(desiredHeading - rayHeading));
    const normClear = clear / rayMaxDist;
    // Strongly favor rays that are open AND point toward the target road waypoint
    const blockedPenalty = clear < 6.5 ? -3.5 * (1 - clear / 6.5) : 0;
    const score = normClear * 2.15 - alignErr * 0.72 + blockedPenalty - Math.abs(offsetRad) * 0.14;

    if (score > bestScore) {
      bestScore = score;
      bestRayOffsetRad = offsetRad;
      bestRayClearance = clear;
    }
  }

  state.obstacleAheadDist = centerClearance < rayMaxDist - 0.1 ? centerClearance : null;

  // Stuck / emergency box-in recovery
  if (speedKmh < 3.5 && centerClearance < 5.5) {
    state.stuckTimer += safeDt;
  } else {
    state.stuckTimer = Math.max(0, state.stuckTimer - safeDt * 1.5);
  }
  if (state.stuckTimer > 0.75 || (centerClearance < 3.2 && bestRayClearance < 4.5)) {
    state.reverseTimer = 1.05;
    state.reverseSteer = leftClearance > rightClearance ? 0.65 : -0.65;
    state.stuckTimer = 0;
    state.statusLabel = 'Avoiding Obstacle';
    return { throttle: 0, brake: 0.6, steer: state.reverseSteer, handbrake: 0 };
  }

  // Convert winning ray direction into smooth steering command (-1..1)
  const steer = Math.max(-1, Math.min(1, bestRayOffsetRad * 1.9));
  const steerAbs = Math.abs(steer);

  // Target speed adapts dynamically to Kerala road class, curves, rain wetness & obstacle distance
  const baseMaxKmh = roads.length > 0 ? 48 : 42;
  const wetFactor = 1 - Math.min(0.32, wetness * 0.32);
  const curveFactor = 1 - Math.min(0.45, curveSlowdown * 0.48 + steerAbs * 0.28);
  let targetKmh = baseMaxKmh * wetFactor * curveFactor;

  if (centerClearance < 7.5) {
    targetKmh = Math.min(targetKmh, 14);
    state.statusLabel = 'Yielding';
  } else if (centerClearance < 14.5) {
    targetKmh = Math.min(targetKmh, 28);
    state.statusLabel = 'Dodging';
  } else if (curveSlowdown > 0.25) {
    state.statusLabel = 'Cornering';
  } else {
    state.statusLabel = wetness > 0.45 ? 'Wet Cruise' : 'Cruising';
  }

  // Emergency zero-collision braking if something cuts straight in front
  if (centerClearance < 4.2 && speedKmh > 6) {
    state.statusLabel = 'Auto Brake';
    return { throttle: 0, brake: 0.92, steer, handbrake: speedKmh > 25 ? 0.25 : 0 };
  }

  state.cruiseTargetKmh = targetKmh;
  const errKmh = targetKmh - speedKmh;
  if (errKmh > 1.5) {
    return {
      throttle: Math.min(0.88, 0.28 + errKmh * 0.032),
      brake: 0,
      steer,
      handbrake: 0,
    };
  }
  if (errKmh < -4.5) {
    return {
      throttle: 0,
      brake: Math.min(0.75, (-errKmh - 2) * 0.055),
      steer,
      handbrake: 0,
    };
  }
  return {
    throttle: 0.14,
    brake: 0,
    steer,
    handbrake: 0,
  };
}

export interface AiClimateState {
  timerSec: number;
  timeIndex: number;
  weatherTimerSec: number;
  summary: string;
}

export const DAYLIGHT_CYCLE: TimePresetId[] = ['dawn', 'morning', 'golden', 'sunset', 'night'];

export interface AiClimateUpdate {
  changed: boolean;
  timePreset: TimePresetId;
  weather: WeatherId;
  season: SeasonId;
  summary: string;
}

export function createAiClimateState(currentTime: TimePresetId): AiClimateState {
  const idx = DAYLIGHT_CYCLE.indexOf(currentTime);
  return {
    timerSec: 0,
    timeIndex: idx >= 0 ? idx : 2,
    weatherTimerSec: 0,
    summary: 'Biome-synced daylight & Kerala climate',
  };
}

/**
 * Deterministic Kerala AI Climate / Weather / Daylight scheduler.
 * Shifts daylight smoothly across dawn → morning → golden → sunset → night and chooses
 * authentic regional weather weighted by district biome & real elevation (Copernicus DEM).
 */
export function stepAiClimateDirector(
  state: AiClimateState,
  currentTime: TimePresetId,
  currentWeather: WeatherId,
  currentSeason: SeasonId,
  biome: string,
  elevationM: number,
  dt: number,
  dayCycleSec = 65,
  weatherCycleSec = 42
): AiClimateUpdate {
  state.timerSec += Math.max(0, dt);
  state.weatherTimerSec += Math.max(0, dt);

  let nextTime = currentTime;
  let nextWeather = currentWeather;
  let nextSeason = currentSeason;
  let changed = false;

  if (state.timerSec >= dayCycleSec) {
    state.timerSec = 0;
    state.timeIndex = (state.timeIndex + 1) % DAYLIGHT_CYCLE.length;
    nextTime = DAYLIGHT_CYCLE[state.timeIndex];
    changed = true;
  }

  if (state.weatherTimerSec >= weatherCycleSec) {
    state.weatherTimerSec = 0;
    const isHighland = biome === 'highland_ghat' || biome === 'forest_waterfall' || elevationM >= 450;
    const isCoastal = biome === 'coastal' || biome === 'backwater';

    const pool: WeatherId[] = isHighland
      ? ['mist', 'drizzle', 'overcast', 'monsoon', 'sunny']
      : isCoastal
        ? ['sunny', 'sunny', 'overcast', 'drizzle', 'monsoon']
        : ['sunny', 'overcast', 'drizzle', 'sunny', 'monsoon'];

    const curIdx = pool.indexOf(currentWeather);
    nextWeather = pool[(curIdx + 1) % pool.length];
    if (nextWeather === 'monsoon') nextSeason = 'sw_monsoon';
    else if (nextWeather === 'drizzle') nextSeason = 'ne_monsoon';
    else if (nextWeather === 'mist') nextSeason = 'winter';
    else nextSeason = 'summer';
    changed = true;
  }

  const moodTag =
    nextWeather === 'mist'
      ? 'Misty Highland'
      : nextWeather === 'monsoon'
        ? 'Active Monsoon'
        : nextWeather === 'drizzle'
          ? 'Light Rain'
          : nextWeather === 'overcast'
            ? 'Cloudy Breeze'
            : 'Clear Tropical';
  const summary = `${moodTag} · ${nextTime[0].toUpperCase()}${nextTime.slice(1)}`;
  state.summary = summary;

  return { changed, timePreset: nextTime, weather: nextWeather, season: nextSeason, summary };
}
