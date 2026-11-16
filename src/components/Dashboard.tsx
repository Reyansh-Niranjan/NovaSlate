import React, { useEffect, useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  BookMarked,
  BookOpen,
  ChevronRight,
  FileText,
  Flame,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  UserCircle2,
  Search,
  Plus,
  X,
  Clock,
  HardDrive,
  Trash2,
  Upload,
  UploadCloud,
  Loader2,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Download,
  Edit3,
  LayoutGrid,
  List,
  ArrowUpRight,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  detectPerformanceMetrics,
  setPerformancePreference,
  subscribePerformanceTier,
  type PerformanceMetrics,
  type PerformancePreference,
} from "../lib/performanceOptimizer";
import { supabase } from "../lib/supabaseClient";
import ThemeToggle from "./ThemeToggle";
import { PdfReader } from "./PdfReader";
import { PatternCanvas } from "./landing/PatternCanvas";
import {
  NestedLibrary,
  getInternetArchiveUrl,
  SAMPLE_NCERT_CATALOG,
  IA_BUCKET,
} from "./NestedLibrary";
import {
  saveLocalUserBook,
  getLocalUserBooks,
  getLocalUserBookBlob,
  deleteLocalUserBook,
} from "../lib/userBooks";
import { StudyHub } from "./StudyHub/StudyHub";

/* =========================================================================
   TYPES & CONTRACTS
   ========================================================================= */

interface DashboardProps {
  onLogout?: () => void;
}

export type DashboardTab = "overview" | "library" | "pyqs" | "notes" | "books";

export interface UserProfile {
  name: string;
  email: string;
  classLabel: string;
  avatarUrl: string | null;
}

export interface StorageItem {
  name: string;
  fullPath: string;
  createdAt: string | null;
  updatedAt: string | null;
  size: number | null;
  mimeType: string | null;
  url?: string;
  id?: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  date: string;
  updatedAt?: string;
}

/* =========================================================================
   CANONICAL BTN-MAIN ARCHITECTURE (DESIGN.md Contract)
   ========================================================================= */

interface BtnMainProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text: string;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  variant?: "primary" | "secondary";
  theme?: "black" | "white" | "accent";
  size?: "lg" | "md" | "sm" | "xs" | "icon";
  loading?: boolean;
}

export function BtnMain({
  text,
  icon,
  iconPosition = "left",
  variant = "primary",
  theme = "black",
  size = "md",
  className = "",
  disabled,
  loading = false,
  ...props
}: BtnMainProps) {
  const content = (
    <>
      {icon && iconPosition === "left" && (
        <span className="btn-main__icon mr-1.5 shrink-0 inline-flex items-center justify-center">
          {icon}
        </span>
      )}
      <span className="btn-main__text" data-text={text}>
        {text}
      </span>
      {icon && iconPosition === "right" && (
        <span className="btn-main__icon ml-1.5 shrink-0 inline-flex items-center justify-center">
          {icon}
        </span>
      )}
    </>
  );

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`btn-main btn-main--${variant} btn-main--${theme} btn-main--${size} ${className} ${
        disabled || loading ? "opacity-50 cursor-not-allowed pointer-events-none" : ""
      }`}
    >
      <span className="btn-main__outer">
        <span className="btn-main__inner">
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{text}</span>
            </span>
          ) : (
            content
          )}
        </span>
        {!loading && (
          <span className="btn-main__hover" aria-hidden="true">
            {content}
          </span>
        )}
      </span>
    </button>
  );
}

/* =========================================================================
   HELPERS & FORMATTERS
   ========================================================================= */

const sidebarNav: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Dashboard", icon: LayoutDashboard },
  { id: "library", label: "NCERT Library", icon: BookOpen },
  { id: "pyqs", label: "Board PYQs", icon: GraduationCap },
  { id: "notes", label: "Study Notes", icon: FileText },
  { id: "books", label: "Your Bookshelf", icon: BookMarked },
];

const tabTitles: Record<DashboardTab, string> = {
  overview: "Dashboard",
  library: "NCERT Digital Library",
  pyqs: "Board Exam PYQs & Study Kits",
  notes: "Study Notes",
  books: "Your Bookshelf",
};

const weekLabels = ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"];

function formatTitle(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[._-]+/g, " ").replace(/\s+/g, " ").trim();
}

function formatBytes(size: number | null | undefined) {
  if (size === null || size === undefined || size === 0) return "0 B";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function toDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeekCounts(items: StorageItem[]) {
  const counts = [0, 0, 0, 0, 0];
  const now = new Date();

  for (const item of items) {
    const date = toDate(item.createdAt ?? item.updatedAt);
    if (!date) continue;
    if (date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth()) continue;
    const weekIndex = Math.min(4, Math.floor((date.getDate() - 1) / 7));
    counts[weekIndex] += 1;
  }

  return counts;
}

function getDailyStreak(items: StorageItem[]) {
  const activityDays = new Set(
    items
      .map((item) => toDate(item.createdAt ?? item.updatedAt))
      .filter((date): date is Date => Boolean(date))
      .map((date) => toDateKey(date))
  );

  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 365; i += 1) {
    if (!activityDays.has(toDateKey(cursor))) {
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        if (activityDays.has(toDateKey(cursor))) {
          streak += 1;
          cursor.setDate(cursor.getDate() - 1);
          continue;
        }
      }
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return Math.max(1, streak);
}

function getLatestItem(items: StorageItem[]) {
  return (
    [...items].sort((a, b) => {
      const aTime = toDate(a.updatedAt ?? a.createdAt)?.getTime() ?? 0;
      const bTime = toDate(b.updatedAt ?? b.createdAt)?.getTime() ?? 0;
      return bTime - aTime;
    })[0] ?? null
  );
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function SectionLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-[420px] items-center justify-center p-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-border/80 border-t-foreground" />
        <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
          Loading {label}...
        </p>
      </div>
    </div>
  );
}

/* =========================================================================
   CATALOG LOADER (Direct from Internet Archive with Local Fallbacks)
   ========================================================================= */

const IA_CATALOG_URL = `https://archive.org/download/${IA_BUCKET}/catalog.json`;

interface CatalogEntry {
  code?: string;
  title?: string;
  class?: string;
  subject?: string;
  path?: string;
  url?: string;
  size?: number;
  size_bytes?: number;
  is_available?: boolean;
  file_path?: string;
}

function parseCatalogManifest(catalogData: unknown): StorageItem[] {
  if (!catalogData || typeof catalogData !== "object") return [];

  const rawBooks: CatalogEntry[] = [];
  const record = catalogData as Record<string, unknown>;

  if (Array.isArray(record.classes)) {
    for (const cls of record.classes) {
      if (cls && typeof cls === "object" && Array.isArray((cls as { subjects?: unknown[] }).subjects)) {
        for (const subj of (cls as { subjects: unknown[] }).subjects) {
          if (subj && typeof subj === "object" && Array.isArray((subj as { books?: unknown[] }).books)) {
            for (const book of (subj as { books: unknown[] }).books) {
              if (book && typeof book === "object") {
                rawBooks.push(book as CatalogEntry);
              }
            }
          }
        }
      }
    }
  } else if (Array.isArray(record.books)) {
    rawBooks.push(...(record.books as CatalogEntry[]));
  } else if (Array.isArray(catalogData)) {
    rawBooks.push(...(catalogData as CatalogEntry[]));
  }

  const items: StorageItem[] = [];
  for (const book of rawBooks) {
    if (book.is_available === false) continue;

    const fullPath =
      book.path ||
      book.file_path ||
      `${book.class || "Class 10"}/${book.subject || "General"}/${book.title || "Textbook"}.pdf`;
    const name = book.title ? `${book.title}.pdf` : fullPath.split("/").pop() || "Textbook.pdf";
    const size =
      typeof book.size === "number"
        ? book.size
        : typeof book.size_bytes === "number"
        ? book.size_bytes
        : null;

    items.push({
      name,
      fullPath,
      createdAt: null,
      updatedAt: null,
      size,
      mimeType: "application/pdf",
      url: book.url || getInternetArchiveUrl(fullPath),
      id: book.code,
    });
  }

  return items;
}

async function listCatalogItems(): Promise<StorageItem[]> {
  try {
    const resp = await fetch(IA_CATALOG_URL);
    if (resp.ok) {
      const data = await resp.json();
      const items = parseCatalogManifest(data);
      if (items.length > 0) return items;
    }
  } catch (err) {
    console.warn("Could not fetch catalog.json from Internet Archive:", err);
  }

  try {
    const localResp = await fetch("/catalog.json");
    if (localResp.ok) {
      const localData = await localResp.json();
      const localItems = parseCatalogManifest(localData);
      if (localItems.length > 0) return localItems;
    }
  } catch (localErr) {
    console.warn("Could not fetch local /catalog.json:", localErr);
  }

  return SAMPLE_NCERT_CATALOG.map((item) => ({
    ...item,
    url: item.url || getInternetArchiveUrl(item.fullPath),
  }));
}

/* =========================================================================
   OVERVIEW TAB SUB-COMPONENT (Editorial Hardware Laboratory Grid)
   ========================================================================= */

function DashboardOverview({
  profile,
  userBooks,
  libraryBooks,
  onTabChange,
  onRefresh,
  onOpenPdf,
  isOnline = true,
}: {
  profile: UserProfile;
  userBooks: StorageItem[];
  libraryBooks: StorageItem[];
  onTabChange: (tab: DashboardTab) => void;
  onRefresh: () => void;
  onOpenPdf: (url: string, title: string, className?: string, subject?: string) => void;
  isOnline?: boolean;
}) {
  const [activeWeekTooltip, setActiveWeekTooltip] = useState<number | null>(null);
  const [perfMetrics, setPerfMetrics] = useState<PerformanceMetrics>(() => detectPerformanceMetrics());
  const [recentRead, setRecentRead] = useState<{
    url: string;
    title: string;
    className?: string;
    subject?: string;
    timestamp: number;
  } | null>(null);

  useEffect(() => {
    return subscribePerformanceTier((_tier, metrics) => {
      setPerfMetrics(metrics);
    });
  }, []);

  const handleTogglePerfMode = () => {
    const current = perfMetrics.userPreference;
    const next: PerformancePreference =
      current === 'auto' ? 'eco' : current === 'eco' ? 'high' : 'auto';
    setPerformancePreference(next);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem("novaslate_recent_reads");
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          setRecentRead(list[0]);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [userBooks, libraryBooks]);

  const weeklyCounts = useMemo(() => getWeekCounts(userBooks), [userBooks]);
  const streak = useMemo(() => getDailyStreak(userBooks), [userBooks]);
  const latestItem = useMemo(
    () => getLatestItem(userBooks) ?? getLatestItem(libraryBooks),
    [userBooks, libraryBooks]
  );
  const classLabel = profile.classLabel || "Class 10";
  const greeting = getTimeGreeting();

  const totalBytes = useMemo(
    () => userBooks.reduce((sum, item) => sum + (item.size || 0), 0),
    [userBooks]
  );

  const recentBooksPreview = useMemo(() => {
    if (userBooks.length > 0) {
      return userBooks.slice(0, 4);
    }
    return libraryBooks.slice(0, 4);
  }, [userBooks, libraryBooks]);

  return (
    <motion.div
      className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* 1. Architectural Welcome Matrix Frame */}
      <div className="dashboard-matrix-banner relative overflow-hidden rounded-3xl border border-border/80 bg-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-xs">
        {/* Hairline Bayer Matrix Stipple Strip */}
        <div
          className="dither-strip pointer-events-none absolute top-0 left-0 right-0 h-2.5 overflow-hidden border-b border-border/40"
          aria-hidden="true"
        >
          <PatternCanvas immediate={true} staticFlow={true} className="w-full h-full object-cover" />
        </div>

        {/* Ambient Corner Dither Bloom with Radial Fade Mask */}
        <div
          className="dither-wrap pointer-events-none absolute -bottom-16 -right-16 w-80 h-64 overflow-hidden rounded-full blur-[0.5px]"
          aria-hidden="true"
        >
          <PatternCanvas immediate={true} staticFlow={true} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-radial from-transparent to-card pointer-events-none" />
        </div>

        <div className="relative z-10 space-y-3 max-w-2xl">
          {/* Telemetry pill row */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            {isOnline ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/80 border border-border/80 uppercase tracking-wider text-muted-foreground text-xs font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{classLabel} Core Workspace</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs font-mono font-medium">
                <WifiOff className="h-3 w-3" />
                <span>Offline Mode (Local Books & Notes Ready)</span>
              </span>
            )}
            <span className="text-border">/</span>
            <button
              type="button"
              onClick={handleTogglePerfMode}
              title={`RAM & Thermal Optimizer: ${perfMetrics.reason}. Click to cycle (Auto / Eco / Turbo).`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-mono transition-colors cursor-pointer select-none ${
                perfMetrics.effectiveTier === 'low'
                  ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                  : perfMetrics.userPreference === 'high'
                  ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                  : 'bg-secondary/70 text-muted-foreground border-border/70 hover:bg-secondary'
              }`}
            >
              <Zap className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span>
                {perfMetrics.userPreference === 'eco'
                  ? 'Eco: Forced (Quiet Fans)'
                  : perfMetrics.userPreference === 'high'
                  ? 'Turbo: High'
                  : perfMetrics.effectiveTier === 'low'
                  ? `Eco: Auto (${perfMetrics.deviceMemory}GB RAM)`
                  : `Perf: Auto (${perfMetrics.hardwareConcurrency} Cores)`}
              </span>
            </button>
            <span className="text-border">/</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-text)] border border-border/70 font-semibold text-xs">
              <Flame className="h-3 w-3" />
              <span>{streak}d Streak</span>
            </span>
            <span className="text-border">/</span>
            <span className="px-2 py-0.5 rounded-full bg-secondary/50 border border-border/60 text-[11px] uppercase tracking-widest text-muted-foreground">
              CBSE NCERT
            </span>
          </div>

          {/* Work Sans Heading paired with Newsreader Serif Italic Accent */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-heading font-normal tracking-[-0.025em] text-foreground">
            <span className="font-serif italic font-normal text-muted-foreground">{greeting}</span>,{" "}
            {profile.name}.
          </h1>

          <p className="text-xs sm:text-sm text-muted-foreground font-body leading-relaxed max-w-xl">
            {streak > 1
              ? `${streak} consecutive study days logged. Your curriculum archive and private notes are primed for revision.`
              : "Explore NCERT textbooks, solve board exam question banks, or manage your personal study shelf in one unified laboratory."}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 shrink-0">
          <BtnMain
            text="Browse Catalog"
            icon={<BookOpen className="w-3.5 h-3.5" />}
            size="md"
            variant="primary"
            theme="black"
            onClick={() => onTabChange("library")}
          />
        </div>
      </div>

      {/* 2. Four Distilled Metric Cards (G2 Squircle Curvature) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Activity */}
        <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 flex flex-col justify-between hover:border-foreground/30 hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary text-foreground">
              <BarChart3 className="h-4 w-4" />
            </div>
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Activity
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-medium text-foreground font-mono tracking-tight">
                {weeklyCounts.reduce((sum, v) => sum + v, 0)}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-mono">chapters</span>
            </div>

            {/* Interactive weekly mini-bars with keyboard focus support */}
            <div className="mt-3 flex items-end gap-1.5 pt-2 border-t border-border/80">
              {weeklyCounts.map((count, index) => {
                const isZero = count === 0;
                const height = Math.max(8, count * 10 + (isZero ? 6 : 8));
                const isHovered = activeWeekTooltip === index;

                return (
                  <div
                    key={weekLabels[index]}
                    tabIndex={0}
                    role="button"
                    aria-label={`${weekLabels[index]}: ${count} chapter${count === 1 ? "" : "s"}`}
                    className="flex flex-1 flex-col items-center gap-1 group relative cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-foreground rounded"
                    onMouseEnter={() => setActiveWeekTooltip(index)}
                    onMouseLeave={() => setActiveWeekTooltip(null)}
                    onFocus={() => setActiveWeekTooltip(index)}
                    onBlur={() => setActiveWeekTooltip(null)}
                  >
                    {isHovered && (
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-foreground text-background text-[11px] font-mono whitespace-nowrap shadow-sm z-20 pointer-events-none">
                        {count} chapter{count === 1 ? "" : "s"}
                      </div>
                    )}
                    <div className="h-8 sm:h-10 w-full flex items-end justify-center rounded-sm bg-secondary/80 p-0.5 border-b border-border">
                      <div
                        className={`w-full rounded-xs transition-all duration-200 ${
                          isHovered
                            ? "bg-[var(--color-primary)]"
                            : isZero
                            ? "bg-muted-foreground/20"
                            : "bg-foreground"
                        }`}
                        style={{ height: `${height}px` }}
                      />
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground group-hover:text-foreground transition-colors">
                      W{index + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 2: Active Streak */}
        <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 flex flex-col justify-between hover:border-foreground/30 hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-text)]">
              <Flame className="h-4 w-4" />
            </div>
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-[var(--pastel-amber-text)]">
              Streak
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-medium text-foreground font-mono tracking-tight">
                {streak}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-mono">days</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2 font-body text-pretty">
              Consistent daily study fuels long-term&nbsp;retention.
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-border/80 flex items-center justify-between text-[11px] font-mono text-[var(--pastel-amber-text)] font-semibold">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3" />
              Active
            </span>
            <span className="text-[11px] uppercase text-muted-foreground font-normal">Daily</span>
          </div>
        </div>

        {/* Card 3: Bookshelf */}
        <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 flex flex-col justify-between hover:border-foreground/30 hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary text-foreground">
              <HardDrive className="h-4 w-4" />
            </div>
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Bookshelf
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-medium text-foreground font-mono tracking-tight">
                {userBooks.length}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-mono">books</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground truncate font-body">
              {formatBytes(totalBytes)} offline study library.
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-border/80">
            <button
              type="button"
              onClick={() => onTabChange("books")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer touch-manipulation font-mono uppercase tracking-wide"
            >
              <span>View Books</span>
              <ChevronRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>

        {/* Card 4: NCERT Catalog */}
        <div className="rounded-3xl border border-border/80 bg-card p-4 sm:p-5 flex flex-col justify-between hover:border-foreground/30 hover:shadow-xs transition-all duration-200">
          <div className="flex items-center justify-between mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary text-foreground">
              <BookOpen className="h-4 w-4" />
            </div>
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-muted-foreground">
              Catalog
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-medium text-foreground font-mono tracking-tight">
                {libraryBooks.length}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-mono">books</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground font-body">
              Class 1–12 full curriculum.
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-border/80">
            <button
              type="button"
              onClick={() => onTabChange("library")}
              className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer touch-manipulation font-mono uppercase tracking-wide"
            >
              <span>Open Library</span>
              <ChevronRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Main Bento Split: Continue Reading Hero (8 cols) + Fast Actions (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Continue Reading Card */}
        <div className="lg:col-span-8 rounded-3xl border border-border/80 bg-card p-5 sm:p-6 space-y-4 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-foreground font-heading">
                Continue Reading
              </h2>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh materials"
              className="p-2 rounded-full border border-border/80 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-manipulation active:scale-95"
              title="Refresh materials"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentRead ? (
            <div className="pt-4 border-t border-border/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                    Active Study Session
                  </span>
                  <h3 className="text-sm sm:text-base font-medium text-foreground truncate font-heading">
                    {recentRead.title}
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    {recentRead.className ? `${recentRead.className} · ` : ""}{recentRead.subject || "Textbook"} · Active
                  </p>
                </div>
              </div>

              <BtnMain
                text="Resume Reading"
                icon={<BookOpen className="w-3.5 h-3.5" />}
                size="md"
                variant="primary"
                theme="black"
                onClick={() => onOpenPdf(recentRead.url, recentRead.title, recentRead.className, recentRead.subject)}
              />
            </div>
          ) : latestItem ? (
            <div className="pt-4 border-t border-border/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                    Curriculum Textbook
                  </span>
                  <h3 className="text-sm sm:text-base font-medium text-foreground truncate font-heading">
                    {formatTitle(latestItem.name)}
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    {formatBytes(latestItem.size)} · {latestItem.id ? "Local Book" : "NCERT Text"}
                  </p>
                </div>
              </div>

              <BtnMain
                text="Open in Reader"
                icon={<BookOpen className="w-3.5 h-3.5" />}
                size="md"
                variant="primary"
                theme="black"
                onClick={async () => {
                  let targetUrl = latestItem.url || getInternetArchiveUrl(latestItem.fullPath);
                  if (latestItem.id) {
                    const blob = await getLocalUserBookBlob(latestItem.id);
                    if (blob) targetUrl = URL.createObjectURL(blob);
                  }
                  onOpenPdf(targetUrl, formatTitle(latestItem.name), "Reading", "Recent");
                }}
              />
            </div>
          ) : (
            <div className="pt-8 pb-4 border-t border-border/80 text-center space-y-2">
              <BookOpen className="mx-auto h-8 w-8 text-muted-foreground opacity-35" />
              <p className="text-xs font-semibold text-foreground font-heading">
                No active reading session
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
                Open any chapter from the library to resume reading here anytime.
              </p>
              <div className="pt-2">
                <BtnMain
                  text="Open NCERT Library"
                  icon={<BookOpen className="w-3.5 h-3.5" />}
                  size="sm"
                  variant="primary"
                  theme="black"
                  onClick={() => onTabChange("library")}
                />
              </div>
            </div>
          )}
        </div>

        {/* Quick Launch Hub (4 cols) */}
        <div className="lg:col-span-4 rounded-3xl border border-border/80 bg-card p-5 sm:p-6 space-y-3.5 shadow-xs">
          <h2 className="text-sm font-semibold text-foreground font-heading">
            Quick Actions
          </h2>

          <div className="divide-y divide-border/60">
            <button
              type="button"
              onClick={() => onTabChange("library")}
              className="w-full flex items-center justify-between py-2.5 px-2 rounded-xl text-left transition-colors hover:bg-secondary/40 group cursor-pointer active:scale-[0.985] touch-manipulation"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground font-body">
                    Browse {classLabel}
                  </p>
                  <p className="text-xs text-muted-foreground font-body">
                    Syllabus textbooks
                  </p>
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => onTabChange("books")}
              className="w-full flex items-center justify-between py-2.5 px-2 rounded-xl text-left transition-colors hover:bg-secondary/40 group cursor-pointer active:scale-[0.985] touch-manipulation"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <Upload className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground font-body">
                    Upload Custom PDF
                  </p>
                  <p className="text-xs text-muted-foreground font-body">
                    Save to your bookshelf
                  </p>
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => onTabChange("notes")}
              className="w-full flex items-center justify-between py-2.5 px-2 rounded-xl text-left transition-colors hover:bg-secondary/40 group cursor-pointer active:scale-[0.985] touch-manipulation"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground font-body">
                    New Study Note
                  </p>
                  <p className="text-xs text-muted-foreground font-body">
                    Take revision notes
                  </p>
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
            </button>

            <button
              type="button"
              onClick={() => onTabChange("pyqs")}
              className="w-full flex items-center justify-between py-2.5 px-2 rounded-xl text-left transition-colors hover:bg-secondary/40 group cursor-pointer active:scale-[0.985] touch-manipulation"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-foreground">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground font-body">
                    Board Exam PYQs
                  </p>
                  <p className="text-xs text-muted-foreground font-body">
                    Solved question bank
                  </p>
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. Recent Bookshelf Table / Quick Launch Card */}
      <div className="rounded-3xl border border-border/80 bg-card p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookMarked className="h-4 w-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground font-heading">
              Recent Bookshelf & Materials
            </h2>
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground px-2 py-0.5 rounded-full bg-secondary/80 border border-border/60">
              {userBooks.length > 0 ? `${userBooks.length} personal` : `${libraryBooks.length} catalog`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onTabChange(userBooks.length > 0 ? "books" : "library")}
            className="text-xs font-mono uppercase tracking-wider text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>View All</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="divide-y divide-border/60">
          {recentBooksPreview.map((item) => (
            <div
              key={item.fullPath}
              className="py-3 flex items-center justify-between gap-4 transition-colors hover:bg-secondary/20 px-2 rounded-xl"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-secondary text-foreground shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-foreground truncate font-heading">
                    {formatTitle(item.name)}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    {formatBytes(item.size)} · {item.id ? "Local Book" : "NCERT Curriculum"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <BtnMain
                  text="Read"
                  icon={<BookOpen className="w-3 h-3" />}
                  size="xs"
                  variant="secondary"
                  theme="black"
                  onClick={async () => {
                    let targetUrl = item.url || getInternetArchiveUrl(item.fullPath);
                    if (item.id) {
                      const blob = await getLocalUserBookBlob(item.id);
                      if (blob) targetUrl = URL.createObjectURL(blob);
                    }
                    onOpenPdf(targetUrl, formatTitle(item.name));
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================================
   BOOKSHELF SUB-COMPONENT (IndexedDB Native Local Store & Cloud Uploader)
   ========================================================================= */

function BooksSection({
  items,
  onRefresh,
  onOpenPdf,
}: {
  items: StorageItem[];
  onRefresh?: () => void;
  onOpenPdf: (url: string, title: string, className?: string, subject?: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingDeleteBookId, setPendingDeleteBookId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return items.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));
  }, [items, search]);

  const handleFileSelect = (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setErrorMessage("Only PDF files are supported.");
      return;
    }
    setSelectedFile(file);
    setCustomTitle(file.name.replace(/\.pdf$/i, ""));
    setErrorMessage(null);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage("Please select a PDF file to upload.");
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await saveLocalUserBook(selectedFile, customTitle);

      setSuccessMessage("PDF saved to your local bookshelf!");
      setSelectedFile(null);
      setCustomTitle("");
      if (onRefresh) onRefresh();

      setTimeout(() => {
        setIsModalOpen(false);
        setSuccessMessage(null);
      }, 1000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (item: StorageItem) => {
    try {
      let blob: Blob | null = null;
      if (item.id) {
        blob = await getLocalUserBookBlob(item.id);
      }
      if (!blob && item.url) {
        const resp = await fetch(item.url);
        blob = await resp.blob();
      }
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = item.name.endsWith(".pdf") ? item.name : `${item.name}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error("Failed to download PDF:", err);
    }
  };

  return (
    <motion.div
      className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-heading font-normal tracking-tight text-foreground">
            Your Bookshelf
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 font-body">
            Personal textbooks, reference materials, and custom PDF documents saved locally on your device
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search bookshelf..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-full border border-border/80 bg-card text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:border-foreground/80 transition-all font-body"
            />
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-full bg-secondary/80 border border-border/80">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === "grid" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
              }`}
              title="Grid View"
              aria-label="Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                viewMode === "list" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
              }`}
              title="List View"
              aria-label="List View"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <BtnMain
            text="Upload PDF"
            icon={<UploadCloud className="w-4 h-4" />}
            size="md"
            variant="primary"
            theme="black"
            onClick={() => {
              setIsModalOpen(true);
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
          />
        </div>
      </div>

      {/* Upload Modal / Bottom Sheet */}
      <AnimatePresence>
        {isModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Upload PDF"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: "100%" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: "100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border-t sm:border border-border/80 bg-card p-6 sm:p-8 space-y-5 shadow-2xl safe-bottom max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex justify-center -mt-2 pb-1 sm:hidden">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-secondary text-foreground border border-border/60">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground font-heading">
                      Upload Study PDF
                    </h3>
                    <p className="text-xs text-muted-foreground font-body">
                      Stored in zero-cloud client IndexedDB storage
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Close upload dialog"
                  className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer touch-manipulation active:scale-95"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2 font-mono">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successMessage && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2 font-mono">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successMessage}</span>
                </div>
              )}

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                <label
                  className="border-2 border-dashed border-border/80 rounded-2xl p-7 flex flex-col items-center justify-center cursor-pointer transition-all hover:border-foreground/40 hover:bg-secondary/30 touch-manipulation"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.[0]) {
                      handleFileSelect(e.dataTransfer.files[0]);
                    }
                  }}
                >
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  />
                  <div className="p-3.5 rounded-2xl bg-secondary text-foreground mb-3 border border-border/60">
                    <FileText className="h-6 w-6" />
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-foreground text-center font-heading">
                    {selectedFile ? selectedFile.name : "Tap to choose PDF from device"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    {selectedFile ? `${formatBytes(selectedFile.size)} selected` : "PDF format up to 50MB"}
                  </p>
                </label>

                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    Custom Display Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Class 10 Chemistry Formula Handbook"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full h-10 px-4 rounded-xl border border-border/80 bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground/80 transition-all font-body"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <BtnMain
                    text="Cancel"
                    variant="secondary"
                    theme="black"
                    size="md"
                    onClick={() => setIsModalOpen(false)}
                  />
                  <BtnMain
                    text="Save to Bookshelf"
                    icon={<Upload className="w-3.5 h-3.5" />}
                    type="submit"
                    variant="primary"
                    theme="black"
                    size="md"
                    loading={isUploading}
                    disabled={!selectedFile}
                  />
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Books Display */}
      {filtered.length > 0 ? (
        viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <div
                key={item.fullPath}
                className="rounded-3xl border border-border/80 bg-card p-5 flex flex-col justify-between gap-4 transition-all hover:border-foreground/30 hover:shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-foreground shrink-0 border border-border/60">
                    <BookMarked className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">
                    {formatBytes(item.size)}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm sm:text-base font-medium text-foreground line-clamp-2 font-heading">
                    {formatTitle(item.name)}
                  </h3>
                </div>

                <div className="pt-3 border-t border-border/80 flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">
                    {toDate(item.createdAt ?? item.updatedAt)?.toLocaleDateString() ?? "Uploaded"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                      title="Download PDF"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    {item.id && (
                      pendingDeleteBookId === item.id ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
                          <span className="text-[11px] font-mono text-destructive font-medium">Delete?</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteLocalUserBook(item.id!);
                              setPendingDeleteBookId(null);
                              if (onRefresh) onRefresh();
                            }}
                            className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[11px] font-mono font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteBookId(null)}
                            className="px-2 py-0.5 rounded-full bg-secondary text-foreground text-[11px] font-mono hover:bg-secondary/80 transition-colors cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteBookId(item.id!)}
                          className="p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                          title="Delete local book"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )
                    )}
                    <BtnMain
                      text="Open"
                      icon={<BookOpen className="w-3 h-3" />}
                      size="xs"
                      variant="primary"
                      theme="black"
                      onClick={async () => {
                        const blob = item.id ? await getLocalUserBookBlob(item.id) : null;
                        const targetUrl = blob
                          ? URL.createObjectURL(blob)
                          : item.url || getInternetArchiveUrl(item.fullPath);
                        onOpenPdf(targetUrl, formatTitle(item.name), "Custom Upload", "My Bookshelf");
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-border/80 bg-card overflow-hidden shadow-xs divide-y divide-border/60">
            {filtered.map((item) => (
              <div
                key={item.fullPath}
                className="p-4 flex items-center justify-between gap-4 hover:bg-secondary/20 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2 rounded-xl bg-secondary text-foreground shrink-0 border border-border/60">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-foreground truncate font-heading">
                      {formatTitle(item.name)}
                    </h3>
                    <p className="text-xs text-muted-foreground font-mono">
                      {formatBytes(item.size)} · Saved{" "}
                      {toDate(item.createdAt ?? item.updatedAt)?.toLocaleDateString() ?? "Recently"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownload(item)}
                    className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                    title="Download PDF"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  {item.id && (
                    pendingDeleteBookId === item.id ? (
                      <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
                        <span className="text-[11px] font-mono text-destructive font-medium">Delete?</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteLocalUserBook(item.id!);
                            setPendingDeleteBookId(null);
                            if (onRefresh) onRefresh();
                          }}
                          className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[11px] font-mono font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteBookId(null)}
                          className="px-2 py-0.5 rounded-full bg-secondary text-foreground text-[11px] font-mono hover:bg-secondary/80 transition-colors cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteBookId(item.id!)}
                        className="p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        title="Delete local book"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )
                  )}
                  <BtnMain
                    text="Open"
                    icon={<BookOpen className="w-3 h-3" />}
                    size="xs"
                    variant="primary"
                    theme="black"
                    onClick={async () => {
                      const blob = item.id ? await getLocalUserBookBlob(item.id) : null;
                      const targetUrl = blob
                        ? URL.createObjectURL(blob)
                        : item.url || getInternetArchiveUrl(item.fullPath);
                      onOpenPdf(targetUrl, formatTitle(item.name), "Custom Upload", "My Bookshelf");
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="rounded-3xl border border-dashed border-border/80 bg-card/40 p-12 text-center space-y-3">
          <BookMarked className="mx-auto h-8 w-8 text-muted-foreground opacity-35" />
          <p className="text-sm font-semibold text-foreground font-heading">
            {search ? "No matching books found" : "Your bookshelf is empty"}
          </p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
            Upload custom PDFs to your private IndexedDB storage to study offline anytime.
          </p>
          <div className="pt-2">
            <BtnMain
              text="Upload First PDF"
              icon={<UploadCloud className="w-3.5 h-3.5" />}
              size="md"
              variant="primary"
              theme="black"
              onClick={() => {
                setIsModalOpen(true);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* =========================================================================
   STUDY NOTES SUB-COMPONENT (Markdown/Plain Notes with Autosave)
   ========================================================================= */

function NotesSection() {
  const [notes, setNotes] = useState<StudyNote[]>(() => {
    try {
      const saved =
        localStorage.getItem("novaslate_local_notes") ||
        localStorage.getItem("eduscrape_local_notes");
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "1",
              title: "Physics - Optics Formulas & Sign Conventions",
              content:
                "• Snell's Law: n1 * sin(θ1) = n2 * sin(θ2)\n• Lens Formula: 1/f = 1/v - 1/u\n• Mirror Formula: 1/f = 1/v + 1/u\n• Linear Magnification: m = v/u (lenses), m = -v/u (mirrors)\n• Power of Lens: P = 1/f (f in meters)",
              date: new Date().toLocaleDateString(),
            },
            {
              id: "2",
              title: "Chemistry - Periodic Trends Summary",
              content:
                "• Atomic Radius: Decreases across period, increases down group\n• Ionization Energy: Increases across period, decreases down group\n• Electronegativity: Fluorine is most electronegative (4.0)",
              date: new Date().toLocaleDateString(),
            },
          ];
    } catch {
      return [];
    }
  });

  const [search, setSearch] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");

  const saveNotesToStorage = (updated: StudyNote[]) => {
    setNotes(updated);
    try {
      localStorage.setItem("novaslate_local_notes", JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save notes to localStorage:", err);
    }
  };

  const handleStartNewNote = () => {
    setEditingId(null);
    setFormTitle("");
    setFormContent("");
    setIsEditing(true);
  };

  const handleStartEditNote = (note: StudyNote) => {
    setEditingId(note.id);
    setFormTitle(note.title);
    setFormContent(note.content);
    setIsEditing(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const now = new Date().toLocaleDateString();
    if (editingId) {
      const updated = notes.map((n) =>
        n.id === editingId
          ? {
              ...n,
              title: formTitle.trim(),
              content: formContent.trim(),
              updatedAt: now,
            }
          : n
      );
      saveNotesToStorage(updated);
    } else {
      const newNote: StudyNote = {
        id: `note_${Date.now()}`,
        title: formTitle.trim(),
        content: formContent.trim(),
        date: now,
      };
      saveNotesToStorage([newNote, ...notes]);
    }

    setIsEditing(false);
    setEditingId(null);
    setFormTitle("");
    setFormContent("");
  };

  const [pendingDeleteNoteId, setPendingDeleteNoteId] = useState<string | null>(null);
  const [deletedNoteUndo, setDeletedNoteUndo] = useState<StudyNote | null>(null);
  const [undoTimer, setUndoTimer] = useState<any>(null);

  const confirmDeleteNote = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (target) {
      setDeletedNoteUndo(target);
      if (undoTimer) clearTimeout(undoTimer);
      const timer = setTimeout(() => {
        setDeletedNoteUndo(null);
      }, 7000);
      setUndoTimer(timer);
    }
    saveNotesToStorage(notes.filter((n) => n.id !== id));
    setPendingDeleteNoteId(null);
    if (editingId === id) {
      setIsEditing(false);
      setEditingId(null);
    }
  };

  const handleUndoDelete = () => {
    if (deletedNoteUndo) {
      saveNotesToStorage([deletedNoteUndo, ...notes]);
      setDeletedNoteUndo(null);
      if (undoTimer) clearTimeout(undoTimer);
    }
  };

  const handleCancelEdit = () => {
    if ((formTitle.trim() || formContent.trim()) && !editingId) {
      if (typeof window !== "undefined" && window.confirm("Discard unsaved note draft?")) {
        setIsEditing(false);
        setEditingId(null);
        setFormTitle("");
        setFormContent("");
      }
    } else {
      setIsEditing(false);
      setEditingId(null);
      setFormTitle("");
      setFormContent("");
    }
  };

  const filteredNotes = useMemo(() => {
    const q = search.toLowerCase();
    return notes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  }, [notes, search]);

  const wordCount = formContent.trim() ? formContent.trim().split(/\s+/).length : 0;

  return (
    <motion.div
      className="p-3.5 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-heading font-normal tracking-tight text-foreground">
            Study Notes
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 font-body">
            Capture revision notes, key formulas, and chapter summaries with instant local autosave
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-full border border-border/80 bg-card text-foreground text-xs placeholder:text-muted-foreground focus:outline-none focus:border-foreground/80 transition-all font-body"
            />
          </div>

          <BtnMain
            text={isEditing ? "Close Editor" : "New Note"}
            icon={isEditing ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            size="md"
            variant="primary"
            theme="black"
            onClick={() => (isEditing ? handleCancelEdit() : handleStartNewNote())}
          />
        </div>
      </div>

      {/* Note Editor Drawer / Panel */}
      <AnimatePresence>
        {isEditing && (
          <motion.form
            onSubmit={handleSaveNote}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden p-5 sm:p-7 rounded-3xl border border-border/80 bg-card shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground font-heading">
                {editingId ? "Edit Study Note" : "Create New Study Note"}
              </h3>
              <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                {wordCount} words · {formContent.length} chars
              </span>
            </div>

            <input
              type="text"
              placeholder="Note title (e.g. Chapter 4 Key Concepts)"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              required
              className="w-full h-10 px-4 rounded-xl border border-border/80 bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground/80 transition-all font-body"
            />

            <textarea
              placeholder="Write your study notes, formulas, or takeaways here..."
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              rows={5}
              className="w-full p-4 rounded-xl border border-border/80 bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-foreground/80 transition-all font-body resize-y"
            />

            <div className="flex justify-end gap-3 pt-1">
              <BtnMain
                text="Cancel"
                variant="secondary"
                theme="black"
                size="md"
                onClick={handleCancelEdit}
              />
              <BtnMain
                text={editingId ? "Update Note" : "Save Note"}
                type="submit"
                variant="primary"
                theme="black"
                size="md"
              />
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Notes Grid */}
      {filteredNotes.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const count = note.content.trim() ? note.content.trim().split(/\s+/).length : 0;
            return (
              <div
                key={note.id}
                className="rounded-3xl border border-border/80 bg-card p-5 flex flex-col justify-between gap-4 transition-all hover:border-foreground/30 hover:shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-medium text-foreground font-heading">
                      {note.title}
                    </h4>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditNote(note)}
                        aria-label={`Edit note: ${note.title}`}
                        className="p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                        title="Edit Note"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {pendingDeleteNoteId === note.id ? (
                        <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
                          <span className="text-[11px] font-mono text-destructive font-medium">Delete?</span>
                          <button
                            type="button"
                            onClick={() => confirmDeleteNote(note.id)}
                            className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[11px] font-mono font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteNoteId(null)}
                            className="px-2 py-0.5 rounded-full bg-secondary text-foreground text-[11px] font-mono hover:bg-secondary/80 transition-colors cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteNoteId(note.id)}
                          aria-label={`Delete note: ${note.title}`}
                          className="p-1.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                          title="Delete Note"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed font-body line-clamp-6">
                    {note.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-border/80 flex items-center justify-between text-xs font-mono text-muted-foreground uppercase tracking-wider">
                  <span>{note.updatedAt ? `Edited ${note.updatedAt}` : `Saved ${note.date}`}</span>
                  <span>{count} words</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-border/80 bg-card/40 p-12 text-center space-y-3">
          <FileText className="mx-auto h-8 w-8 text-muted-foreground opacity-35" />
          <p className="text-sm font-semibold text-foreground font-heading">
            {search ? "No matching notes found" : "No notes written yet"}
          </p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto font-body">
            Record chapter formulas, exam tips, and revision summaries right here.
          </p>
          <div className="pt-2">
            <BtnMain
              text="Create First Note"
              icon={<Plus className="w-3.5 h-3.5" />}
              size="md"
              variant="primary"
              theme="black"
              onClick={handleStartNewNote}
            />
          </div>
        </div>
      )}

      {/* Undo Delete Toast */}
      {deletedNoteUndo && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-foreground text-background shadow-lg text-xs font-body animate-in slide-in-from-bottom-3 duration-200">
          <span>Note &ldquo;{deletedNoteUndo.title}&rdquo; deleted.</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="underline font-semibold font-mono text-amber-300 hover:text-amber-200 cursor-pointer"
          >
            Undo
          </button>
        </div>
      )}
    </motion.div>
  );
}

/* =========================================================================
   MAIN DASHBOARD COMPONENT
   ========================================================================= */

export default function Dashboard({ onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userBooks, setUserBooks] = useState<StorageItem[]>([]);
  const [libraryBooks, setLibraryBooks] = useState<StorageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [activePdf, setActivePdf] = useState<{
    url: string;
    title: string;
    className?: string;
    subject?: string;
  } | null>(null);
  const [studyHubContext, setStudyHubContext] = useState<{
    classNum?: string;
    cacheKey?: string;
    chapterCode?: string;
  } | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleOpenPdf = useCallback(
    (url: string, title: string, className?: string, subject?: string) => {
      setActivePdf({ url, title, className, subject });
      try {
        const item = { url, title, className, subject, timestamp: Date.now() };
        const raw = localStorage.getItem("novaslate_recent_reads");
        const list = raw ? JSON.parse(raw) : [];
        const filtered = list.filter(
          (x: { url?: string; title?: string }) => x.url !== url && x.title !== title
        );
        localStorage.setItem(
          "novaslate_recent_reads",
          JSON.stringify([item, ...filtered].slice(0, 10))
        );
      } catch {
        // ignore storage errors
      }
    },
    []
  );

  const handleOpenStudyHub = useCallback(
    (classNum?: string, cacheKey?: string, chapterCode?: string) => {
      setStudyHubContext({ classNum, cacheKey, chapterCode });
      setActiveTab("pyqs");
    },
    []
  );

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const { data: userData } = await supabase.auth.getUser();

      const user = userData?.user;
      if (user) {
        const meta = user.user_metadata ?? {};
        setUserProfile({
          name: meta.full_name || meta.name || user.email?.split("@")[0] || "Student",
          email: user.email || "",
          classLabel: meta.grade ? `Class ${meta.grade}` : "Class 10",
          avatarUrl: meta.avatar_url || meta.picture || null,
        });
      } else {
        setUserProfile({
          name: "Guest Student",
          email: "student@novaslate.dev",
          classLabel: "Class 10",
          avatarUrl: null,
        });
      }

      const [privateBooks, publicBooks] = await Promise.all([
        getLocalUserBooks().then((books) =>
          books.map((b) => ({
            id: b.id,
            name: b.name,
            fullPath: b.fullPath,
            createdAt: b.createdAt,
            updatedAt: b.updatedAt,
            size: b.size,
            mimeType: b.mimeType,
          }))
        ),
        listCatalogItems(),
      ]);

      setUserBooks(privateBooks);
      setLibraryBooks(publicBooks);
    } catch {
      setUserProfile({
        name: "Guest Student",
        email: "student@novaslate.dev",
        classLabel: "Class 10",
        avatarUrl: null,
      });
      setUserBooks([]);
      setLibraryBooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onLogout?.();
  };

  if (loading || !userProfile) {
    return <SectionLoader label="dashboard" />;
  }

  const streak = getDailyStreak(userBooks);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col lg:flex-row selection:bg-foreground selection:text-background">
      {/* Pinned Architectural Sidebar (Desktop lg:flex) */}
      <aside
        id="dashboard-sidebar"
        className="hidden lg:flex fixed top-0 bottom-0 left-0 z-40 w-64 flex-col border-r border-border/80 bg-background"
      >
        {/* Brand Header */}
        <div className="p-5 flex items-center justify-between border-b border-border/80">
          <div className="flex items-center gap-3">
            <img
              src="/novaslate_icon.png"
              alt="NovaSlate"
              className="w-8 h-8 object-contain"
            />
            <div>
              <span className="font-heading font-semibold text-base tracking-tight text-foreground">
                NovaSlate
              </span>
              <span className="text-[11px] font-mono uppercase text-muted-foreground tracking-widest block">
                Curriculum Lab
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Items with Active Obsidian Pill Contract */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {sidebarNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-full text-xs font-mono uppercase tracking-wider transition-all duration-150 cursor-pointer touch-manipulation active:scale-[0.975] ${
                  isActive
                    ? "bg-foreground text-background font-semibold shadow-xs"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </div>

                {item.id === "books" && userBooks.length > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono ${
                      isActive
                        ? "bg-background text-foreground font-bold"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {userBooks.length}
                  </span>
                )}
                {item.id === "overview" && streak > 1 && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[11px] font-mono ${
                      isActive ? "text-[var(--pastel-amber-bg)]" : "text-[var(--pastel-amber-text)]"
                    }`}
                  >
                    <Flame className="h-2.5 w-2.5" />
                    <span>{streak}d</span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Architect Credit Tag */}
        <div className="px-4 py-2 text-center border-t border-border/50">
          <p className="text-xs font-mono text-muted-foreground/80 tracking-normal">
            NovaSlate · Built by <span className="font-semibold text-foreground">Reyansh Niranjan</span>
          </p>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3.5 border-t border-border/80 space-y-3">
          <div className="flex items-center justify-between px-1">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-secondary transition-colors cursor-pointer"
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          {/* User Profile Info */}
          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="relative shrink-0">
              {userProfile.avatarUrl ? (
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.name}
                  className="h-8 w-8 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background font-bold text-xs font-mono">
                  {userProfile.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-background" />
            </div>

            <div className="overflow-hidden text-left flex-1 min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {userProfile.name}
              </p>
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider block">
                {userProfile.classLabel}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Viewport Container */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-[100dvh]">
        {/* Sticky App Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/80 bg-background px-4 sm:px-8 safe-top">
          <div className="flex items-center gap-3">
            <img
              src="/novaslate_icon.png"
              alt="NovaSlate"
              className="w-7 h-7 object-contain lg:hidden"
            />
            <h2 className="text-base sm:text-lg font-heading font-normal text-foreground truncate">
              {tabTitles[activeTab]}
            </h2>
          </div>

          {/* Top Bar Telemetry */}
          <div className="flex items-center gap-2 sm:gap-3 font-mono">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-[var(--pastel-amber-bg)] text-[var(--pastel-amber-text)] border border-border/70">
              <Flame className="h-3.5 w-3.5" />
              <span>{streak}d</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-secondary/80 text-muted-foreground border border-border/70">
              <UserCircle2 className="h-3.5 w-3.5" />
              <span>{userProfile.classLabel}</span>
            </div>

            {/* Mobile Actions in Header */}
            <div className="lg:hidden flex items-center gap-1">
              <ThemeToggle />
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-secondary transition-colors touch-manipulation active:scale-95"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Dynamic Tab Body */}
        <main className="flex-1 overflow-y-auto pb-24 lg:pb-8 safe-pb-nav">
          {activeTab === "overview" ? (
            <DashboardOverview
              profile={userProfile}
              userBooks={userBooks}
              libraryBooks={libraryBooks}
              onTabChange={setActiveTab}
              onRefresh={fetchData}
              onOpenPdf={handleOpenPdf}
              isOnline={isOnline}
            />
          ) : activeTab === "library" ? (
            <NestedLibrary
              items={libraryBooks}
              userClass={userProfile.classLabel}
              onOpenPdf={handleOpenPdf}
              onOpenStudyHub={handleOpenStudyHub}
            />
          ) : activeTab === "pyqs" ? (
            <StudyHub
              initialClass={
                studyHubContext?.classNum || userProfile.classLabel?.replace(/\D/g, "") || "10"
              }
              initialCacheKey={studyHubContext?.cacheKey}
              initialChapterCode={studyHubContext?.chapterCode}
              onClose={() => setActiveTab("overview")}
              onOpenPdfForChapter={(code) => {
                const match = libraryBooks.find((b) =>
                  b.fullPath.toLowerCase().includes(code.toLowerCase())
                );
                if (match) {
                  const targetUrl = match.url || getInternetArchiveUrl(match.fullPath);
                  handleOpenPdf(targetUrl, match.name);
                } else {
                  setActiveTab("library");
                }
              }}
            />
          ) : activeTab === "notes" ? (
            <NotesSection />
          ) : activeTab === "books" ? (
            <BooksSection items={userBooks} onRefresh={fetchData} onOpenPdf={handleOpenPdf} />
          ) : null}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar in the Thumb Zone (<1024px) */}
      <nav
        role="navigation"
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border/80 safe-bottom-nav flex items-center justify-around h-16 px-2 lg:hidden shadow-lg"
      >
        {sidebarNav.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="flex-1 flex flex-col items-center justify-center py-1 px-0.5 rounded-xl transition-transform active:scale-[0.92] touch-manipulation focus-visible:outline-none"
            >
              <div
                className={`flex items-center justify-center h-7 px-3.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? "bg-foreground text-background font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span
                className={`text-[11px] mt-0.5 tracking-tight font-medium ${
                  isActive ? "text-foreground font-semibold" : "text-muted-foreground"
                }`}
              >
                {item.id === "overview"
                  ? "Dashboard"
                  : item.id === "library"
                  ? "Library"
                  : item.id === "pyqs"
                  ? "PYQs"
                  : item.id === "notes"
                  ? "Notes"
                  : "Bookshelf"}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Fullscreen In-App PDF Reader Modal */}
      <PdfReader
        isOpen={Boolean(activePdf)}
        onClose={() => setActivePdf(null)}
        pdfUrl={activePdf?.url || ""}
        title={activePdf?.title || ""}
        className={activePdf?.className}
        subject={activePdf?.subject}
      />
    </div>
  );
}
