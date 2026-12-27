import { VehicleSpec, VehicleTune, computeEffectiveVehicleStats, EffectiveVehicleStats } from '../data/vehicles';
import { SurfaceType, WORLD_BOUNDS } from '../world/coordinates';
import { computeSlideVelocity } from './collisions';

export interface VehicleInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1 (positive = turn right, negative = turn left)
  handbrake: number; // 0..1
}

export interface WheelState {
  grounded: boolean;
  compression: number; // 0..1 normalized spring compression
  spinAngle: number;
  steerAngle: number;
}

export interface VehicleState {
  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 faces -Z (North), +PI/2 faces -X (West) or we define forward = (-sin(h), 0, -cos(h))
  vx: number;
  vz: number;
  vy: number;
  yawRate: number;
  steerAngle: number;
  speedMps: number;
  speedKmh: number;
  gear: number; // -1 reverse, 1..5 forward
  rpm: number; // 900..7500
  pitch: number; // dive/squat radians
  roll: number; // body roll radians
  slipRatio: number; // 0..1 lateral slide intensity for spray/skid FX
  surface: SurfaceType | 'earth';
  wetness: number; // 0..1
  wheels: WheelState[];
  assistActive: boolean;
  lastImpactSpeed: number;
  lastHitType: string | null;
}

export interface GroundSample {
  height: number;
  surface: SurfaceType | 'earth';
  heightFront: number;
  heightRear: number;
}

export function createInitialVehicleState(x = -26, y = 0.08, z = 10, heading = -Math.PI / 2): VehicleState {
  return {
    x,
    y,
    z,
    heading, // -PI/2 faces +X (East along Market Avenue)
    vx: 0,
    vz: 0,
    vy: 0,
    yawRate: 0,
    steerAngle: 0,
    speedMps: 0,
    speedKmh: 0,
    gear: 1,
    rpm: 950,
    pitch: 0,
    roll: 0,
    slipRatio: 0,
    surface: 'asphalt',
    wetness: 0,
    assistActive: false,
    lastImpactSpeed: 0,
    lastHitType: null,
    wheels: [0, 1, 2, 3].map(() => ({
      grounded: true,
      compression: 0.45,
      spinAngle: 0,
      steerAngle: 0,
    })),
  };
}

export function getSurfaceFriction(
  surface: SurfaceType | 'earth',
  wetness: number,
  stats: EffectiveVehicleStats
): number {
  const dryGrip = stats.gripDry;
  const wetGrip = stats.gripWet;
  const gravelGrip = stats.gripGravel;

  let base = dryGrip;
  if (surface === 'gravel' || surface === 'earth') {
    base = gravelGrip;
    // Wet mud drops grip modestly
    return base * (1 - wetness * 0.24);
  }
  if (surface === 'sand') {
    base = gravelGrip * 1.16; // Firm wet Muzhappilangad drive-in beach sand
    return base * (1 - wetness * 0.08);
  }
  if (surface === 'cobble') {
    base = dryGrip * 0.92;
  }
  // Smooth blend between dry and wet asphalt/bridge grip
  const wetFactor = Math.max(0, Math.min(1, wetness));
  return base * (1 - wetFactor) + wetGrip * wetFactor;
}

export interface BarrierCheckResult {
  blocked: boolean;
  pushX?: number;
  pushZ?: number;
  normalX?: number;
  normalZ?: number;
  hitType?: string;
}

export function stepVehiclePhysics(
  state: VehicleState,
  input: VehicleInput,
  spec: VehicleSpec,
  tune: VehicleTune,
  dt: number,
  wetness: number,
  sampleGround: (x: number, z: number, heading: number, wheelbase: number) => GroundSample,
  checkBarrier?: (nextX: number, nextZ: number, prevX: number, prevZ: number) => BarrierCheckResult,
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number } | null = WORLD_BOUNDS
): void {
  const safeDt = Math.max(0.001, Math.min(0.05, dt));
  const stats = computeEffectiveVehicleStats(spec, tune);

  const throttle = Math.max(0, Math.min(1, input.throttle));
  const brake = Math.max(0, Math.min(1, input.brake));
  const steerCmd = Math.max(-1, Math.min(1, input.steer));
  const handbrake = Math.max(0, Math.min(1, input.handbrake));

  // Forward and right unit vectors (Three.js right-handed: heading=0 faces -Z)
  const fwdX = -Math.sin(state.heading);
  const fwdZ = -Math.cos(state.heading);
  const rightX = Math.cos(state.heading);
  const rightZ = -Math.sin(state.heading);

  const vForward = state.vx * fwdX + state.vz * fwdZ;
  const vLateral = state.vx * rightX + state.vz * rightZ;

  const ground = sampleGround(state.x, state.z, state.heading, spec.wheelbaseM);
  state.surface = ground.surface;
  state.wetness = wetness;

  const mu = getSurfaceFriction(ground.surface, wetness, stats);

  // Forza Horizon-style speed-sensitive steering: razor-sharp town turn-in, calm planted highway feel
  const absSpeed = Math.abs(vForward);
  const speedRatio = Math.min(1, absSpeed / 48);
  const maxSteer = spec.steeringMaxRad * (1 - 0.5 * Math.pow(speedRatio, 0.88));
  // Smooth S-curve shaping gives fine precision near center and crisp authority into hairpins
  const shapedCmd = Math.sign(steerCmd) * Math.pow(Math.abs(steerCmd), 1.18);
  const targetSteer = -shapedCmd * maxSteer;
  // Snappier auto-centering when player releases steering wheel or counter-steers
  const isReturning = Math.abs(steerCmd) < 0.05 || Math.sign(targetSteer) !== Math.sign(state.steerAngle);
  const steerRate = isReturning ? 14.2 : 10.6;
  state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, steerRate * safeDt);

  // Longitudinal engine / brake / reverse logic
  const maxSpeedMps = stats.maxSpeedKmh / 3.6;
  let longForce = 0;
  let targetGear = state.gear;

  if (throttle > 0.01 && brake < 0.05) {
    if (vForward < -0.5) {
      // Pressing throttle while reversing applies braking first
      longForce += stats.brakeForceN * throttle;
    } else {
      const speedNorm = Math.max(0, vForward) / maxSpeedMps;
      const speedCapFade = Math.max(0, 1 - Math.pow(speedNorm, 2.35));
      // Punchier low-end launch response for snappy city corner exits
      const launchBoost = 1 + 0.18 * Math.max(0, 1 - speedNorm * 2.4);
      longForce += stats.engineForceN * throttle * speedCapFade * launchBoost;
      targetGear = Math.min(5, Math.max(1, 1 + Math.floor(speedNorm * 4.8)));
    }
  }

  if (brake > 0.01) {
    if (vForward > 0.8) {
      // Normal braking
      longForce -= stats.brakeForceN * brake;
    } else {
      // Reverse gear once nearly stopped
      const revCap = maxSpeedMps * 0.34;
      const revFade = Math.max(0, 1 - Math.max(0, -vForward) / revCap);
      longForce -= stats.engineForceN * 0.62 * brake * revFade;
      targetGear = -1;
    }
  }

  if (handbrake > 0.01) {
    const sign = vForward >= 0 ? -1 : 1;
    longForce += sign * stats.brakeForceN * 0.72 * handbrake * Math.min(1, absSpeed * 1.5);
  }

  // Gravity slope force along pitch
  const slopeAngle = Math.atan2(ground.heightFront - ground.heightRear, Math.max(1, spec.wheelbaseM));
  longForce -= spec.massKg * 9.81 * Math.sin(slopeAngle) * 0.65;

  // Aerodynamic drag + rolling resistance
  const rollingRes = ground.surface === 'gravel' || ground.surface === 'earth' ? 0.032 : 0.015;
  const aeroForce = 0.5 * 1.225 * stats.aeroDrag * 2.2 * vForward * Math.abs(vForward);
  longForce -= aeroForce + vForward * spec.massKg * rollingRes * 2.1;

  // Crisp engine coasting drag when off throttle
  if (throttle < 0.02 && brake < 0.02 && absSpeed > 0.1) {
    longForce -= Math.sign(vForward) * spec.massKg * 1.15;
  }

  // Clamp longitudinal force by surface traction (gives lively wheelspin / wet braking feel)
  const maxLongTraction = spec.massKg * 9.81 * mu * 1.2;
  const clampedLongForce = Math.max(-maxLongTraction, Math.min(maxLongTraction, longForce));

  let newVForward = vForward + (clampedLongForce / spec.massKg) * safeDt;
  if (throttle < 0.02 && brake < 0.02 && Math.abs(newVForward) < 0.18 && Math.abs(slopeAngle) < 0.02) {
    newVForward = 0;
  }

  // Forza Horizon-style bicycle turning with trail-braking bite & dynamic counter-steer assist
  const effectiveSpeedForTurn = Math.abs(newVForward) > 0.2 ? newVForward : 0;
  const trailBrakeBite = brake > 0.1 && vForward > 4 ? 1 + Math.min(0.14, brake * 0.14) : 1;
  const turnCurvature = (Math.tan(state.steerAngle) / Math.max(1.75, spec.wheelbaseM)) * trailBrakeBite;
  const desiredYawRate = effectiveSpeedForTurn * turnCurvature;
  const yawGrip = Math.min(1.12, mu * (handbrake > 0.2 ? 1.36 : 1.08));

  // Auto counter-steer stabilization prevents uncontrollable spinouts while keeping slides fun
  const isDrifting = Math.abs(vLateral) > 1.8 && absSpeed > 4.5;
  const counterStabilizer = isDrifting && Math.abs(steerCmd) < 0.1 ? -Math.sign(vLateral) * 0.34 : 0;
  const targetYaw = desiredYawRate * yawGrip + counterStabilizer;
  const yawBlendRate = Math.abs(steerCmd) < 0.05 ? 13.8 : 12.4;
  state.yawRate += (targetYaw - state.yawRate) * Math.min(1, yawBlendRate * safeDt);
  state.yawRate = Math.max(-2.75, Math.min(2.75, state.yawRate));
  state.heading += state.yawRate * safeDt;

  // Lateral tire friction (silky progressive drift hold when handbraking, planted grip otherwise)
  const latGripMult = handbrake > 0.2 ? 2.55 : isDrifting ? 5.2 * mu : 7.4 * mu;
  const rawLat = vLateral * Math.exp(-latGripMult * safeDt);
  // Gently cap extreme lateral slide velocity so car always feels recoverable
  const maxSlide = Math.max(3.2, absSpeed * 0.52);
  const newVLateral = Math.max(-maxSlide, Math.min(maxSlide, rawLat));

  state.slipRatio = Math.min(1, Math.abs(newVLateral) / 5.2 + (handbrake > 0.2 && absSpeed > 4 ? 0.42 : 0));
  state.assistActive = (wetness > 0.35 && Math.abs(newVLateral) > 1.8 && handbrake < 0.1) || isDrifting;

  // Recombine into world velocity using updated heading
  const newFwdX = -Math.sin(state.heading);
  const newFwdZ = -Math.cos(state.heading);
  const newRightX = Math.cos(state.heading);
  const newRightZ = -Math.sin(state.heading);

  state.vx = newFwdX * newVForward + newRightX * newVLateral;
  state.vz = newFwdZ * newVForward + newRightZ * newVLateral;

  let nextX = state.x + state.vx * safeDt;
  let nextZ = state.z + state.vz * safeDt;

  // Soft perimeter containment (legacy pilot hub only; real Kerala tiles pass worldBounds = null)
  if (worldBounds) {
    if (nextX < worldBounds.minX) {
      nextX = worldBounds.minX;
      state.vx = Math.max(0, state.vx * -0.2);
    } else if (nextX > worldBounds.maxX) {
      nextX = worldBounds.maxX;
      state.vx = Math.min(0, state.vx * -0.2);
    }
    if (nextZ < worldBounds.minZ) {
      nextZ = worldBounds.minZ;
      state.vz = Math.max(0, state.vz * -0.2);
    } else if (nextZ > worldBounds.maxZ) {
      nextZ = worldBounds.maxZ;
      state.vz = Math.min(0, state.vz * -0.2);
    }
  }

  // Optional solid collisions: buildings, houses, trees, traffic vehicles, trains & barriers
  state.lastImpactSpeed = 0;
  state.lastHitType = null;
  if (checkBarrier) {
    const res = checkBarrier(nextX, nextZ, state.x, state.z);
    if (res.blocked) {
      nextX = res.pushX ?? state.x;
      nextZ = res.pushZ ?? state.z;
      if (res.normalX !== undefined && res.normalZ !== undefined) {
        const slid = computeSlideVelocity(state.vx, state.vz, res.normalX, res.normalZ, 0.2, 0.86);
        state.vx = slid.vx;
        state.vz = slid.vz;
        state.lastImpactSpeed = slid.impactSpeed;
        state.lastHitType = res.hitType ?? 'barrier';
        newVForward = state.vx * newFwdX + state.vz * newFwdZ;
        // Gentle yaw damping on impact prevents sudden spin-in-place
        state.yawRate *= 0.45;
      } else {
        state.lastImpactSpeed = Math.hypot(state.vx, state.vz);
        state.lastHitType = res.hitType ?? 'barrier';
        state.vx *= -0.15;
        state.vz *= -0.15;
        newVForward *= -0.15;
      }
    }
  }

  state.x = nextX;
  state.z = nextZ;

  // Vertical spring-damper grounding (smooth ride, zero jitter!)
  const targetY = ground.height + stats.groundClearanceM * 0.2;
  const heightErr = targetY - state.y;
  const springAcc = heightErr * spec.suspensionStiffness * 1.4 - state.vy * spec.suspensionDamping * 1.8;
  state.vy += springAcc * safeDt;
  state.y += state.vy * safeDt;
  // Clamp against falling below surface
  if (state.y < targetY - 0.12) {
    state.y = targetY - 0.12;
    state.vy = Math.max(0, state.vy);
  }

  // Pitch (road slope + throttle squat / brake dive) & Roll (cornering weight transfer)
  const accelLong = (clampedLongForce / spec.massKg) * 0.012;
  const targetPitch = slopeAngle + Math.max(-0.08, Math.min(0.08, accelLong));
  const rollFactor = spec.vehicleClass === 'suv' ? 0.022 : 0.012;
  const targetRoll = Math.max(-0.11, Math.min(0.11, state.yawRate * newVForward * rollFactor));
  state.pitch += (targetPitch - state.pitch) * Math.min(1, 8.5 * safeDt);
  state.roll += (targetRoll - state.roll) * Math.min(1, 8.5 * safeDt);

  state.speedMps = Math.hypot(state.vx, state.vz);
  state.speedKmh = state.speedMps * 3.6;
  state.gear = targetGear;

  // RPM estimate tied cleanly to speed in active gear
  const gearFactor = state.gear < 0 ? 320 : 140 + (5 - state.gear) * 35;
  const targetRpm = Math.min(7200, Math.max(950, 950 + state.speedKmh * gearFactor * 0.55 + throttle * 650));
  state.rpm += (targetRpm - state.rpm) * Math.min(1, 10 * safeDt);

  // Wheel animation telemetry
  const spinDelta = (newVForward / Math.max(0.2, spec.wheelRadiusM)) * safeDt;
  const baseComp = Math.max(0.15, Math.min(0.88, 0.48 + heightErr * 2.5));
  for (let i = 0; i < 4; i++) {
    const w = state.wheels[i];
    w.grounded = true;
    w.spinAngle += spinDelta;
    w.steerAngle = i < 2 ? state.steerAngle : 0;
    const rollOffset = i % 2 === 0 ? -state.roll * 1.4 : state.roll * 1.4;
    w.compression = Math.max(0.08, Math.min(0.95, baseComp + rollOffset));
  }
}
