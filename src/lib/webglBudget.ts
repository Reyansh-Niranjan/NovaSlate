/**
 * NovaSlate WebGL Global Context Budget Manager
 *
 * Prevents:
 * 1. Chromium's "Too many active WebGL contexts" warning and forced context eviction.
 * 2. Uncontrolled GPU memory consumption on budget laptops and mobile devices.
 * 3. Leaked WebGL buffers and contexts when components unmount.
 *
 * Author: Reyansh Niranjan
 */

import { getPerformanceTier, shouldBypassShaders, cleanCanvasMemory } from './performanceOptimizer.ts';

interface ContextEntry {
  id: string;
  timestamp: number;
  gl?: WebGLRenderingContext | WebGL2RenderingContext | null;
  canvas?: HTMLCanvasElement | null;
}

const activeContexts = new Map<string, ContextEntry>();

/**
 * Returns the maximum number of concurrent WebGL contexts permitted
 * based on the active device performance tier.
 */
export function getMaxWebGlContextBudget(): number {
  if (shouldBypassShaders()) return 0;
  const tier = getPerformanceTier();
  if (tier === 'low') return 1;
  if (tier === 'medium') return 2;
  return 4; // High-spec ceiling
}

/**
 * Attempts to reserve a WebGL context slot.
 * Returns true if permitted, false if the budget is exhausted.
 */
export function acquireWebGlSlot(id: string): boolean {
  if (shouldBypassShaders()) {
    return false;
  }

  const maxAllowed = getMaxWebGlContextBudget();

  // If already registered, refresh timestamp
  if (activeContexts.has(id)) {
    const entry = activeContexts.get(id)!;
    entry.timestamp = Date.now();
    return true;
  }

  // If budget full, evict oldest entry if allowed, or reject
  if (activeContexts.size >= maxAllowed) {
    if (maxAllowed <= 0) return false;

    // Find and evict the oldest context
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
      if (evicted) {
        releaseWebGlSlot(oldestId, evicted.gl, evicted.canvas, true);
      }
    }
  }

  activeContexts.set(id, {
    id,
    timestamp: Date.now(),
  });

  return true;
}

/**
 * Registers an instantiated WebGL context for lifecycle tracking.
 */
export function registerWebGlContext(
  id: string,
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
  canvas: HTMLCanvasElement | null
): void {
  const entry = activeContexts.get(id);
  if (entry) {
    entry.gl = gl;
    entry.canvas = canvas;
  } else {
    activeContexts.set(id, {
      id,
      timestamp: Date.now(),
      gl,
      canvas,
    });
  }
}

/**
 * Releases a WebGL context slot and explicitly frees GPU memory
 * via the standard Khronos `WEBGL_lose_context` extension.
 */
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
      const ext = contextToFree.getExtension('WEBGL_lose_context');
      ext?.loseContext();
    } catch {
      // Ignore context loss failures
    }
  }

  if (canvasToFree) {
    cleanCanvasMemory(canvasToFree);
  }

  activeContexts.delete(id);
}

/**
 * Returns current count of active WebGL contexts.
 */
export function getActiveWebGlCount(): number {
  return activeContexts.size;
}
