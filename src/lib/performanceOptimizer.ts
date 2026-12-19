/**
 * NovaSlate Client-Side Performance & RAM Optimizer
 *
 * Designed specifically for low-spec hardware:
 * - Budget laptops: Dual-core Intel Celeron/i3/i5 with integrated Intel HD Graphics (Gen 7/8/9).
 * - Low-memory mobile devices: Android / iOS devices with 2GB–4GB RAM.
 *
 * Implements hardware-adaptive profiling based on W3C Device Memory 1,
 * Hardware Concurrency, Battery Status API, and CSS Media Queries.
 *
 * Author: Reyansh Niranjan
 */

interface NetworkConnectionInfo {
  saveData?: boolean;
}

interface BatteryStatusManager {
  charging: boolean;
  level: number;
  addEventListener: (type: 'levelchange' | 'chargingchange', listener: () => void) => void;
}

interface ExtendedNavigator extends Navigator {
  deviceMemory?: number;
  connection?: NetworkConnectionInfo;
  mozConnection?: NetworkConnectionInfo;
  webkitConnection?: NetworkConnectionInfo;
  getBattery?: () => Promise<BatteryStatusManager>;
}

export type PerformanceTier = 'high' | 'medium' | 'low';
export type PerformancePreference = 'auto' | 'high' | 'eco';

export interface PerformanceMetrics {
  deviceMemory: number; // in GiB (e.g. 0.5, 1, 2, 4, 8)
  hardwareConcurrency: number; // logical cores
  isMobile: boolean;
  isBatterySaving: boolean;
  saveData: boolean;
  prefersReducedMotion: boolean;
  prefersReducedData: boolean;
  userPreference: PerformancePreference;
  effectiveTier: PerformanceTier;
  reason: string;
}

const STORAGE_KEY = 'novaslate_perf_mode';
let inMemoryPreference: PerformancePreference = 'auto';

let cachedMetrics: PerformanceMetrics | null = null;
const listeners = new Set<(tier: PerformanceTier, metrics: PerformanceMetrics) => void>();

/**
 * Safely inspects browser APIs without throwing in SSR, iframe, or legacy environments.
 */
export function detectPerformanceMetrics(): PerformanceMetrics {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    let effectiveTier: PerformanceTier = 'low';
    let reason = 'Server-side rendering environment';
    if (inMemoryPreference === 'high') {
      effectiveTier = 'high';
      reason = 'High-Performance mode manually forced by user';
    } else if (inMemoryPreference === 'eco') {
      effectiveTier = 'low';
      reason = 'Eco Mode manually forced by user';
    }
    return {
      deviceMemory: 4,
      hardwareConcurrency: 4,
      isMobile: false,
      isBatterySaving: false,
      saveData: false,
      prefersReducedMotion: false,
      prefersReducedData: false,
      userPreference: inMemoryPreference,
      effectiveTier,
      reason,
    };
  }

  // 1. W3C Device Memory (GiB) - Chrome, Edge, Opera, Chromium Android
  // Undefined in Firefox/Safari; keep numeric fallback for metrics while tracking availability.
  const nav = navigator as ExtendedNavigator;
  const rawDeviceMemory = nav.deviceMemory;
  const hasDeviceMemory = typeof rawDeviceMemory === 'number';
  const deviceMemory: number = rawDeviceMemory ?? 8;

  // 2. Hardware Concurrency (Logical CPU cores)
  const hardwareConcurrency: number = navigator.hardwareConcurrency ?? 4;

  // 3. Mobile Device Detection
  const ua = navigator.userAgent || '';
  const isMobile =
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    window.innerWidth < 768;

  // 4. Network Information API (Data Saver / Lite Mode)
  const connection = nav.connection || nav.mozConnection || nav.webkitConnection;
  const saveData: boolean = Boolean(connection?.saveData);

  // 5. CSS Media Queries (Reduced Motion / Reduced Data)
  const prefersReducedMotion =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  const prefersReducedData =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-data: reduce)').matches
      : false;

  // 6. User Persisted Preference
  let userPreference: PerformancePreference = inMemoryPreference;
  try {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'high' || stored === 'eco' || stored === 'auto') {
        userPreference = stored;
      }
    }
  } catch {
    // localStorage restricted (sandboxed iframe / private browsing)
  }

  // 7. Battery Status (sync estimate, async updated via listener)
  const isBatterySaving = cachedMetrics ? cachedMetrics.isBatterySaving : false;

  // 8. Calculate Effective Performance Tier
  let effectiveTier: PerformanceTier;
  let reason: string;

  if (userPreference === 'eco') {
    effectiveTier = 'low';
    reason = 'Eco Mode manually forced by user';
  } else if (userPreference === 'high') {
    effectiveTier = 'high';
    reason = 'High-Performance mode manually forced by user';
  } else {
    // Auto Tier Classification
    if (prefersReducedMotion) {
      effectiveTier = 'low';
      reason = 'System prefers-reduced-motion active (0% shader animations)';
    } else if (prefersReducedData || saveData) {
      effectiveTier = 'low';
      reason = 'Data Saver / reduced-data active';
    } else if (isBatterySaving) {
      effectiveTier = 'low';
      reason = 'Battery level low / power saver mode active';
    } else if ((hasDeviceMemory && deviceMemory <= 4) || hardwareConcurrency <= 2) {
      effectiveTier = 'low';
      reason = `Constrained hardware detected (${deviceMemory}GB RAM, ${hardwareConcurrency} CPU cores) -> Eco Mode active`;
    } else if (isMobile && ((hasDeviceMemory && deviceMemory <= 6) || hardwareConcurrency <= 6)) {
      effectiveTier = 'low';
      reason = `Mobile device with budget memory/CPU -> Eco Mode active`;
    } else if ((hasDeviceMemory && deviceMemory <= 8) || hardwareConcurrency <= 8) {
      effectiveTier = 'medium';
      reason = `Mid-tier device (${deviceMemory}GB RAM, ${hardwareConcurrency} cores) -> Throttled shaders active`;
    } else {
      effectiveTier = 'high';
      reason = `High-spec device (${deviceMemory}GB+ RAM, ${hardwareConcurrency} cores) -> Full WebGPU/WebGL active`;
    }
  }

  const metrics: PerformanceMetrics = {
    deviceMemory,
    hardwareConcurrency,
    isMobile,
    isBatterySaving,
    saveData,
    prefersReducedMotion,
    prefersReducedData,
    userPreference,
    effectiveTier,
    reason,
  };

  cachedMetrics = metrics;
  return metrics;
}

/**
 * Returns the active performance tier ('high' | 'medium' | 'low').
 */
export function getPerformanceTier(): PerformanceTier {
  return (cachedMetrics || detectPerformanceMetrics()).effectiveTier;
}

/**
 * Returns true if WebGL fragment shader execution should be bypassed completely.
 * When true, NovaSlate uses zero-CPU, zero-GPU vector Bayer stippling.
 */
export function shouldBypassShaders(): boolean {
  const metrics = cachedMetrics || detectPerformanceMetrics();
  return (
    metrics.effectiveTier === 'low' ||
    metrics.prefersReducedMotion ||
    metrics.prefersReducedData ||
    metrics.saveData
  );
}

/**
 * Clamps maximum canvas devicePixelRatio based on hardware tier.
 * Prevents 30MB+ canvas backing stores on Retina/High-DPI phones.
 */
export function getMaxCanvasDpr(): number {
  const tier = getPerformanceTier();
  if (tier === 'low') return 1.0;
  if (tier === 'medium') return 1.0;
  return Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.25);
}

/**
 * Sets user performance preference and updates all subscribers.
 */
export function setPerformancePreference(pref: PerformancePreference): void {
  inMemoryPreference = pref;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, pref);
    }
  } catch (err) {
    console.debug('[performanceOptimizer] Failed to persist preference:', err);
  }

  // Recalculate
  cachedMetrics = null;
  const newMetrics = detectPerformanceMetrics();

  // Notify all listeners
  listeners.forEach((fn) => {
    try {
      fn(newMetrics.effectiveTier, newMetrics);
    } catch (err) {
      console.warn('[performanceOptimizer] Listener error:', err);
    }
  });

  // Dispatch custom DOM event for decoupled components
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('novaslate:performance-changed', {
        detail: newMetrics,
      })
    );
  }
}

/**
 * Subscribes to performance tier updates.
 */
export function subscribePerformanceTier(
  callback: (tier: PerformanceTier, metrics: PerformanceMetrics) => void
): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/**
 * Releases canvas backing store memory immediately by zeroing its dimensions.
 * WHATWG Canvas spec explicitly guarantees memory deallocation when dimensions are 0.
 */
export function cleanCanvasMemory(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 0, 0);
  }
}

/**
 * Initialize background listeners (Battery Status & Media Queries).
 */
if (typeof window !== 'undefined') {
  if (typeof window.matchMedia === 'function') {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener?.('change', () => {
      cachedMetrics = null;
      const metrics = detectPerformanceMetrics();
      listeners.forEach((fn) => fn(metrics.effectiveTier, metrics));
    });
  }

  const extNav = typeof navigator !== 'undefined' ? (navigator as ExtendedNavigator) : null;
  if (extNav?.getBattery) {
    extNav
      .getBattery()
      .then((battery) => {
        const updateBattery = () => {
          const isLow = !battery.charging && battery.level <= 0.2;
          if (cachedMetrics && cachedMetrics.isBatterySaving !== isLow) {
            cachedMetrics.isBatterySaving = isLow;
            cachedMetrics = null;
            const metrics = detectPerformanceMetrics();
            listeners.forEach((fn) => fn(metrics.effectiveTier, metrics));
          }
        };
        battery.addEventListener('levelchange', updateBattery);
        battery.addEventListener('chargingchange', updateBattery);
        updateBattery();
      })
      .catch((err) => {
        console.debug('[performanceOptimizer] Battery API unavailable:', err);
      });
  }
}

/**
 * Ultra-Lean Pre-rendered Bayer 4x4 Vector Stipple Pattern (SVG Data URI).
 * Consumes 0.00% CPU, 0.00% GPU, and zero WebGL contexts.
 * Produces crisp, authentic NovaSlate matrix stippling on any screen.
 */
export const ZERO_CPU_BAYER_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8"><rect width="8" height="8" fill="%23EBF1F3"/><rect x="0" y="0" width="2" height="2" fill="%2388A9B6"/><rect x="4" y="4" width="2" height="2" fill="%2388A9B6"/><rect x="4" y="0" width="1" height="1" fill="%2388A9B6"/><rect x="0" y="4" width="1" height="1" fill="%2388A9B6"/><rect x="2" y="2" width="1" height="1" fill="%2388A9B6"/><rect x="6" y="6" width="1" height="1" fill="%2388A9B6"/></svg>`;

export const ZERO_CPU_BAYER_DARK_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 8 8"><rect width="8" height="8" fill="%230E1B22"/><rect x="0" y="0" width="2" height="2" fill="%2355717D"/><rect x="4" y="4" width="2" height="2" fill="%2355717D"/><rect x="4" y="0" width="1" height="1" fill="%2355717D"/><rect x="0" y="4" width="1" height="1" fill="%2355717D"/><rect x="2" y="2" width="1" height="1" fill="%2355717D"/><rect x="6" y="6" width="1" height="1" fill="%2355717D"/></svg>`;
