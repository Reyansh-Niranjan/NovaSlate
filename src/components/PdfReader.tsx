import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  HelpCircle,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  RotateCw,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import {
  READING_THEMES,
  RenderQueue,
  calculateFitWidthScale,
  clampPage,
  clampScale,
  cycleReadingTheme,
  type ReadingTheme,
} from "../lib/readingEngine";
import { cleanCanvasMemory, getMaxCanvasDpr } from "../lib/performanceOptimizer";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

interface PdfReaderProps {
  isOpen: boolean;
  onClose: () => void;
  pdfUrl: string;
  title: string;
  className?: string;
  subject?: string;
}

const SHORTCUTS: Array<[string, string]> = [
  ["← / → or J / K", "Previous / next page"],
  ["+ / -", "Zoom in / out"],
  ["0", "Fit page width"],
  ["T", "Cycle reading theme"],
  ["F", "Toggle fullscreen"],
  ["?", "Toggle shortcuts"],
  ["Esc", "Close reader"],
];

export const PdfReader: React.FC<PdfReaderProps> = ({
  isOpen,
  onClose,
  pdfUrl,
  title,
  className = "",
  subject = "",
}) => {
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.0);
  const [rotation, setRotation] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readingTheme, setReadingTheme] = useState<ReadingTheme>("dark");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pageInputValue, setPageInputValue] = useState("1");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mainViewportRef = useRef<HTMLElement | null>(null);
  const renderQueueRef = useRef<RenderQueue>(new RenderQueue());

  const handleFitToWidth = useCallback(async () => {
    if (!pdfDoc || !mainViewportRef.current) return;
    try {
      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale: 1.0, rotation });
      const newScale = calculateFitWidthScale(
        viewport.width,
        mainViewportRef.current.clientWidth,
        window.innerWidth < 640
      );
      setScale(newScale);
    } catch (err) {
      console.warn("Fit to width error:", err);
    }
  }, [pdfDoc, currentPage, rotation]);

  useEffect(() => {
    if (!isOpen || !pdfUrl) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);
    setCurrentPage(1);
    setPageInputValue("1");
    setControlsVisible(true);

    const loadingTask = pdfjsLib.getDocument({
      url: pdfUrl,
      cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@legacy/cmaps/",
      cMapPacked: true,
    });

    loadingTask.promise
      .then(async (doc) => {
        if (!isMounted) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setIsLoading(false);

        try {
          const page = await doc.getPage(1);
          const viewport = page.getViewport({ scale: 1.0 });
          const newScale = calculateFitWidthScale(
            viewport.width,
            mainViewportRef.current?.clientWidth || window.innerWidth,
            window.innerWidth < 640
          );
          setScale(newScale);
        } catch {
          // Keep default 1.0 scale
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        console.error("PDF.js loading error:", err);
        setError("Failed to load PDF stream. You can download the textbook directly.");
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
      loadingTask.destroy();
      cleanCanvasMemory(canvasRef.current);
    };
  }, [isOpen, pdfUrl]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) handleFitToWidth();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [handleFitToWidth]);

  const renderPage = useCallback(
    async (pageNum: number) => {
      if (!pdfDoc || !canvasRef.current) return;

      let page: pdfjsLib.PDFPageProxy | null = null;
      try {
        renderQueueRef.current.cancelActive();
        page = await pdfDoc.getPage(pageNum);
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const viewport = page.getViewport({ scale, rotation });
        const outputScale =
          window.innerWidth < 768 ? 1.0 : Math.min(window.devicePixelRatio || 1, getMaxCanvasDpr());

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);

        const renderTask = page.render({ canvasContext: ctx, viewport, canvas });
        renderQueueRef.current.setActive(renderTask);
        await renderTask.promise;
      } catch (err: unknown) {
        if (!renderQueueRef.current.isCancelledError(err)) {
          console.error("PDF render error:", err);
        }
      } finally {
        page?.cleanup();
      }
    },
    [pdfDoc, scale, rotation]
  );

  useEffect(() => {
    if (!pdfDoc || currentPage <= 0) return;
    renderPage(currentPage);
    setPageInputValue(String(currentPage));
    if (mainViewportRef.current) mainViewportRef.current.scrollTop = 0;
  }, [pdfDoc, currentPage, scale, rotation, renderPage]);

  const handlePrevPage = useCallback(() => {
    setCurrentPage((prev) => clampPage(prev - 1, numPages));
  }, [numPages]);

  const handleNextPage = useCallback(() => {
    setCurrentPage((prev) => clampPage(prev + 1, numPages));
  }, [numPages]);

  const handleZoomIn = useCallback(() => setScale((prev) => clampScale(prev + 0.15)), []);
  const handleZoomOut = useCallback(() => setScale((prev) => clampScale(prev - 0.15)), []);
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const page = parseInt(pageInputValue, 10);
    if (!Number.isNaN(page) && page >= 1 && page <= numPages) {
      setCurrentPage(page);
    } else {
      setPageInputValue(String(currentPage));
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      switch (e.key) {
        case "ArrowRight":
        case "PageDown":
        case "l":
        case "j":
          handleNextPage();
          break;
        case "ArrowLeft":
        case "PageUp":
        case "h":
        case "k":
          handlePrevPage();
          break;
        case "Escape":
          if (!document.fullscreenElement) onClose();
          break;
        case "+":
        case "=":
          handleZoomIn();
          break;
        case "-":
          handleZoomOut();
          break;
        case "0":
          handleFitToWidth();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "t":
        case "T":
          setReadingTheme((prev) => cycleReadingTheme(prev));
          break;
        case "?":
          setShowShortcuts((prev) => !prev);
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, handleFitToWidth, handleNextPage, handlePrevPage, handleZoomIn, handleZoomOut, toggleFullscreen]);

  if (!isOpen) return null;

  const themeStyle = READING_THEMES[readingTheme];
  const percentProgress = numPages > 0 ? Math.round((currentPage / numPages) * 100) : 0;

  return (
    <AnimatePresence>
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col bg-background text-foreground select-none"
      >
        <div className="h-1 w-full bg-secondary relative overflow-hidden z-40">
          <motion.div
            className="h-full bg-foreground"
            initial={{ width: 0 }}
            animate={{ width: `${percentProgress}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>

        <AnimatePresence>
          {controlsVisible && (
            <motion.header
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -50, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex h-14 items-center justify-between border-b border-border/80 bg-card/90 px-3 sm:px-5 text-foreground backdrop-blur-md z-30 shrink-0 shadow-xs"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 overflow-hidden min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-background text-foreground hover:bg-secondary transition-colors cursor-pointer active:scale-95 shrink-0"
                  title="Back (Esc)"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="truncate min-w-0">
                  <h2
                    className="truncate text-xs sm:text-sm font-medium tracking-tight text-foreground font-heading"
                    title={title}
                  >
                    {title}
                  </h2>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {(className || subject) && (
                      <span className="truncate text-[10px] sm:text-xs text-muted-foreground font-mono">
                        {className} {subject ? `• ${subject}` : ""}
                      </span>
                    )}
                    <span className="text-[10px] sm:text-xs font-mono text-muted-foreground bg-secondary/80 px-2 py-0.5 rounded-full border border-border/70 shrink-0">
                      {percentProgress}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="hidden md:flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handlePrevPage}
                  disabled={currentPage <= 1 || isLoading}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary disabled:opacity-40 cursor-pointer"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <form onSubmit={handlePageJump} className="flex items-center gap-1.5 text-xs font-mono">
                  <input
                    type="text"
                    value={pageInputValue}
                    onChange={(e) => setPageInputValue(e.target.value)}
                    className="w-12 h-8 text-center rounded-lg border border-border bg-background text-foreground"
                    aria-label="Current page"
                  />
                  <span className="text-muted-foreground">/ {numPages || "—"}</span>
                </form>
                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPage >= numPages || isLoading}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary disabled:opacity-40 cursor-pointer"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Zoom out (-)"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="hidden sm:inline text-xs font-mono text-muted-foreground w-11 text-center">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Zoom in (+)"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRotate}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Rotate"
                  aria-label="Rotate page"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setReadingTheme((prev) => cycleReadingTheme(prev))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Cycle reading theme (T)"
                  aria-label="Cycle reading theme"
                >
                  {readingTheme === "dark" || readingTheme === "charcoal" ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : readingTheme === "sepia" ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <Sun className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Fullscreen (F)"
                  aria-label="Toggle fullscreen"
                >
                  {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowShortcuts((prev) => !prev)}
                  className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Keyboard shortcuts (?)"
                  aria-label="Keyboard shortcuts"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </button>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-background hover:bg-secondary cursor-pointer"
                  title="Download PDF"
                  aria-label="Download PDF"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.header>
          )}
        </AnimatePresence>

        <main
          ref={mainViewportRef}
          onClick={() => {
            if (window.innerWidth < 768) setControlsVisible((v) => !v);
          }}
          className={`flex-1 overflow-auto flex justify-center p-3 sm:p-6 ${themeStyle.background}`}
        >
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
              <span className="text-xs font-mono text-muted-foreground">Loading textbook…</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-4 max-w-md text-center p-6">
              <AlertCircle className="h-8 w-8 text-destructive" />
              <p className="text-sm text-foreground">{error}</p>
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-foreground text-background text-xs font-medium"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </a>
            </div>
          ) : (
            <div className={`my-auto shadow-xl rounded-md overflow-hidden ${themeStyle.containerBg}`}>
              <canvas
                ref={canvasRef}
                style={{ filter: themeStyle.canvasFilter }}
                className="block max-w-none"
              />
            </div>
          )}
        </main>

        <AnimatePresence>
          {showShortcuts && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-16 right-4 z-50 w-64 rounded-2xl border border-border bg-card p-4 shadow-xl text-xs"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-heading font-semibold text-foreground">Shortcuts</span>
                <button
                  type="button"
                  onClick={() => setShowShortcuts(false)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Close shortcuts"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 font-mono">
                {SHORTCUTS.map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-secondary text-foreground text-[10px]">
                      {key}
                    </span>
                    <span className="text-muted-foreground text-[11px]">{label}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {controlsVisible && (
          <div className="md:hidden flex items-center justify-between px-4 h-12 border-t border-border/80 bg-card/95 backdrop-blur-md text-xs font-mono shrink-0">
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={currentPage <= 1 || isLoading}
              className="px-3 py-1.5 rounded-full border border-border disabled:opacity-40"
            >
              Prev
            </button>
            <span className="text-muted-foreground">
              {currentPage} / {numPages || "—"}
            </span>
            <button
              type="button"
              onClick={handleNextPage}
              disabled={currentPage >= numPages || isLoading}
              className="px-3 py-1.5 rounded-full border border-border disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
