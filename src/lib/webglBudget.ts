import {
  cleanCanvasMemory,
  getPerformanceTier,
  shouldBypassShaders,
} from "./performanceOptimizer.ts";

interface ContextEntry {
  id: string;
  timestamp: number;
  gl?: WebGLRenderingContext | WebGL2RenderingContext | null;
  canvas?: HTMLCanvasElement | null;
}

const activeContexts = new Map<string, ContextEntry>();

export function getMaxWebGlContextBudget(): number {
  if (shouldBypassShaders()) return 0;
  const tier = getPerformanceTier();
  if (tier === "low") return 1;
  if (tier === "medium") return 2;
  return 4;
}

export function acquireWebGlSlot(id: string): boolean {
  if (shouldBypassShaders()) return false;

  const existing = activeContexts.get(id);
  if (existing) {
    existing.timestamp = Date.now();
    return true;
  }

  const maxAllowed = getMaxWebGlContextBudget();
  if (activeContexts.size >= maxAllowed) {
    let oldestId: string | null = null;
    let oldestTime = Infinity;
    for (const [key, entry] of activeContexts.entries()) {
      if (entry.timestamp < oldestTime) {
        oldestTime = entry.timestamp;
        oldestId = key;
      }
    }
    if (oldestId) {
      const evicted = activeContexts.get(oldestId);
      releaseWebGlSlot(oldestId, evicted?.gl, evicted?.canvas, true);
    }
  }

  activeContexts.set(id, { id, timestamp: Date.now() });
  return true;
}

export function registerWebGlContext(
  id: string,
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
  canvas: HTMLCanvasElement | null
): void {
  const entry = activeContexts.get(id);
  if (entry) {
    entry.gl = gl;
    entry.canvas = canvas;
    return;
  }
  activeContexts.set(id, { id, timestamp: Date.now(), gl, canvas });
}

export function releaseWebGlSlot(
  id: string,
  gl?: WebGLRenderingContext | WebGL2RenderingContext | null,
  canvas?: HTMLCanvasElement | null,
  evict = false
): void {
  const entry = activeContexts.get(id);
  const contextToFree = gl || entry?.gl;
  const canvasToFree = canvas || entry?.canvas;

  if (evict && contextToFree && !contextToFree.isContextLost()) {
    try {
      contextToFree.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Ignore context loss errors during eviction.
    }
  }

  if (canvasToFree) cleanCanvasMemory(canvasToFree);
  activeContexts.delete(id);
}

export function getActiveWebGlCount(): number {
  return activeContexts.size;
}
