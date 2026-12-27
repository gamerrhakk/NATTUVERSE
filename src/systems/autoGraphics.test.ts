import test from 'node:test';
import assert from 'node:assert/strict';
import { AutoGraphicsController, detectInitialTier } from './autoGraphics';
import { computeChunkVisibility } from '../world/chunkStreamer';
import { QUALITY_PROFILES } from '../data/sources';
import { migrateSave } from './saveSystem';

test('detectInitialTier tunes safely for budget Android phones and 4 GB laptops', () => {
  assert.equal(detectInitialTier({ isSoftwareGl: true, deviceMemoryGb: 16 }), 'lite');
  assert.equal(detectInitialTier({ isSoftwareGl: false, deviceMemoryGb: 2 }), 'lite');
  assert.equal(detectInitialTier({ isSoftwareGl: false, deviceMemoryGb: 4, isNarrowViewport: true }), 'balanced');
  assert.equal(detectInitialTier({ isSoftwareGl: false, deviceMemoryGb: 4, hardwareConcurrency: 4 }), 'balanced');
  assert.equal(detectInitialTier({ isSoftwareGl: false, deviceMemoryGb: 8, hardwareConcurrency: 8 }), 'high');
});

test('Medium (balanced) preset uses crisp simple colors with shadows disabled for low-end smoothness', () => {
  assert.equal(QUALITY_PROFILES.balanced.label, 'Medium');
  assert.equal(QUALITY_PROFILES.balanced.shadowsEnabled, false);
  assert.equal(QUALITY_PROFILES.balanced.simpleColors, true);
  assert.equal(QUALITY_PROFILES.balanced.pixelRatioCap, 1.0);
  assert.equal(QUALITY_PROFILES.high.shadowsEnabled, true);
});

test('AutoGraphicsController steps down after sustained slow frames and respects menu pause', () => {
  const ctrl = new AutoGraphicsController('auto', { isSoftwareGl: false, deviceMemoryGb: 8, hardwareConcurrency: 8 });
  assert.equal(ctrl.getTier(), 'high');

  // Menu frames must never downgrade tier
  for (let i = 0; i < 120; i++) {
    const d = ctrl.sampleFrame(0.08, false);
    assert.equal(d.changed, false);
  }

  // Drain initial cooldown and sustain ~15 FPS during gameplay
  let steppedDown = false;
  for (let i = 0; i < 180; i++) {
    const d = ctrl.sampleFrame(1 / 15, true);
    if (d.changed && d.reason === 'step-down') {
      steppedDown = true;
      assert.equal(d.tier, 'balanced');
      break;
    }
  }
  assert.equal(steppedDown, true);
});

test('AutoGraphicsController caps step-up on 4 GB devices and stays locked in manual mode', () => {
  const budget = new AutoGraphicsController('auto', { isSoftwareGl: false, deviceMemoryGb: 4, isNarrowViewport: false });
  assert.equal(budget.getTier(), 'balanced');

  // Step up once from balanced -> high at steady 60 FPS
  let steppedUp = false;
  for (let i = 0; i < 2000; i++) {
    const d = budget.sampleFrame(1 / 60, true);
    if (d.changed && d.reason === 'step-up') {
      steppedUp = true;
      assert.equal(d.tier, 'high');
      break;
    }
  }
  assert.equal(steppedUp, true);

  // Should NOT jump to ultra on a 4 GB device
  for (let i = 0; i < 2000; i++) {
    const d = budget.sampleFrame(1 / 60, true);
    assert.notEqual(d.tier, 'ultra');
  }

  // Manual lock ignores slow frames
  budget.setMode('lite');
  assert.equal(budget.getTier(), 'lite');
  for (let i = 0; i < 300; i++) {
    const d = budget.sampleFrame(1 / 10, true);
    assert.equal(d.changed, false);
    assert.equal(d.tier, 'lite');
  }
});

test('computeChunkVisibility activates nearby chunks, prefetches ahead, and culls distant chunks', () => {
  const registered = [
    'c_128m_0_0',
    'c_128m_1_0',
    'c_128m_2_0',
    'c_128m_3_0',
    'c_128m_-2_0',
    'c_128m_0_3',
  ];
  const plan = computeChunkVisibility(registered, 10, 10, 12, 0, 1, 128);
  assert.equal(plan.center.chunkId, 'c_128m_0_0');
  assert.equal(plan.states.get('c_128m_0_0'), 'active');
  assert.equal(plan.states.get('c_128m_1_0'), 'active');
  assert.equal(plan.states.get('c_128m_2_0'), 'prefetched');
  assert.equal(plan.states.get('c_128m_3_0'), 'culled');
  assert.equal(plan.states.get('c_128m_-2_0'), 'culled');
  assert.equal(plan.states.get('c_128m_0_3'), 'culled');
  assert.equal(plan.stats.activeChunks, 2);
  assert.equal(plan.stats.prefetchedChunks, 1);
  assert.equal(plan.stats.culledChunks, 3);
  assert.equal(plan.stats.totalChunks, 6);
});

test('migrateSave defaults legacy saves without qualityMode to auto', () => {
  const migrated = migrateSave({ version: 1, qualityTier: 'high' });
  assert.equal(migrated.qualityMode, 'auto');
  assert.equal(migrated.qualityTier, 'high');
  const explicit = migrateSave({ version: 1, qualityMode: 'lite', qualityTier: 'lite' });
  assert.equal(explicit.qualityMode, 'lite');
});
