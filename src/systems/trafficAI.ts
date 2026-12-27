// Pure Strict Left-Hand Kerala Traffic AI decision kernel & anti-overlap engine.
// Handles road-class speed caps, width-safe left-hand lane clamping, strict oncoming
// clearance before overtaking, traffic signal stopping, junction all-direction yield,
// emergency-vehicle yielding, dynamic time-headway braking, and hard separation so two
// vehicles can NEVER merge into one.
// Zero Three.js dependencies so all rules are unit-tested under node:test.

export interface TrafficAgentState {
  id: number;
  edgeId: number;
  distM: number;
  cruiseSpeedMs: number;
  curSpeedMs: number;
  radiusM: number;
  laneOffsetM: number;
  targetLaneOffsetM: number;
  wx: number;
  wz: number;
  fx: number;
  fz: number;
  isEmergency: boolean;
  isOvertaking: boolean;
  isStoppedAtSignal: boolean;
}

export interface TrafficStepContext {
  dt: number;
  edgeLengthM: number;
  signalAheadState: 'green' | 'amber' | 'red' | 'none';
  distToSignalM: number;
  roadWidthM?: number;
  isOneWay?: boolean;
  isNearJunction?: boolean;
  speedLimitMs?: number;
  playerPos?: { x: number; z: number };
  emergencyAhead?: { x: number; z: number };
  others: TrafficAgentState[];
}

export interface TrafficDecision {
  targetSpeedMs: number;
  targetLaneOffsetM: number;
  shouldOvertake: boolean;
  isStoppedAtSignal: boolean;
}

/**
 * Standard Indian/Kerala Left-Hand Traffic lateral lane offset (+1.55m left of
 * centerline relative to heading vector (fx, fz)).
 */
export const KERALA_LEFT_LANE_OFFSET_M = 1.55;
export const KERALA_OVERTAKE_LANE_OFFSET_M = -1.35;

/** Strict Kerala road-class speed limits (m/s) so speeding vehicles respect local roads. */
export function speedLimitForRoadClass(roadClass: string): number {
  switch (roadClass) {
    case 'trunk':
    case 'primary':
      return 16.5; // ~59 km/h town-highway limit
    case 'secondary':
      return 12.5; // ~45 km/h
    case 'tertiary':
      return 9.8; // ~35 km/h
    case 'unclassified':
    case 'residential':
      return 6.5; // ~23 km/h village lane limit
    default:
      return 5.8;
  }
}

/** Computes a safe left-hand lane offset clamped strictly inside the road width. */
export function safeLeftLaneOffset(roadWidthM?: number, isOneWay?: boolean): number {
  if (isOneWay) return 0;
  const w = roadWidthM ?? 7.4;
  return Math.min(KERALA_LEFT_LANE_OFFSET_M, Math.max(0.55, w * 0.23));
}

export function computeTrafficDecision(
  agent: TrafficAgentState,
  ctx: TrafficStepContext
): TrafficDecision {
  const roadWidth = ctx.roadWidthM ?? 8.2;
  const baseLeftLane = safeLeftLaneOffset(roadWidth, ctx.isOneWay);
  const speedCap = ctx.speedLimitMs ?? agent.cruiseSpeedMs;
  const effectiveCruise = Math.min(agent.cruiseSpeedMs, speedCap);

  let targetSpeed = effectiveCruise;
  let targetLane = baseLeftLane;
  let shouldOvertake = false;
  let stoppedAtSignal = false;

  // 1. Stop smoothly at Red / late Amber traffic signals (emergency vehicles creep cautiously!)
  if (
    !agent.isEmergency &&
    (ctx.signalAheadState === 'red' || ctx.signalAheadState === 'amber') &&
    ctx.distToSignalM > 1.0 &&
    ctx.distToSignalM < 18.0
  ) {
    if (ctx.distToSignalM < 7.8) {
      targetSpeed = 0;
      stoppedAtSignal = true;
    } else {
      targetSpeed = Math.min(targetSpeed, effectiveCruise * 0.35);
    }
  }

  // 2. Yield politely to any approaching emergency vehicle (ambulance / police / fire tender)
  if (!agent.isEmergency && ctx.emergencyAhead) {
    const ex = ctx.emergencyAhead.x - agent.wx;
    const ez = ctx.emergencyAhead.z - agent.wz;
    const eDist = Math.hypot(ex, ez);
    if (eDist < 24) {
      targetSpeed = Math.min(targetSpeed, 1.8);
      targetLane = Math.min(roadWidth * 0.34, baseLeftLane + 0.65); // hug left kerb safely
    }
  }

  // 3. Yield safely to player vehicle directly ahead in our lane
  if (ctx.playerPos) {
    const dx = ctx.playerPos.x - agent.wx;
    const dz = ctx.playerPos.z - agent.wz;
    const dist = Math.hypot(dx, dz);
    if (dist < 18) {
      const aheadDot = (dx * agent.fx + dz * agent.fz) / Math.max(0.1, dist);
      const latDist = Math.abs(-dx * agent.fz + dz * agent.fx);
      const stopGap = agent.radiusM + 5.6 + agent.curSpeedMs * 0.45;
      if (aheadDot > 0.6 && latDist < agent.radiusM + 2.2) {
        if (dist < stopGap) {
          targetSpeed = 0;
        } else {
          targetSpeed = Math.min(targetSpeed, effectiveCruise * 0.32);
        }
      }
    }
  }

  // 4. All-direction junction conflict yield (prevents cross-traffic collisions!)
  const distToEnd = ctx.edgeLengthM - agent.distM;
  const nearJunction = ctx.isNearJunction ?? (distToEnd < 12 || agent.distM < 8);
  if (nearJunction && !stoppedAtSignal) {
    for (let i = 0; i < ctx.others.length; i++) {
      const o = ctx.others[i];
      if (o.id === agent.id) continue;
      const dx = o.wx - agent.wx;
      const dz = o.wz - agent.wz;
      const dist = Math.hypot(dx, dz);
      if (dist > 18) continue;
      const aheadDot = (dx * agent.fx + dz * agent.fz) / Math.max(0.1, dist);
      const dirDot = o.fx * agent.fx + o.fz * agent.fz;
      // Crossing vehicle right ahead inside junction box
      if (aheadDot > 0.3 && Math.abs(dirDot) < 0.6 && dist < agent.radiusM + o.radiusM + 8.5) {
        // Deterministic right-of-way: moving closer vehicle or lower id proceeds, other yields!
        if (o.curSpeedMs > agent.curSpeedMs + 0.5 || (Math.abs(o.curSpeedMs - agent.curSpeedMs) <= 0.5 && o.id < agent.id)) {
          targetSpeed = 0;
          break;
        }
      }
    }
  }

  // 5. Vehicle-to-vehicle dynamic time-headway braking + STRICT lane-safe overtaking
  let blockerAhead: { dist: number; speed: number; radius: number } | null = null;
  let oncomingClear = true;

  for (let i = 0; i < ctx.others.length; i++) {
    const o = ctx.others[i];
    if (o.id === agent.id) continue;
    const dx = o.wx - agent.wx;
    const dz = o.wz - agent.wz;
    const dist = Math.hypot(dx, dz);
    if (dist > 54) continue;

    const aheadDot = (dx * agent.fx + dz * agent.fz) / Math.max(0.1, dist);
    const latDist = Math.abs(-dx * agent.fz + dz * agent.fx);
    const sameDir = o.fx * agent.fx + o.fz * agent.fz > 0.55;
    const safeGap = agent.radiusM + o.radiusM + 3.6 + agent.curSpeedMs * 0.75;

    // Strict oncoming check up to 50m so nobody ever turns into an oncoming lane blindly
    if (aheadDot > 0.55 && !sameDir && dist < 50 && latDist < Math.max(5.2, roadWidth * 0.7)) {
      oncomingClear = false;
    }

    // Same-edge or same-lane vehicle directly ahead
    if (o.edgeId === agent.edgeId && sameDir && o.distM > agent.distM) {
      const gap = o.distM - agent.distM;
      if (gap < 28 && (!blockerAhead || gap < blockerAhead.dist)) {
        blockerAhead = { dist: gap, speed: o.curSpeedMs, radius: o.radiusM };
      }
      if (gap <= safeGap) {
        targetSpeed = 0;
      } else if (gap < safeGap + 7.5) {
        targetSpeed = Math.min(targetSpeed, Math.max(0, o.curSpeedMs * 0.85));
      }
    } else if (aheadDot > 0.72 && sameDir && latDist < agent.radiusM + o.radiusM + 1.2 && dist < 24) {
      if (!blockerAhead || dist < blockerAhead.dist) {
        blockerAhead = { dist, speed: o.curSpeedMs, radius: o.radiusM };
      }
      if (dist <= safeGap) {
        targetSpeed = 0;
      } else if (dist < safeGap + 7.0) {
        targetSpeed = Math.min(targetSpeed, Math.max(0, o.curSpeedMs * 0.85));
      }
    }
  }

  // Overtaking is ONLY allowed on wide roads (>= 7.8m), away from junctions/signals,
  // with >= 50m clear oncoming distance! Otherwise stay strictly in the left lane.
  const canSafelyOvertake =
    !ctx.isOneWay &&
    roadWidth >= 7.8 &&
    !nearJunction &&
    !stoppedAtSignal &&
    ctx.signalAheadState !== 'red' &&
    ctx.signalAheadState !== 'amber' &&
    distToEnd > 28 &&
    oncomingClear;

  if (
    blockerAhead &&
    canSafelyOvertake &&
    blockerAhead.dist > agent.radiusM + blockerAhead.radius + 4.8 &&
    blockerAhead.dist < 18 &&
    blockerAhead.speed < effectiveCruise - 2.2
  ) {
    // Pass cleanly on the right lane (Indian left-hand overtaking rule)
    shouldOvertake = true;
    targetLane = -Math.min(Math.abs(KERALA_OVERTAKE_LANE_OFFSET_M), Math.max(1.0, roadWidth * 0.22));
    targetSpeed = Math.min(speedCap, Math.max(targetSpeed, blockerAhead.speed + 2.4));
  } else if (blockerAhead && blockerAhead.dist < 18 && !shouldOvertake) {
    // Stay strictly behind lead vehicle in left lane at matched or lower speed
    const hardFloor = agent.radiusM + blockerAhead.radius + 3.2;
    targetSpeed = blockerAhead.dist <= hardFloor ? 0 : Math.min(targetSpeed, Math.max(0, blockerAhead.speed * 0.82));
  }

  return {
    targetSpeedMs: Math.max(0, Math.min(speedCap, targetSpeed)),
    targetLaneOffsetM: targetLane,
    shouldOvertake,
    isStoppedAtSignal: stoppedAtSignal,
  };
}

/**
 * Hard anti-overlap enforcement pass run after integrating agent movement.
 * 1. Clamps trailing vehicles on the same road edge strictly behind lead vehicles
 *    (gap >= rA + rB + 2.4m) so fast cars never merge through slow traffic.
 * 2. Detects any cross-edge / junction pairwise overlap (dist < rA + rB + 0.45m),
 *    nudging the trailing/higher-ID vehicle back and zeroing its speed.
 */
export function enforceTrafficSeparation(
  agents: TrafficAgentState[],
  minSameEdgeGapM = 2.4,
  minPairBufferM = 0.45
): number {
  let corrections = 0;

  // 1. Same-edge strict queue order clamping
  const byEdge = new Map<number, TrafficAgentState[]>();
  for (let i = 0; i < agents.length; i++) {
    const a = agents[i];
    if (a.edgeId < 0) continue;
    let list = byEdge.get(a.edgeId);
    if (!list) {
      list = [];
      byEdge.set(a.edgeId, list);
    }
    list.push(a);
  }

  for (const list of byEdge.values()) {
    if (list.length < 2) continue;
    // Sort front-to-back (largest distM first)
    list.sort((a, b) => b.distM - a.distM);
    for (let i = 1; i < list.length; i++) {
      const lead = list[i - 1];
      const trail = list[i];
      const minSpacing = lead.radiusM + trail.radiusM + minSameEdgeGapM;
      // Only enforce if roughly in same lane OR narrow lane
      if (Math.abs(lead.laneOffsetM - trail.laneOffsetM) < lead.radiusM + trail.radiusM + 0.6) {
        if (trail.distM > lead.distM - minSpacing) {
          const prevDist = trail.distM;
          trail.distM = Math.max(0, lead.distM - minSpacing);
          trail.curSpeedMs = Math.min(trail.curSpeedMs, Math.max(0, lead.curSpeedMs * 0.5));
          if (trail.distM < prevDist - 0.001) {
            const delta = prevDist - trail.distM;
            trail.wx -= trail.fx * delta;
            trail.wz -= trail.fz * delta;
          }
          corrections++;
        }
      }
    }
  }

  // 2. Pairwise world-space separation safety net (prevents any 2-into-1 overlap at junctions)
  for (let i = 0; i < agents.length; i++) {
    for (let j = i + 1; j < agents.length; j++) {
      const a = agents[i];
      const b = agents[j];
      const dx = b.wx - a.wx;
      const dz = b.wz - a.wz;
      const dist = Math.hypot(dx, dz);
      const minDist = a.radiusM + b.radiusM + minPairBufferM;
      if (dist < minDist) {
        const push = minDist - dist;
        const nx = dist > 0.001 ? dx / dist : b.fx;
        const nz = dist > 0.001 ? dz / dist : b.fz;
        // Push the higher-ID (yielding) agent back cleanly along separation axis
        b.wx += nx * push;
        b.wz += nz * push;
        b.distM = Math.max(0, b.distM - push * 0.6);
        b.curSpeedMs = 0;
        corrections++;
      }
    }
  }

  return corrections;
}
