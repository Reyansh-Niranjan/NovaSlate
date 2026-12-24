export type ReadingTheme = "light" | "dark" | "sepia" | "charcoal";

export interface ReadingThemeStyles {
  background: string;
  containerBg: string;
  canvasFilter: string;
  textColor: string;
}

export interface CancelableRenderTask {
  cancel: () => void;
}

export const READING_THEMES: Record<ReadingTheme, ReadingThemeStyles> = {
  dark: {
    background: "bg-[#0b0f17]",
    containerBg: "bg-[#111827]/80",
    canvasFilter: "invert(0.92) hue-rotate(180deg) contrast(1.05)",
    textColor: "text-gray-100",
  },
  sepia: {
    background: "bg-[#f4ecd8]",
    containerBg: "bg-[#fbf7ee]",
    canvasFilter: "sepia(0.35) contrast(0.95)",
    textColor: "text-amber-950",
  },
  charcoal: {
    background: "bg-[#1e1e1e]",
    containerBg: "bg-[#252526]",
    canvasFilter: "invert(0.88) hue-rotate(180deg)",
    textColor: "text-gray-200",
  },
  light: {
    background: "bg-gray-100",
    containerBg: "bg-white",
    canvasFilter: "none",
    textColor: "text-gray-900",
  },
};

export const MIN_SCALE = 0.4;
export const MAX_SCALE = 3.0;

export function calculateFitWidthScale(
  pageWidth: number,
  containerWidth: number,
  isMobile: boolean
): number {
  if (pageWidth <= 0 || containerWidth <= 0) return 1.0;
  const availableWidth = containerWidth - (isMobile ? 12 : 48);
  if (availableWidth <= 0) return 1.0;
  return parseFloat(Math.min(Math.max(availableWidth / pageWidth, MIN_SCALE), MAX_SCALE).toFixed(2));
}

export function clampScale(scale: number): number {
  return parseFloat(Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE).toFixed(2));
}

export function clampPage(page: number, maxPages: number): number {
  if (maxPages <= 0) return 1;
  return Math.min(Math.max(1, page), maxPages);
}

const THEME_ORDER: ReadingTheme[] = ["dark", "sepia", "charcoal", "light"];

export function cycleReadingTheme(current: ReadingTheme): ReadingTheme {
  const idx = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(idx + 1) % THEME_ORDER.length];
}

export class RenderQueue {
  private currentTask: CancelableRenderTask | null = null;

  cancelActive(): void {
    if (!this.currentTask) return;
    try {
      this.currentTask.cancel();
    } catch {
      // cancellation throws when scrubbing pages rapidly
    }
    this.currentTask = null;
  }

  setActive(task: CancelableRenderTask): void {
    this.cancelActive();
    this.currentTask = task;
  }

  clear(): void {
    this.currentTask = null;
  }

  isCancelledError(err: unknown): boolean {
    if (!err || typeof err !== "object") return false;
    const record = err as { name?: string; message?: string };
    return (
      record.name === "RenderingCancelledException" ||
      Boolean(record.message?.includes("Rendering cancelled"))
    );
  }
}
