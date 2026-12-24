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
  info?: {
    vendor?: string;
    architecture?: string;
    description?: string;
  };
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
    return {
      browser: "SSR / Headless",
      os: "Unknown",
      isMobile: false,
      isTouch: false,
      hardwareConcurrency: 4,
    };
  }

  const ua = navigator.userAgent || "";
  let browser = "Unknown Browser";
  if (/Edg\//.test(ua)) browser = "Microsoft Edge";
  else if (/Chrome\//.test(ua)) browser = "Google Chrome";
  else if (/Firefox\//.test(ua)) browser = "Mozilla Firefox";
  else if (/Safari\//.test(ua)) browser = "Apple Safari";
  else if (/OPR\/|Opera\//.test(ua)) browser = "Opera";

  let os = "Unknown OS";
  if (/Windows/.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/.test(ua)) os = "macOS";
  else if (/Android/.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Linux/.test(ua)) os = "Linux";

  const isMobile =
    /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    window.innerWidth < 768;
  const isTouch = "ontouchstart" in window || (navigator.maxTouchPoints || 0) > 0;

  return {
    browser,
    os,
    isMobile,
    isTouch,
    hardwareConcurrency: navigator.hardwareConcurrency || 4,
  };
}

let cachedCapabilities: GpuCapabilities | null = null;
let sharedGpuDevice: GPUDevice | null = null;
let probePromise: Promise<GpuCapabilities> | null = null;

export async function detectGraphicsCapabilities(): Promise<GpuCapabilities> {
  if (cachedCapabilities) return cachedCapabilities;
  if (probePromise) return probePromise;

  probePromise = (async () => {
    const deviceInfo = detectDeviceInfo();

    if (typeof window === "undefined" || typeof document === "undefined") {
      cachedCapabilities = {
        backend: "css",
        deviceInfo,
        supportsWebGPU: false,
        supportsWebGL2: false,
        supportsWebGL1: false,
        supportsCanvas2D: false,
        reason: "Server-side rendering environment",
      };
      return cachedCapabilities;
    }

    let supportsWebGPU = false;
    let adapterInfo: GpuCapabilities["adapterInfo"];

    if ("gpu" in navigator && navigator.gpu) {
      try {
        const adapter = (await navigator.gpu.requestAdapter({
          powerPreference: "low-power",
        })) as AdapterWithInfo | null;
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
      const probeCanvas = document.createElement("canvas");
      probeCanvas.width = 2;
      probeCanvas.height = 2;
      supportsWebGL2 = tryProbe(() =>
        Boolean(probeCanvas.getContext("webgl2", { antialias: false, depth: false }))
      );
      supportsWebGL1 = tryProbe(() =>
        Boolean(
          probeCanvas.getContext("webgl", { antialias: false, depth: false }) ||
            probeCanvas.getContext("experimental-webgl")
        )
      );
      supportsCanvas2D = tryProbe(() => Boolean(probeCanvas.getContext("2d")));
      probeCanvas.width = 0;
      probeCanvas.height = 0;
    } catch {
      // Canvas creation blocked by browser/extension.
    }

    let backend: GraphicsBackend;
    let reason: string;

    if (supportsWebGPU && sharedGpuDevice) {
      backend = "webgpu";
      reason = `Native WebGPU hardware acceleration supported on ${deviceInfo.browser} (${deviceInfo.os})`;
    } else if (supportsWebGL2) {
      backend = "webgl2";
      reason = `WebGL 2.0 active (WebGPU not available on this browser)`;
    } else if (supportsWebGL1) {
      backend = "webgl";
      reason = "WebGL 1.0 active (WebGL 2.0 unsupported)";
    } else if (supportsCanvas2D) {
      backend = "canvas2d";
      reason = "Canvas 2D fallback active (WebGL disabled or blocked)";
    } else {
      backend = "css";
      reason = "CSS fallback active";
    }

    cachedCapabilities = {
      backend,
      deviceInfo,
      supportsWebGPU,
      supportsWebGL2,
      supportsWebGL1,
      supportsCanvas2D,
      adapterInfo,
      reason,
    };

    return cachedCapabilities;
  })();

  return probePromise;
}

export function getSharedGpuDevice(): GPUDevice | null {
  return sharedGpuDevice;
}
