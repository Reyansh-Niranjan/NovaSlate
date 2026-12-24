export type GraphicsBackend = "webgpu" | "webgl2" | "webgl" | "canvas2d" | "css";

export interface DeviceInfo {
  browser: string;
  os: string;
  isMobile: boolean;
  isTouch: boolean;
  hardwareConcurrency: number;
}

export interface GpuCapabilities {
  backend: GraphicsBackend;
  deviceInfo: DeviceInfo;
  supportsWebGPU: boolean;
  supportsWebGL2: boolean;
  supportsWebGL1: boolean;
  supportsCanvas2D: boolean;
  adapterInfo?: {
    vendor?: string;
    architecture?: string;
    description?: string;
  };
  reason: string;
}

interface AdapterWithInfo extends GPUAdapter {
  info?: GpuCapabilities["adapterInfo"];
}

function tryProbe(fn: () => boolean): boolean {
  try {
    return fn();
  } catch {
    return false;
  }
}

export function detectDeviceInfo(): DeviceInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { browser: "SSR / Headless", os: "Unknown", isMobile: false, isTouch: false, hardwareConcurrency: 4 };
  }

  const ua = navigator.userAgent || "";
  const browser = /Edg\//.test(ua)
    ? "Microsoft Edge"
    : /Chrome\//.test(ua)
      ? "Google Chrome"
      : /Firefox\//.test(ua)
        ? "Mozilla Firefox"
        : /Safari\//.test(ua)
          ? "Apple Safari"
          : /OPR\/|Opera\//.test(ua)
            ? "Opera"
            : "Unknown Browser";

  const os = /Windows/.test(ua)
    ? "Windows"
    : /Mac OS X|Macintosh/.test(ua)
      ? "macOS"
      : /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad|iPod/.test(ua)
          ? "iOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Unknown OS";

  return {
    browser,
    os,
    isMobile: /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) || window.innerWidth < 768,
    isTouch: "ontouchstart" in window || (navigator.maxTouchPoints || 0) > 0,
    hardwareConcurrency: navigator.hardwareConcurrency || 4,
  };
}

let cachedCapabilities: GpuCapabilities | null = null;
let sharedGpuDevice: GPUDevice | null = null;
let probePromise: Promise<GpuCapabilities> | null = null;

async function probeCapabilities(): Promise<GpuCapabilities> {
  const deviceInfo = detectDeviceInfo();

  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      backend: "css",
      deviceInfo,
      supportsWebGPU: false,
      supportsWebGL2: false,
      supportsWebGL1: false,
      supportsCanvas2D: false,
      reason: "Server-side rendering environment",
    };
  }

  let supportsWebGPU = false;
  let adapterInfo: GpuCapabilities["adapterInfo"];

  if ("gpu" in navigator && navigator.gpu) {
    try {
      const adapter = (await navigator.gpu.requestAdapter({ powerPreference: "low-power" })) as AdapterWithInfo | null;
      if (adapter) {
        sharedGpuDevice = await adapter.requestDevice();
        supportsWebGPU = true;
        if (adapter.info) {
          adapterInfo = {
            vendor: adapter.info.vendor,
            architecture: adapter.info.architecture,
            description: adapter.info.description,
          };
        }
      }
    } catch {
      // WebGPU unavailable or blocked on this device.
    }
  }

  let supportsWebGL2 = false;
  let supportsWebGL1 = false;
  let supportsCanvas2D = false;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    supportsWebGL2 = tryProbe(() => Boolean(canvas.getContext("webgl2", { antialias: false, depth: false })));
    supportsWebGL1 = tryProbe(() =>
      Boolean(canvas.getContext("webgl", { antialias: false, depth: false }) || canvas.getContext("experimental-webgl"))
    );
    supportsCanvas2D = tryProbe(() => Boolean(canvas.getContext("2d")));
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // Canvas creation blocked.
  }

  const [backend, reason]: [GraphicsBackend, string] =
    supportsWebGPU && sharedGpuDevice
      ? ["webgpu", `Native WebGPU active on ${deviceInfo.browser} (${deviceInfo.os})`]
      : supportsWebGL2
        ? ["webgl2", "WebGL 2.0 active"]
        : supportsWebGL1
          ? ["webgl", "WebGL 1.0 active"]
          : supportsCanvas2D
            ? ["canvas2d", "Canvas 2D fallback active"]
            : ["css", "CSS fallback active"];

  return { backend, deviceInfo, supportsWebGPU, supportsWebGL2, supportsWebGL1, supportsCanvas2D, adapterInfo, reason };
}

export async function detectGraphicsCapabilities(): Promise<GpuCapabilities> {
  if (cachedCapabilities) return cachedCapabilities;
  if (!probePromise) {
    probePromise = probeCapabilities().then((result) => {
      cachedCapabilities = result;
      return result;
    });
  }
  return probePromise;
}

export function getSharedGpuDevice(): GPUDevice | null {
  return sharedGpuDevice;
}
