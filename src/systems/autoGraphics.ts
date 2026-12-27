// Pure, DOM-free Adaptive Graphics Controller
// Tunes rendering tier smoothly for budget Android phones and 4 GB laptops
// using hysteresis + cooldowns so quality never flickers frame to frame.

import { QUALITY_TIER_ORDER, QualityModeId, QualityTierId } from '../data/sources';

export interface DeviceHints {
  isSoftwareGl: boolean;
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  isNarrowViewport?: boolean;
}

export interface AutoScaleDecision {
  tier: QualityTierId;
  changed: boolean;
  reason?: 'step-down' | 'step-up' | 'manual' | 'initial';
}

export function detectInitialTier(hints: DeviceHints): QualityTierId {
  if (hints.isSoftwareGl) return 'lite';
  const mem = typeof hints.deviceMemoryGb === 'number' && hints.deviceMemoryGb > 0 ? hints.deviceMemoryGb : undefined;
  const cores =
    typeof hints.hardwareConcurrency === 'number' && hints.hardwareConcurrency > 0
      ? hints.hardwareConcurrency
      : undefined;

  if (mem !== undefined && mem <= 2) return 'lite';
  if (hints.isNarrowViewport || (mem !== undefined && mem <= 4) || (cores !== undefined && cores <= 4)) {
    return 'balanced';
  }
  if (mem !== undefined && mem >= 8 && (cores === undefined || cores >= 6)) {
    return 'high';
  }
  return 'balanced';
}

export function getAutoCeilingTier(hints: DeviceHints): QualityTierId {
  if (hints.isSoftwareGl) return 'lite';
  const mem = typeof hints.deviceMemoryGb === 'number' ? hints.deviceMemoryGb : undefined;
  if (hints.isNarrowViewport || (mem !== undefined && mem <= 4)) {
    return 'high';
  }
  return 'ultra';
}

export class AutoGraphicsController {
  private mode: QualityModeId;
  private currentTier: QualityTierId;
  private ceilingTier: QualityTierId;
  private smoothFps = 60;
  private lowAccumSec = 0;
  private severeLowAccumSec = 0;
  private highAccumSec = 0;
  private cooldownSec = 4;

  // Thresholds tuned so brief turn hitches never trigger flicker
  private readonly lowFpsThreshold = 25;
  private readonly severeFpsThreshold = 18;
  private readonly highFpsThreshold = 54;
  private readonly stepDownDelaySec = 2.6;
  private readonly severeStepDownDelaySec = 1.2;
  private readonly stepUpDelaySec = 6.0;
  private readonly transitionCooldownSec = 9.0;

  constructor(initialMode: QualityModeId, hints: DeviceHints, manualTier: QualityTierId = 'balanced') {
    this.mode = initialMode;
    this.ceilingTier = getAutoCeilingTier(hints);
    this.currentTier = initialMode === 'auto' ? detectInitialTier(hints) : manualTier;
  }

  public getMode(): QualityModeId {
    return this.mode;
  }

  public getTier(): QualityTierId {
    return this.currentTier;
  }

  public getSmoothedFps(): number {
    return this.smoothFps;
  }

  public setMode(mode: QualityModeId, hints?: DeviceHints): AutoScaleDecision {
    this.mode = mode;
    this.lowAccumSec = 0;
    this.severeLowAccumSec = 0;
    this.highAccumSec = 0;
    this.cooldownSec = 3.0;

    if (mode !== 'auto') {
      const changed = this.currentTier !== mode;
      this.currentTier = mode;
      return { tier: this.currentTier, changed, reason: 'manual' };
    }

    const next = hints ? detectInitialTier(hints) : this.currentTier;
    const changed = next !== this.currentTier;
    this.currentTier = next;
    return { tier: this.currentTier, changed, reason: 'initial' };
  }

  public sampleFrame(rawDtSec: number, isActiveGameplay: boolean): AutoScaleDecision {
    if (!isActiveGameplay || this.mode !== 'auto') {
      return { tier: this.currentTier, changed: false };
    }

    // Ignore tab-switch pauses or zero-delta spikes
    if (!Number.isFinite(rawDtSec) || rawDtSec <= 0.0005 || rawDtSec > 0.25) {
      return { tier: this.currentTier, changed: false };
    }

    const instantFps = Math.min(120, 1 / rawDtSec);
    this.smoothFps = this.smoothFps * 0.88 + instantFps * 0.12;

    if (this.cooldownSec > 0) {
      this.cooldownSec = Math.max(0, this.cooldownSec - rawDtSec);
      return { tier: this.currentTier, changed: false };
    }

    const idx = QUALITY_TIER_ORDER.indexOf(this.currentTier);
    const maxIdx = QUALITY_TIER_ORDER.indexOf(this.ceilingTier);

    // Track sustained slow frames for step-down
    if (this.smoothFps < this.severeFpsThreshold) {
      this.severeLowAccumSec += rawDtSec;
      this.lowAccumSec += rawDtSec;
      this.highAccumSec = 0;
    } else if (this.smoothFps < this.lowFpsThreshold) {
      this.lowAccumSec += rawDtSec;
      this.severeLowAccumSec = Math.max(0, this.severeLowAccumSec - rawDtSec * 0.5);
      this.highAccumSec = 0;
    } else if (this.smoothFps >= this.highFpsThreshold) {
      this.highAccumSec += rawDtSec;
      this.lowAccumSec = Math.max(0, this.lowAccumSec - rawDtSec);
      this.severeLowAccumSec = 0;
    } else {
      // Comfort band: hold current tier steadily
      this.lowAccumSec = Math.max(0, this.lowAccumSec - rawDtSec * 0.5);
      this.severeLowAccumSec = 0;
      this.highAccumSec = Math.max(0, this.highAccumSec - rawDtSec * 0.5);
    }

    if (
      idx > 0 &&
      (this.severeLowAccumSec >= this.severeStepDownDelaySec || this.lowAccumSec >= this.stepDownDelaySec)
    ) {
      this.currentTier = QUALITY_TIER_ORDER[idx - 1];
      this.resetTimers();
      return { tier: this.currentTier, changed: true, reason: 'step-down' };
    }

    if (idx < maxIdx && this.highAccumSec >= this.stepUpDelaySec) {
      this.currentTier = QUALITY_TIER_ORDER[idx + 1];
      this.resetTimers();
      return { tier: this.currentTier, changed: true, reason: 'step-up' };
    }

    return { tier: this.currentTier, changed: false };
  }

  private resetTimers(): void {
    this.lowAccumSec = 0;
    this.severeLowAccumSec = 0;
    this.highAccumSec = 0;
    this.cooldownSec = this.transitionCooldownSec;
  }
}
