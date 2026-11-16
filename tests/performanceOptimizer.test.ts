import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  detectPerformanceMetrics,
  getPerformanceTier,
  shouldBypassShaders,
  getMaxCanvasDpr,
  setPerformancePreference,
  subscribePerformanceTier,
  cleanCanvasMemory,
  type PerformanceTier,
} from '../src/lib/performanceOptimizer.ts';
import {
  acquireWebGlSlot,
  releaseWebGlSlot,
  getActiveWebGlCount,
  getMaxWebGlContextBudget,
} from '../src/lib/webglBudget.ts';

describe('Performance & RAM Optimizer Subsystem', () => {
  test('detectPerformanceMetrics returns complete metrics without throwing in SSR/Node', () => {
    const metrics = detectPerformanceMetrics();
    assert.ok(typeof metrics.deviceMemory === 'number', 'deviceMemory must be number');
    assert.ok(metrics.deviceMemory >= 0.25, 'deviceMemory must be >= 0.25');
    assert.ok(typeof metrics.hardwareConcurrency === 'number', 'hardwareConcurrency must be number');
    assert.ok(metrics.hardwareConcurrency >= 1, 'hardwareConcurrency must be >= 1');
    assert.ok(typeof metrics.isMobile === 'boolean', 'isMobile must be boolean');
    assert.ok(typeof metrics.isBatterySaving === 'boolean', 'isBatterySaving must be boolean');
    assert.ok(['high', 'medium', 'low'].includes(metrics.effectiveTier), 'effectiveTier must be valid');
    assert.ok(typeof metrics.reason === 'string' && metrics.reason.length > 0, 'reason must not be empty');
  });

  test('setPerformancePreference toggles tiers and notifies subscribers', () => {
    let notifiedTier: PerformanceTier | null = null;
    const unsubscribe = subscribePerformanceTier((tier) => {
      notifiedTier = tier;
    });

    // 1. Force Eco Mode
    setPerformancePreference('eco');
    assert.strictEqual(getPerformanceTier(), 'low', 'Setting eco must force tier low');
    assert.strictEqual(shouldBypassShaders(), true, 'Eco mode must bypass shaders');
    assert.strictEqual(notifiedTier, 'low', 'Subscriber must receive low tier notification');

    // 2. Force High Mode
    setPerformancePreference('high');
    assert.strictEqual(getPerformanceTier(), 'high', 'Setting high must force tier high');
    assert.strictEqual(shouldBypassShaders(), false, 'High mode should not bypass shaders');
    assert.strictEqual(notifiedTier, 'high', 'Subscriber must receive high tier notification');

    // 3. Reset to Auto
    setPerformancePreference('auto');
    assert.ok(['high', 'medium', 'low'].includes(getPerformanceTier()), 'Auto must resolve valid tier');

    unsubscribe();
  });

  test('getMaxCanvasDpr returns bounded DPR scale', () => {
    setPerformancePreference('eco');
    assert.strictEqual(getMaxCanvasDpr(), 1.0, 'Eco mode must clamp DPR to 1.0');

    setPerformancePreference('high');
    const highDpr = getMaxCanvasDpr();
    assert.ok(highDpr <= 1.25, 'High mode DPR must never exceed 1.25 ceiling');

    setPerformancePreference('auto');
  });

  test('cleanCanvasMemory safely zeroes canvas dimensions without throwing on null', () => {
    assert.doesNotThrow(() => {
      cleanCanvasMemory(null);
    });
  });

  test('webglBudget manages context acquisition and release limits', () => {
    // Force high mode to test multi-slot budgeting
    setPerformancePreference('high');
    const budget = getMaxWebGlContextBudget();
    assert.ok(budget >= 2, 'High tier budget must be at least 2');

    const slot1 = acquireWebGlSlot('test_canvas_1');
    assert.strictEqual(slot1, true, 'First slot acquisition must succeed');

    const slot2 = acquireWebGlSlot('test_canvas_2');
    assert.strictEqual(slot2, true, 'Second slot acquisition must succeed');

    releaseWebGlSlot('test_canvas_1');
    releaseWebGlSlot('test_canvas_2');

    // Force eco mode: budget should be 0 (all WebGL bypassed)
    setPerformancePreference('eco');
    const ecoBudget = getMaxWebGlContextBudget();
    assert.strictEqual(ecoBudget, 0, 'Eco mode budget must be 0');
    const ecoSlot = acquireWebGlSlot('test_canvas_eco');
    assert.strictEqual(ecoSlot, false, 'Acquiring WebGL slot in Eco mode must be rejected');

    setPerformancePreference('auto');
  });
});
