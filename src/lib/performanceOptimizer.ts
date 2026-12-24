interface NetworkConnectionInfo {
  saveData?: boolean;
}

interface BatteryStatusManager {
  charging: boolean;
  level: number;
  addEventListener: (type: "levelchange" | "chargingchange", listener: () => void) => void;
}

interface ExtendedNavigator extends Navigator {
  deviceMemory?: number;
  connection?: NetworkConnectionInfo;
  mozConnection?: NetworkConnectionInfo;
  webkitConnection?: NetworkConnectionInfo;
  getBattery?: () => Promise<BatteryStatusManager>;
}

export type PerformanceTier = "high" | "medium" | "low";
export type PerformancePreference = "auto" | "high" | "eco";

export interface PerformanceMetrics {
  deviceMemory: number;
  hardwareConcurrency: number;
  isMobile: boolean;
  isBatterySaving: boolean;
  saveData: boolean;
  prefersReducedMotion: boolean;
  prefersReducedData: boolean;
  userPreference: PerformancePreference;
  effectiveTier: PerformanceTier;
  reason: string;
}

const STORAGE_KEY = "novaslate_perf_mode";
let inMemoryPreference: PerformancePreference = "auto";
let cachedMetrics: PerformanceMetrics | null = null;
const listeners = new Set<(tier: PerformanceTier, metrics: PerformanceMetrics) => void>();

function notifyListeners(metrics: PerformanceMetrics): void {
  listeners.forEach((fn) => {
    try {
      fn(metrics.effectiveTier, metrics);
    } catch (err) {
      console.warn("[performanceOptimizer] Listener error:", err);
    }
  });
}

function readStoredPreference(): PerformancePreference {
  try {
    if (typeof localStorage === "undefined") return inMemoryPreference;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "high" || stored === "eco" || stored === "auto") return stored;
  } catch {
    // localStorage restricted in private/sandboxed contexts.
  }
  return inMemoryPreference;
}

function resolveTier(input: Omit<PerformanceMetrics, "effectiveTier" | "reason"> & { hasDeviceMemory: boolean }): {
  effectiveTier: PerformanceTier;
  reason: string;
} {
  if (input.userPreference === "eco") {
    return { effectiveTier: "low", reason: "Eco Mode manually forced by user" };
  }
  if (input.userPreference === "high") {
    return { effectiveTier: "high", reason: "High-Performance mode manually forced by user" };
  }
  if (input.prefersReducedMotion) {
    return { effectiveTier: "low", reason: "System prefers-reduced-motion active" };
  }
  if (input.prefersReducedData || input.saveData) {
    return { effectiveTier: "low", reason: "Data Saver / reduced-data active" };
  }
  if (input.isBatterySaving) {
    return { effectiveTier: "low", reason: "Battery level low / power saver mode active" };
  }
  if ((input.hasDeviceMemory && input.deviceMemory <= 4) || input.hardwareConcurrency <= 2) {
    return {
      effectiveTier: "low",
      reason: `Constrained hardware detected (${input.deviceMemory}GB RAM, ${input.hardwareConcurrency} CPU cores)`,
    };
  }
  if (input.isMobile && ((input.hasDeviceMemory && input.deviceMemory <= 6) || input.hardwareConcurrency <= 6)) {
    return { effectiveTier: "low", reason: "Mobile device with budget memory/CPU" };
  }
  if ((input.hasDeviceMemory && input.deviceMemory <= 8) || input.hardwareConcurrency <= 8) {
    return {
      effectiveTier: "medium",
      reason: `Mid-tier device (${input.deviceMemory}GB RAM, ${input.hardwareConcurrency} cores)`,
    };
  }
  return {
    effectiveTier: "high",
    reason: `High-spec device (${input.deviceMemory}GB+ RAM, ${input.hardwareConcurrency} cores)`,
  };
}

export function detectPerformanceMetrics(): PerformanceMetrics {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    const effectiveTier: PerformanceTier = inMemoryPreference === "high" ? "high" : "low";
    const reason =
      inMemoryPreference === "high"
        ? "High-Performance mode manually forced by user"
        : inMemoryPreference === "eco"
        ? "Eco Mode manually forced by user"
        : "Server-side rendering environment";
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

  const nav = navigator as ExtendedNavigator;
  const hasDeviceMemory = typeof nav.deviceMemory === "number";
  const deviceMemory = nav.deviceMemory ?? 8;
  const hardwareConcurrency = navigator.hardwareConcurrency ?? 4;
  const ua = navigator.userAgent || "";
  const isMobile =
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    window.innerWidth < 768;
  const connection = nav.connection || nav.mozConnection || nav.webkitConnection;
  const saveData = Boolean(connection?.saveData);
  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prefersReducedData =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-data: reduce)").matches;
  const userPreference = readStoredPreference();
  const isBatterySaving = cachedMetrics?.isBatterySaving ?? false;

  const { effectiveTier, reason } = resolveTier({
    deviceMemory,
    hardwareConcurrency,
    isMobile,
    isBatterySaving,
    saveData,
    prefersReducedMotion,
    prefersReducedData,
    userPreference,
    hasDeviceMemory,
  });

  cachedMetrics = {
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
  return cachedMetrics;
}

export function getPerformanceTier(): PerformanceTier {
  return (cachedMetrics || detectPerformanceMetrics()).effectiveTier;
}

export function shouldBypassShaders(): boolean {
  const metrics = cachedMetrics || detectPerformanceMetrics();
  return (
    metrics.effectiveTier === "low" ||
    metrics.prefersReducedMotion ||
    metrics.prefersReducedData ||
    metrics.saveData
  );
}

export function getMaxCanvasDpr(): number {
  if (getPerformanceTier() !== "high") return 1.0;
  return Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 1.25);
}

export function setPerformancePreference(pref: PerformancePreference): void {
  inMemoryPreference = pref;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, pref);
  } catch {
    // localStorage restricted.
  }

  cachedMetrics = null;
  notifyListeners(detectPerformanceMetrics());
}

export function subscribePerformanceTier(
  callback: (tier: PerformanceTier, metrics: PerformanceMetrics) => void
): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function cleanCanvasMemory(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

if (typeof window !== "undefined") {
  if (typeof window.matchMedia === "function") {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionQuery.addEventListener?.("change", () => {
      cachedMetrics = null;
      notifyListeners(detectPerformanceMetrics());
    });
  }

  const extNav = typeof navigator !== "undefined" ? (navigator as ExtendedNavigator) : null;
  extNav?.getBattery?.().then((battery) => {
    const updateBattery = () => {
      const isLow = !battery.charging && battery.level <= 0.2;
      if (!cachedMetrics || cachedMetrics.isBatterySaving === isLow) return;
      cachedMetrics.isBatterySaving = isLow;
      cachedMetrics = null;
      notifyListeners(detectPerformanceMetrics());
    };
    battery.addEventListener("levelchange", updateBattery);
    battery.addEventListener("chargingchange", updateBattery);
    updateBattery();
  }).catch(() => {
    // Battery API unavailable.
  });
}
