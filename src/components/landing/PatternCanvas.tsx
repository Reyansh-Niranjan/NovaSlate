import React, { useEffect, useRef, useState, useId } from 'react';
import { detectGraphicsCapabilities, getSharedGpuDevice } from '@/lib/gpuDetector';
import {
  getPerformanceTier,
  shouldBypassShaders,
  getMaxCanvasDpr,
  cleanCanvasMemory,
  subscribePerformanceTier,
  type PerformanceTier,
} from '@/lib/performanceOptimizer';
import {
  acquireWebGlSlot,
  registerWebGlContext,
  releaseWebGlSlot,
} from '@/lib/webglBudget';

export interface PatternCanvasProps {
  immediate?: boolean;
  staticFlow?: boolean;
  className?: string;
}

// ---------------------------------------------------------------------------
// WGSL Shader (WebGPU Tier 1)
// ---------------------------------------------------------------------------
const WGSL_SHADER = `
struct Uniforms {
  time: f32,
  pixelRatio: f32,
  fade: f32,
  pad: f32,
  resolution: vec2f,
  pad2: vec2f,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex
fn vs_main(@builtin(vertex_index) index: u32) -> VertexOutput {
  var pos = array<vec2f, 6>(
    vec2f(-1.0, -1.0),
    vec2f( 1.0, -1.0),
    vec2f(-1.0,  1.0),
    vec2f(-1.0,  1.0),
    vec2f( 1.0, -1.0),
    vec2f( 1.0,  1.0)
  );
  var out: VertexOutput;
  out.position = vec4f(pos[index], 0.0, 1.0);
  out.uv = pos[index] * 0.5 + vec2f(0.5);
  return out;
}

fn hash21(p_in: vec2f) -> f32 {
  var p = fract(p_in * vec2f(127.1, 311.7));
  p += dot(p, vec2f(p.y, p.x) + 19.19);
  return fract(p.x * p.y);
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let a = hash21(i);
  let b = hash21(i + vec2f(1.0, 0.0));
  let c = hash21(i + vec2f(0.0, 1.0));
  let d = hash21(i + vec2f(1.0, 1.0));
  let u_smooth = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u_smooth.x) + (c - a) * u_smooth.y * (1.0 - u_smooth.x) + (d - b) * u_smooth.x * u_smooth.y;
}

fn fbm(p_in: vec2f, time: f32) -> f32 {
  var p = p_in;
  var value: f32 = 0.0;
  var amplitude: f32 = 0.5;
  let phase = time * 0.015;
  for (var i = 0; i < 2; i++) {
    value += amplitude * noise(p);
    let fi = phase + f32(i) * 0.5;
    p = p * 1.5 + vec2f(12.7 + cos(fi) * 0.5, 4.3 + sin(fi) * 0.5);
    amplitude *= 0.5;
  }
  return value;
}

fn shapeNoise(p: vec2f, time: f32) -> f32 {
  let val = fbm(p + vec2f(7.1, -3.9), time);
  let offset = (vec2f(val, val) - 0.5) * 3.0;
  return fbm(p + offset, time);
}

fn bayer4(pixelPos: vec2f) -> f32 {
  let p = pixelPos - 4.0 * floor(pixelPos / 4.0);
  let p2 = p - 2.0 * floor(p / 2.0);
  let p4 = floor(p * 0.5);
  let inner = 2.0 * (p2.x + p2.y - 2.0 * p2.x * p2.y) + p2.y;
  let outer = 2.0 * (p4.x + p4.y - 2.0 * p4.x * p4.y) + p4.y;
  return (4.0 * inner + outer) / 16.0;
}

@fragment
fn fs_main(in: VertexOutput) -> @location(0) vec4f {
  let blockSize = 2.5 * u.pixelRatio;
  let blockCoord = floor(in.position.xy / blockSize);
  let blockCenter = (blockCoord + 0.5) * blockSize;
  let blockUv = blockCenter / u.resolution;
  var centeredUv = blockUv - 0.5;
  centeredUv.x *= u.resolution.x / max(u.resolution.y, 1.0);

  let t = u.time * 0.03;
  let flow = vec2f(t, -t * 0.65);
  let noiseUv = vec2f(centeredUv.x * 1.5, centeredUv.y * 1.5 * 0.45) + flow;

  var base = shapeNoise(noiseUv, u.time);
  base = (base - 0.5) * 6.0 + 0.5;
  base *= 1.5;
  base = clamp(base, 0.0, 1.0);

  let threshold = (bayer4(blockCoord) - 0.5) * 2.0;
  let dithered = step(0.5, clamp(base + threshold, 0.0, 1.0));

  let darkColor  = vec3f(0.533, 0.663, 0.714); // #88A9B6 (Slate Blue)
  let lightColor = vec3f(0.871, 0.894, 0.902); // #DEE4E6 (Pale Slate)
  let cleanBg    = vec3f(0.922, 0.945, 0.953); // #EBF1F3

  let patternColor = mix(darkColor, lightColor, dithered);
  let finalColor = mix(cleanBg, patternColor, u.fade);

  return vec4f(finalColor, 1.0);
}
`;

// ---------------------------------------------------------------------------
// GLSL Shaders (WebGL Tier 2)
// ---------------------------------------------------------------------------
const GLSL_VS = `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main () {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const GLSL_FS = `
  precision highp float;

  varying vec2 vUv;
  uniform float u_time;
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  uniform float u_fade;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p.yx + 19.19);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  float fbm(vec2 p, float time) {
    float value = 0.0;
    float amplitude = 0.5;
    float phase = time * 0.015;
    for (int i = 0; i < 2; i++) {
      value += amplitude * noise(p);
      float fi = phase + float(i) * 0.5;
      p = p * 1.5 + vec2(12.7 + cos(fi) * 0.5, 4.3 + sin(fi) * 0.5);
      amplitude *= 0.5;
    }
    return value;
  }

  float shapeNoise(vec2 p, float time) {
    vec2 offset = vec2(fbm(p + vec2(7.1, -3.9), time) - 0.5) * 3.0;
    return fbm(p + offset, time);
  }

  float bayer4(vec2 pixelPos) {
    vec2 p  = mod(pixelPos, 4.0);
    vec2 p2 = mod(p, 2.0);
    vec2 p4 = floor(p * 0.5);
    float inner = 2.0 * (p2.x + p2.y - 2.0 * p2.x * p2.y) + p2.y;
    float outer = 2.0 * (p4.x + p4.y - 2.0 * p4.x * p4.y) + p4.y;
    return (4.0 * inner + outer) / 16.0;
  }

  void main () {
    float blockSize = 2.5 * u_pixelRatio;
    vec2 blockCoord = floor(gl_FragCoord.xy / blockSize);
    vec2 blockCenter = (blockCoord + 0.5) * blockSize;
    vec2 blockUv = blockCenter / u_resolution.xy;
    vec2 centeredUv = blockUv - 0.5;
    centeredUv.x *= u_resolution.x / max(u_resolution.y, 1.0);

    float t = u_time * 0.03;
    vec2 flow = vec2(t, -t * 0.65);
    vec2 noiseUv = vec2(centeredUv.x * 1.5, centeredUv.y * 1.5 * 0.45) + flow;

    float base = shapeNoise(noiseUv, u_time);
    base = (base - 0.5) * 6.0 + 0.5;
    base *= 1.5;
    base = clamp(base, 0.0, 1.0);

    float threshold = (bayer4(blockCoord) - 0.5) * 2.0;
    float dithered = step(0.5, clamp(base + threshold, 0.0, 1.0));

    vec3 darkColor  = vec3(0.533, 0.663, 0.714); // #88A9B6
    vec3 lightColor = vec3(0.871, 0.894, 0.902); // #DEE4E6
    vec3 cleanBg    = vec3(0.922, 0.945, 0.953); // #EBF1F3

    vec3 patternColor = mix(darkColor, lightColor, dithered);
    vec3 finalColor = mix(cleanBg, patternColor, u_fade);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const PatternCanvas: React.FC<PatternCanvasProps> = ({
  immediate = true,
  staticFlow = false,
  className = "ns-fluid__canvas b-fluid__canvas pointer-events-none absolute inset-0 w-full h-full block"
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawId = useId();
  const instanceId = useRef('pc_' + rawId.replace(/:/g, '_')).current;
  const [, setTierState] = useState<PerformanceTier>(getPerformanceTier());

  useEffect(() => {
    // Listen for global performance tier changes (e.g. Eco mode toggle)
    const unsubscribe = subscribePerformanceTier((newTier) => {
      setTierState(newTier);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cleanup: (() => void) | undefined;
    let isCancelled = false;

    const tier = getPerformanceTier();
    const bypassShaders = shouldBypassShaders();
    const isMobile = window.innerWidth < 768;
    const isStatic = staticFlow || bypassShaders || tier === 'low';
    const dpr = getMaxCanvasDpr();

    // -------------------------------------------------------------------------
    // Tier 3 & Eco: 2D Canvas Bayer Fallback (0% CPU, 0% GPU, 0 WebGL Contexts)
    // -------------------------------------------------------------------------
    const try2DFallback = (): (() => void) | null => {
      try {
        const ctx2d = canvas.getContext('2d');
        if (!ctx2d) return null;

        const fract = (x: number) => x - Math.floor(x);
        const hash21 = (px: number, py: number) => {
          let x = fract(px * 127.1);
          let y = fract(py * 311.7);
          const d = x * y + y * x + (x + y) * 19.19;
          x += d;
          y += d;
          return fract(x * y);
        };
        const valueNoise = (px: number, py: number) => {
          const ix = Math.floor(px);
          const iy = Math.floor(py);
          const fx = px - ix;
          const fy = py - iy;
          const ux = fx * fx * (3 - 2 * fx);
          const uy = fy * fy * (3 - 2 * fy);
          const a = hash21(ix, iy);
          const b = hash21(ix + 1, iy);
          const c = hash21(ix, iy + 1);
          const d = hash21(ix + 1, iy + 1);
          return a + (b - a) * ux + (c - a) * uy * (1 - ux) + (d - b) * ux * uy;
        };
        const fbm2 = (px: number, py: number) => {
          let x = px;
          let y = py;
          let value = 0;
          let amp = 0.5;
          for (let i = 0; i < 2; i++) {
            value += amp * valueNoise(x, y);
            const fi = i * 0.5;
            x = x * 1.5 + 12.7 + Math.cos(fi) * 0.5;
            y = y * 1.5 + 4.3 + Math.sin(fi) * 0.5;
            amp *= 0.5;
          }
          return value;
        };
        const bayer4 = (bx: number, by: number) => {
          const px = bx - 4 * Math.floor(bx / 4);
          const py = by - 4 * Math.floor(by / 4);
          const p2x = px - 2 * Math.floor(px / 2);
          const p2y = py - 2 * Math.floor(py / 2);
          const p4x = Math.floor(px * 0.5);
          const p4y = Math.floor(py * 0.5);
          const inner = 2 * (p2x + p2y - 2 * p2x * p2y) + p2y;
          const outer = 2 * (p4x + p4y - 2 * p4x * p4y) + p4y;
          return (4 * inner + outer) / 16;
        };

        const draw2DFallback = () => {
          const parent = canvas.parentElement;
          const w = Math.max(1, Math.floor(parent?.clientWidth || window.innerWidth));
          const h = Math.max(1, Math.floor(parent?.clientHeight || window.innerHeight));
          canvas.width = w;
          canvas.height = h;

          const blockSize = 2.5;
          const cols = Math.max(1, Math.ceil(w / blockSize));
          const rows = Math.max(1, Math.ceil(h / blockSize));
          const aspect = w / Math.max(h, 1);

          const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
          const dr = isDark ? 27 : 136;
          const dg = isDark ? 46 : 169;
          const db = isDark ? 55 : 182;
          const lr = isDark ? 85 : 222;
          const lg = isDark ? 113 : 228;
          const lb = isDark ? 125 : 230;

          const tile = document.createElement('canvas');
          tile.width = cols;
          tile.height = rows;
          const tCtx = tile.getContext('2d');
          if (tCtx) {
            const imgData = tCtx.createImageData(cols, rows);
            const data = imgData.data;
            for (let by = 0; by < rows; by++) {
              const uvY = ((by + 0.5) * blockSize) / h - 0.5;
              const ny = uvY * 1.5 * 0.45;
              for (let bx = 0; bx < cols; bx++) {
                const uvX = (((bx + 0.5) * blockSize) / w - 0.5) * aspect;
                const nx = uvX * 1.5;
                const warp = (fbm2(nx + 7.1, ny - 3.9) - 0.5) * 3.0;
                let base = fbm2(nx + warp, ny + warp);
                base = ((base - 0.5) * 6.0 + 0.5) * 1.5;
                if (base < 0) base = 0;
                else if (base > 1) base = 1;
                const threshold = (bayer4(bx, by) - 0.5) * 2.0;
                const isLight = base + threshold >= 0.5;
                const idx = (by * cols + bx) * 4;
                data[idx] = isLight ? lr : dr;
                data[idx + 1] = isLight ? lg : dg;
                data[idx + 2] = isLight ? lb : db;
                data[idx + 3] = 255;
              }
            }
            tCtx.putImageData(imgData, 0, 0);
            ctx2d.imageSmoothingEnabled = false;
            ctx2d.drawImage(tile, 0, 0, cols, rows, 0, 0, w, h);
            tile.width = 0;
            tile.height = 0;
          }
        };

        draw2DFallback();
        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
          resizeObserver = new ResizeObserver(draw2DFallback);
          resizeObserver.observe(canvas.parentElement);
        }
        window.addEventListener('resize', draw2DFallback);
        return () => {
          resizeObserver?.disconnect();
          window.removeEventListener('resize', draw2DFallback);
          cleanCanvasMemory(canvas);
        };
      } catch (err) {
        console.warn('[PatternCanvas] 2D fallback failed:', err);
        return null;
      }
    };

    // Static flows and eco/low-tier devices use the 2D Bayer fallback so only
    // the animated Hero canvas holds a WebGPU/WebGL context.
    if (bypassShaders || isStatic) {
      const fallbackCleanup = try2DFallback();
      if (fallbackCleanup) {
        cleanup = fallbackCleanup;
        return () => {
          cleanup?.();
        };
      }
    }

    // -------------------------------------------------------------------------
    // Tier 1: WebGPU Renderer (Native modern hardware)
    // -------------------------------------------------------------------------
    const tryWebGPU = async (): Promise<(() => void) | null> => {
      try {
        let device = getSharedGpuDevice();
        if (!device && typeof navigator !== 'undefined' && 'gpu' in navigator && navigator.gpu) {
          const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
          if (adapter) {
            device = await adapter.requestDevice();
          }
        }
        if (!device) return null;
        if (isCancelled) return null;

        const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
        if (!context) return null;

        const gpu = (navigator as Navigator & { gpu?: GPU }).gpu;
        if (!gpu) return null;
        const format = gpu.getPreferredCanvasFormat();
        context.configure({
          device,
          format,
          alphaMode: 'premultiplied',
        });

        const shaderModule = device.createShaderModule({ code: WGSL_SHADER });
        const gpuUsage = (globalThis as { GPUBufferUsage?: { UNIFORM: number; COPY_DST: number } }).GPUBufferUsage;
        const uniformBuffer = device.createBuffer({
          size: 32,
          usage: (gpuUsage?.UNIFORM ?? 0x0040) | (gpuUsage?.COPY_DST ?? 0x0008),
        });

        const pipeline = device.createRenderPipeline({
          layout: 'auto',
          vertex: {
            module: shaderModule,
            entryPoint: 'vs_main',
          },
          fragment: {
            module: shaderModule,
            entryPoint: 'fs_main',
            targets: [{ format }],
          },
          primitive: {
            topology: 'triangle-list',
          },
        });

        const bindGroup = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
        });

        const getCanvasSize = () => {
          const parent = canvas.parentElement;
          const rawW = parent?.clientWidth || window.innerWidth;
          const rawH = parent?.clientHeight || window.innerHeight;
          return {
            w: Math.max(0, Math.floor(rawW * dpr)),
            h: Math.max(0, Math.floor(rawH * dpr)),
          };
        };

        const initialSize = getCanvasSize();
        let width = (canvas.width = initialSize.w);
        let height = (canvas.height = initialSize.h);

        const startTime = performance.now();
        let lastRenderTime = 0;
        let animationFrameId = 0;
        let isVisible = true;
        let isTabActive = typeof document !== 'undefined' ? document.visibilityState === 'visible' : true;

        const handleResize = () => {
          if (isCancelled) return;
          const { w: targetWidth, h: targetHeight } = getCanvasSize();
          if (targetWidth <= 0 || targetHeight <= 0) return;
          if (width !== targetWidth || height !== targetHeight) {
            width = canvas.width = targetWidth;
            height = canvas.height = targetHeight;
            if (isStatic) render();
          }
        };

        const handleVisibility = () => {
          isTabActive = document.visibilityState === 'visible';
          if (isTabActive && isVisible && !isStatic) {
            cancelAnimationFrame(animationFrameId);
            render();
          } else {
            cancelAnimationFrame(animationFrameId);
          }
        };

        window.addEventListener('resize', handleResize);
        document.addEventListener('visibilitychange', handleVisibility);

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
          resizeObserver = new ResizeObserver(handleResize);
          resizeObserver.observe(canvas.parentElement);
        }

        const uniformData = new Float32Array(8);

        const render = () => {
          if (isCancelled || !isVisible || !isTabActive) return;

          if (width <= 0 || height <= 0 || canvas.width <= 0 || canvas.height <= 0) {
            const { w, h } = getCanvasSize();
            if (w <= 0 || h <= 0) {
              if (!isStatic && isTabActive) {
                animationFrameId = requestAnimationFrame(render);
              }
              return;
            }
            width = canvas.width = w;
            height = canvas.height = h;
          }

          const now = performance.now();
          const fpsInterval = tier === 'medium' || isMobile ? 50 : 25;
          if (!isStatic && now - lastRenderTime < fpsInterval) {
            animationFrameId = requestAnimationFrame(render);
            return;
          }
          lastRenderTime = now;

          const elapsed = (now - startTime) * 0.001;
          let fade = 1.0;
          if (!immediate && !isStatic) {
            const progress = Math.min(1.0, elapsed / 0.6);
            fade = progress * progress * (3.0 - 2.0 * progress);
          }

          uniformData[0] = isStatic ? 0.0 : elapsed;
          uniformData[1] = dpr;
          uniformData[2] = fade;
          uniformData[3] = 0;
          uniformData[4] = width;
          uniformData[5] = height;
          uniformData[6] = 0;
          uniformData[7] = 0;

          device.queue.writeBuffer(uniformBuffer, 0, uniformData);

          try {
            const commandEncoder = device.createCommandEncoder();
            const textureView = context.getCurrentTexture().createView();
            const renderPass = commandEncoder.beginRenderPass({
              colorAttachments: [{
                view: textureView,
                clearValue: { r: 0.922, g: 0.945, b: 0.953, a: 1.0 },
                loadOp: 'clear',
                storeOp: 'store',
              }],
            });
            renderPass.setPipeline(pipeline);
            renderPass.setBindGroup(0, bindGroup);
            renderPass.draw(6);
            renderPass.end();
            device.queue.submit([commandEncoder.finish()]);
          } catch (err) {
            console.debug('[PatternCanvas] WebGPU render pass skipped:', err);
          }

          if (!isStatic && isTabActive) {
            animationFrameId = requestAnimationFrame(render);
          }
        };

        const observer = new IntersectionObserver(
          ([entry]) => {
            isVisible = entry.isIntersecting;
            if (isVisible && isTabActive) {
              cancelAnimationFrame(animationFrameId);
              render();
            } else {
              cancelAnimationFrame(animationFrameId);
            }
          },
          { threshold: 0.05 }
        );
        observer.observe(canvas);

        if (isCancelled) {
          observer.disconnect();
          resizeObserver?.disconnect();
          window.removeEventListener('resize', handleResize);
          document.removeEventListener('visibilitychange', handleVisibility);
          uniformBuffer.destroy();
          cleanCanvasMemory(canvas);
          return null;
        }

        render();

        return () => {
          cancelAnimationFrame(animationFrameId);
          observer.disconnect();
          resizeObserver?.disconnect();
          window.removeEventListener('resize', handleResize);
          document.removeEventListener('visibilitychange', handleVisibility);
          uniformBuffer.destroy();
          cleanCanvasMemory(canvas);
        };
      } catch (err) {
        console.warn('[PatternCanvas] WebGPU initialization failed:', err);
        return null;
      }
    };

    // -------------------------------------------------------------------------
    // Tier 2: WebGL Renderer (WebGL 2 / WebGL 1) with Strict Context Budgeting
    // -------------------------------------------------------------------------
    const tryWebGL = (): (() => void) | null => {
      // Check WebGL Context Budget
      if (!acquireWebGlSlot(instanceId)) {
        return null;
      }

      let gl: WebGLRenderingContext | null = null;
      try {
        gl = (
          (canvas.getContext('webgl2', {
            alpha: true,
            depth: false,
            stencil: false,
            antialias: false,
            preserveDrawingBuffer: false,
          }) as WebGLRenderingContext | null) ||
          (canvas.getContext('webgl', {
            alpha: true,
            depth: false,
            stencil: false,
            antialias: false,
            preserveDrawingBuffer: false,
          }) as WebGLRenderingContext | null) ||
          (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null)
        );
      } catch (err) {
        console.warn('[PatternCanvas] WebGL context acquisition failed:', err);
        releaseWebGlSlot(instanceId);
        return null;
      }

      if (!gl) {
        releaseWebGlSlot(instanceId);
        return null;
      }

      registerWebGlContext(instanceId, gl, canvas);

      let width = (canvas.width = (canvas.parentElement?.clientWidth || window.innerWidth) * dpr);
      let height = (canvas.height = (canvas.parentElement?.clientHeight || window.innerHeight) * dpr);

      function createShader(type: number, source: string): WebGLShader | null {
        const shader = gl!.createShader(type);
        if (!shader) return null;
        gl!.shaderSource(shader, source);
        gl!.compileShader(shader);
        if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
          gl!.deleteShader(shader);
          return null;
        }
        return shader;
      }

      const vs = createShader(gl.VERTEX_SHADER, GLSL_VS);
      const fs = createShader(gl.FRAGMENT_SHADER, GLSL_FS);
      if (!vs || !fs) {
        releaseWebGlSlot(instanceId, gl, canvas);
        return null;
      }

      const program = gl.createProgram();
      if (!program) {
        releaseWebGlSlot(instanceId, gl, canvas);
        return null;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        releaseWebGlSlot(instanceId, gl, canvas);
        return null;
      }

      gl.useProgram(program);

      const quadBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const aPosLoc = gl.getAttribLocation(program, 'aPosition');
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

      const uTimeLoc = gl.getUniformLocation(program, 'u_time');
      const uResLoc = gl.getUniformLocation(program, 'u_resolution');
      const uPixelRatioLoc = gl.getUniformLocation(program, 'u_pixelRatio');
      const uFadeLoc = gl.getUniformLocation(program, 'u_fade');

      const startTime = performance.now();
      let lastRenderTime = 0;
      let animationFrameId: number;
      let isVisible = true;
      let isTabActive = typeof document !== 'undefined' ? document.visibilityState === 'visible' : true;

      const handleResize = () => {
        const parent = canvas.parentElement;
        const targetWidth = (parent?.clientWidth || window.innerWidth) * dpr;
        const targetHeight = (parent?.clientHeight || window.innerHeight) * dpr;
        if (width !== targetWidth || height !== targetHeight) {
          width = canvas.width = targetWidth;
          height = canvas.height = targetHeight;
          gl!.viewport(0, 0, width, height);
          if (isStatic) render();
        }
      };

      const handleVisibility = () => {
        isTabActive = document.visibilityState === 'visible';
        if (isTabActive && isVisible && !isStatic) {
          cancelAnimationFrame(animationFrameId);
          render();
        } else {
          cancelAnimationFrame(animationFrameId);
        }
      };

      window.addEventListener('resize', handleResize);
      document.addEventListener('visibilitychange', handleVisibility);
      gl.viewport(0, 0, width, height);

      let resizeObserver: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined' && canvas.parentElement) {
        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(canvas.parentElement);
      }

      const render = () => {
        if (!isVisible || !isTabActive) return;

        const now = performance.now();
        const fpsInterval = tier === 'medium' || isMobile ? 50 : 25;
        if (!isStatic && now - lastRenderTime < fpsInterval) {
          animationFrameId = requestAnimationFrame(render);
          return;
        }
        lastRenderTime = now;

        const elapsed = (now - startTime) * 0.001;

        let fade = 1.0;
        if (!immediate && !isStatic) {
          const progress = Math.min(1.0, elapsed / 0.6);
          fade = progress * progress * (3.0 - 2.0 * progress);
        }

        gl!.useProgram(program);
        gl!.uniform1f(uTimeLoc, isStatic ? 0.0 : elapsed);
        gl!.uniform2f(uResLoc, width, height);
        gl!.uniform1f(uPixelRatioLoc, dpr);
        gl!.uniform1f(uFadeLoc, fade);

        gl!.drawArrays(gl!.TRIANGLES, 0, 6);

        if (!isStatic && isTabActive) {
          animationFrameId = requestAnimationFrame(render);
        }
      };

      const observer = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
          if (isVisible && isTabActive) {
            cancelAnimationFrame(animationFrameId);
            render();
          } else {
            cancelAnimationFrame(animationFrameId);
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(canvas);

      render();

      return () => {
        cancelAnimationFrame(animationFrameId);
        observer.disconnect();
        resizeObserver?.disconnect();
        window.removeEventListener('resize', handleResize);
        document.removeEventListener('visibilitychange', handleVisibility);
        if (!gl.isContextLost()) {
          gl.deleteBuffer(quadBuffer);
          gl.deleteProgram(program);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        }
        releaseWebGlSlot(instanceId, gl, canvas);
        cleanCanvasMemory(canvas);
      };
    };

    // -------------------------------------------------------------------------
    // Cascade Orchestrator: Dynamic Client Browser & Device Adaptation
    // -------------------------------------------------------------------------
    const startPipeline = async () => {
      const caps = await detectGraphicsCapabilities();

      // 1. If WebGPU available and permitted
      if (caps.backend === 'webgpu' && tier === 'high' && !isStatic) {
        const gpuCleanup = await tryWebGPU();
        if (isCancelled) {
          gpuCleanup?.();
          return;
        }
        if (gpuCleanup) {
          cleanup = gpuCleanup;
          return;
        }
      }

      // 2. WebGL with Context Budgeting
      if (caps.supportsWebGL2 || caps.supportsWebGL1 || caps.backend === 'webgl2' || caps.backend === 'webgl' || caps.backend === 'webgpu') {
        const glCleanup = tryWebGL();
        if (isCancelled) {
          glCleanup?.();
          return;
        }
        if (glCleanup) {
          cleanup = glCleanup;
          return;
        }
      }

      // 3. Ultra-Lean 2D Canvas Bayer Fallback (0% CPU/GPU overhead)
      const fallbackCleanup = try2DFallback();
      if (isCancelled) {
        fallbackCleanup?.();
        return;
      }
      if (fallbackCleanup) {
        cleanup = fallbackCleanup;
        return;
      }
    };

    startPipeline();

    return () => {
      isCancelled = true;
      cleanup?.();
    };
  }, [immediate, staticFlow]);

  return <canvas ref={canvasRef} className={className} />;
};

export default PatternCanvas;
