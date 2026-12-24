import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpDown,
  BookCheck,
  BookOpen,
  ChevronRight,
  Folder,
  FolderOpen,
  GraduationCap,
  LayoutGrid,
  List,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import { IA_BUCKET, getInternetArchiveUrl } from "../lib/curriculumCatalog";

export { IA_BUCKET, getInternetArchiveUrl };

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

export interface StorageItem {
  name: string;
  fullPath: string;
  createdAt: string | null;
  updatedAt: string | null;
  size: number | null;
  mimeType: string | null;
  url?: string;
}

interface NestedLibraryProps {
  items: StorageItem[];
  userClass?: string;
  onOpenPdf: (url: string, title: string, className?: string, subject?: string) => void;
}

interface ParsedBook {
  name: string;
  title: string;
  fullPath: string;
  className: string;
  subjectName: string;
  size: number | null;
  publicUrl: string;
  language: string;
}

interface ParsedSubject {
  name: string;
  className: string;
  books: ParsedBook[];
}

interface ParsedClass {
  name: string;
  classNumber: number;
  subjects: Record<string, ParsedSubject>;
  totalBooks: number;
}

export const SAMPLE_NCERT_CATALOG: StorageItem[] = [
  { name: "Mathematics - Chapter 1 Real Numbers.pdf", fullPath: "Class 10/Mathematics/Mathematics - Chapter 1 Real Numbers.pdf", createdAt: null, updatedAt: null, size: 4200000, mimeType: "application/pdf" },
  { name: "Science - Chapter 1 Chemical Reactions.pdf", fullPath: "Class 10/Science/Science - Chapter 1 Chemical Reactions.pdf", createdAt: null, updatedAt: null, size: 5800000, mimeType: "application/pdf" },
  { name: "Social Science - India and Contemporary World.pdf", fullPath: "Class 10/Social Science/Social Science - India and Contemporary World.pdf", createdAt: null, updatedAt: null, size: 8400000, mimeType: "application/pdf" },
  { name: "English - First Flight.pdf", fullPath: "Class 10/English/English - First Flight.pdf", createdAt: null, updatedAt: null, size: 3600000, mimeType: "application/pdf" },
  { name: "Physics - Chapter 1 Electric Charges.pdf", fullPath: "Class 12/Physics/Physics - Chapter 1 Electric Charges.pdf", createdAt: null, updatedAt: null, size: 7100000, mimeType: "application/pdf" },
  { name: "Chemistry - Solid State.pdf", fullPath: "Class 12/Chemistry/Chemistry - Solid State.pdf", createdAt: null, updatedAt: null, size: 6500000, mimeType: "application/pdf" },
  { name: "Mathematics - Part 1.pdf", fullPath: "Class 12/Mathematics/Mathematics - Part 1.pdf", createdAt: null, updatedAt: null, size: 9200000, mimeType: "application/pdf" },
  { name: "Physics - Physical World.pdf", fullPath: "Class 11/Physics/Physics - Physical World.pdf", createdAt: null, updatedAt: null, size: 5400000, mimeType: "application/pdf" },
  { name: "Chemistry - Some Basic Concepts.pdf", fullPath: "Class 11/Chemistry/Chemistry - Some Basic Concepts.pdf", createdAt: null, updatedAt: null, size: 6100000, mimeType: "application/pdf" },
  { name: "Mathematics - Number Systems.pdf", fullPath: "Class 9/Mathematics/Mathematics - Number Systems.pdf", createdAt: null, updatedAt: null, size: 4800000, mimeType: "application/pdf" },
  { name: "Science - Matter in Our Surroundings.pdf", fullPath: "Class 9/Science/Science - Matter in Our Surroundings.pdf", createdAt: null, updatedAt: null, size: 5100000, mimeType: "application/pdf" },
  { name: "Mathematics - Rational Numbers.pdf", fullPath: "Class 8/Mathematics/Mathematics - Rational Numbers.pdf", createdAt: null, updatedAt: null, size: 3900000, mimeType: "application/pdf" },
  { name: "Science - Crop Production.pdf", fullPath: "Class 8/Science/Science - Crop Production.pdf", createdAt: null, updatedAt: null, size: 4100000, mimeType: "application/pdf" },
  { name: "Mathematics - Integers.pdf", fullPath: "Class 7/Mathematics/Mathematics - Integers.pdf", createdAt: null, updatedAt: null, size: 3200000, mimeType: "application/pdf" },
  { name: "Science - Nutrition in Plants.pdf", fullPath: "Class 7/Science/Science - Nutrition in Plants.pdf", createdAt: null, updatedAt: null, size: 3500000, mimeType: "application/pdf" },
  { name: "Mathematics - Knowing Our Numbers.pdf", fullPath: "Class 6/Mathematics/Mathematics - Knowing Our Numbers.pdf", createdAt: null, updatedAt: null, size: 2900000, mimeType: "application/pdf" },
  { name: "Science - Food Where Does It Come From.pdf", fullPath: "Class 6/Science/Science - Food Where Does It Come From.pdf", createdAt: null, updatedAt: null, size: 3100000, mimeType: "application/pdf" },
  { name: "Math-Magic - Book 5.pdf", fullPath: "Class 5/Mathematics/Math-Magic - Book 5.pdf", createdAt: null, updatedAt: null, size: 2400000, mimeType: "application/pdf" },
  { name: "Math-Magic - Book 4.pdf", fullPath: "Class 4/Mathematics/Math-Magic - Book 4.pdf", createdAt: null, updatedAt: null, size: 2100000, mimeType: "application/pdf" },
  { name: "Math-Magic - Book 3.pdf", fullPath: "Class 3/Mathematics/Math-Magic - Book 3.pdf", createdAt: null, updatedAt: null, size: 1900000, mimeType: "application/pdf" },
  { name: "Math-Magic - Book 2.pdf", fullPath: "Class 2/Mathematics/Math-Magic - Book 2.pdf", createdAt: null, updatedAt: null, size: 1800000, mimeType: "application/pdf" },
  { name: "Math-Magic - Book 1.pdf", fullPath: "Class 1/Mathematics/Math-Magic - Book 1.pdf", createdAt: null, updatedAt: null, size: 1700000, mimeType: "application/pdf" },
];

const thumbnailCache = new Map<string, string>();

const PdfCoverThumbnail: React.FC<{
  fullPath: string;
  title: string;
  url?: string;
  aspect?: "portrait" | "thumb";
}> = ({ fullPath, title, url, aspect = "portrait" }) => {
  const [thumbSrc, setThumbSrc] = useState<string | null>(thumbnailCache.get(fullPath) || null);
  const [loading, setLoading] = useState(!thumbnailCache.has(fullPath));
  const [hasError, setHasError] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    if (thumbnailCache.has(fullPath)) {
      setThumbSrc(thumbnailCache.get(fullPath)!);
      setLoading(false);
      return;
    }

    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const renderCover = async () => {
      try {
        setLoading(true);
        const targetUrl = url || getInternetArchiveUrl(fullPath);
        loadingTask = pdfjsLib.getDocument({
          url: targetUrl,
          cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@legacy/cmaps/",
          cMapPacked: true,
        });

        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 0.45 });
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        thumbnailCache.set(fullPath, dataUrl);
        page.cleanup();
        pdf.cleanup();
        pdf.destroy();
        canvas.width = 0;
        canvas.height = 0;

        if (isMountedRef.current) {
          setThumbSrc(dataUrl);
          setLoading(false);
        }
      } catch {
        if (isMountedRef.current) {
          setHasError(true);
          setLoading(false);
        }
      }
    };

    renderCover();
    return () => {
      isMountedRef.current = false;
      loadingTask?.destroy();
    };
  }, [fullPath, url]);

  const sizeClass = aspect === "thumb" ? "h-14 w-11 flex-shrink-0" : "h-52 w-full";

  if (loading) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-md border border-border bg-secondary/50 overflow-hidden ${sizeClass}`}
      >
        <div className="flex flex-col items-center gap-1.5 opacity-40 text-muted-foreground">
          <BookOpen className={aspect === "thumb" ? "h-4 w-4" : "h-7 w-7"} />
          {aspect !== "thumb" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        </div>
      </div>
    );
  }

  if (hasError || !thumbSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-secondary rounded-md border border-border text-muted-foreground ${sizeClass}`}
      >
        <BookOpen className={aspect === "thumb" ? "h-5 w-5" : "h-10 w-10 opacity-60"} />
        {aspect !== "thumb" && (
          <span className="mt-2 text-xs font-mono uppercase tracking-wider">NCERT Book</span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-md border border-border ${sizeClass}`}>
      <img
        src={thumbSrc}
        alt={`Cover of ${title}`}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        loading="lazy"
      />
    </div>
  );
};

function formatTitle(name: string): string {
  return name.replace(/\.pdf$/i, "").replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
}

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "--";
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? `${(bytes / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`;
}

function extractLanguage(title: string): string {
  const match = title.match(/\(([^)]+)\)$/);
  return match?.[1]?.trim() || "Standard";
}

export const NestedLibrary: React.FC<NestedLibraryProps> = ({
  items,
  userClass,
  onOpenPdf,
}) => {
  const normalizedUserClass = useMemo(() => {
    if (!userClass) return null;
    const match = userClass.match(/\d+/);
    return match ? `Class ${match[0]}` : userClass;
  }, [userClass]);

  const [selectedClass, setSelectedClass] = useState<string | null>(normalizedUserClass);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const [sortBy, setSortBy] = useState<"name" | "size">("name");

  useEffect(() => {
    if (normalizedUserClass && !selectedClass) setSelectedClass(normalizedUserClass);
  }, [normalizedUserClass, selectedClass]);

  const { classMap, allBooks, sortedClasses } = useMemo(() => {
    const map: Record<string, ParsedClass> = {};
    const books: ParsedBook[] = [];
    const activeItems = items.length > 0 ? items : SAMPLE_NCERT_CATALOG;

    for (const item of activeItems) {
      if (!item.name.toLowerCase().endsWith(".pdf")) continue;
      const parts = item.fullPath.split("/");
      const className = parts.length >= 2 ? parts[0] : "Class 10";
      const subjectName = parts.length >= 3 ? parts[1] : "General";
      const rawTitle = parts[parts.length - 1];
      const classNumber = parseInt(className.match(/\d+/)?.[0] || "0", 10);
      const formatted = formatTitle(rawTitle);

      const parsed: ParsedBook = {
        name: item.name,
        title: formatted,
        fullPath: item.fullPath,
        className,
        subjectName,
        size: item.size,
        publicUrl: item.url || getInternetArchiveUrl(item.fullPath),
        language: extractLanguage(formatted),
      };
      books.push(parsed);

      if (!map[className]) {
        map[className] = { name: className, classNumber, subjects: {}, totalBooks: 0 };
      }
      map[className].totalBooks += 1;
      if (!map[className].subjects[subjectName]) {
        map[className].subjects[subjectName] = { name: subjectName, className, books: [] };
      }
      map[className].subjects[subjectName].books.push(parsed);
    }

    return {
      classMap: map,
      allBooks: books,
      sortedClasses: Object.values(map).sort((a, b) => a.classNumber - b.classNumber),
    };
  }, [items]);

  const availableLanguages = useMemo(() => {
    const langs = new Set(allBooks.map((b) => b.language));
    return ["All", ...Array.from(langs).sort()];
  }, [allBooks]);

  const filterAndSort = (list: ParsedBook[]) => {
    const filtered =
      selectedLanguage === "All" ? list : list.filter((b) => b.language === selectedLanguage);
    return [...filtered].sort((a, b) =>
      sortBy === "name" ? a.title.localeCompare(b.title) : (b.size || 0) - (a.size || 0)
    );
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return filterAndSort(
      allBooks.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.subjectName.toLowerCase().includes(q) ||
          b.className.toLowerCase().includes(q) ||
          b.language.toLowerCase().includes(q)
      )
    );
  }, [allBooks, searchQuery, selectedLanguage, sortBy]);

  const currentSubjectBooks = useMemo(() => {
    if (!selectedClass || !selectedSubject) return [];
    return filterAndSort(classMap[selectedClass]?.subjects[selectedSubject]?.books || []);
  }, [classMap, selectedClass, selectedSubject, selectedLanguage, sortBy]);

  const handleOpenBook = (book: ParsedBook) => {
    onOpenPdf(book.publicUrl, book.title, book.className, book.subjectName);
  };

  const renderBooks = (books: ParsedBook[]) =>
    viewMode === "grid" ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {books.map((book) => (
          <div
            key={book.fullPath}
            className="group rounded-2xl border border-border/80 bg-card p-3 flex flex-col gap-3 hover:border-foreground/30 transition-colors"
          >
            <button
              type="button"
              onClick={() => handleOpenBook(book)}
              className="w-full text-left cursor-pointer"
            >
              <PdfCoverThumbnail fullPath={book.fullPath} title={book.title} url={book.publicUrl} />
              <div className="mt-3 space-y-1">
                <h3 className="text-sm font-heading font-medium text-foreground line-clamp-2">
                  {book.title}
                </h3>
                <p className="text-[11px] font-mono text-muted-foreground">
                  {book.className} · {book.subjectName} · {formatBytes(book.size)}
                </p>
              </div>
            </button>
          </div>
        ))}
      </div>
    ) : (
      <div className="rounded-2xl border border-border/80 bg-card divide-y divide-border/70">
        {books.map((book) => (
          <button
            key={book.fullPath}
            type="button"
            onClick={() => handleOpenBook(book)}
            className="group w-full p-3 flex items-center gap-3.5 text-left hover:bg-secondary/50 transition-colors cursor-pointer"
          >
            <PdfCoverThumbnail
              fullPath={book.fullPath}
              title={book.title}
              url={book.publicUrl}
              aspect="thumb"
            />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-heading font-medium text-foreground truncate">
                {book.title}
              </h3>
              <p className="text-xs font-mono text-muted-foreground">
                {book.className} · {book.subjectName} · {book.language}
              </p>
            </div>
            <span className="text-xs font-mono text-muted-foreground shrink-0">
              {formatBytes(book.size)}
            </span>
          </button>
        ))}
      </div>
    );

  return (
    <motion.div
      className="p-3.5 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary text-foreground shrink-0 border border-border/60">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-3xl font-heading font-normal text-foreground tracking-[-0.02em]">
              NCERT Digital Library
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                <BookCheck className="h-3.5 w-3.5 text-foreground" />
                <span>{allBooks.length} Verified Textbooks</span>
              </span>
              {normalizedUserClass && (
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-mono uppercase bg-secondary/80 text-muted-foreground border border-border/70">
                  <Sparkles className="h-3 w-3 text-amber-500" />
                  <span>Your Class: {normalizedUserClass}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search catalog across classes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 rounded-full border border-border/80 bg-card pl-10 pr-9 text-xs sm:text-sm text-foreground focus:outline-none focus:border-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center p-1 rounded-full border border-border/80 bg-card shrink-0">
            {(
              [
                ["grid", LayoutGrid],
                ["list", List],
              ] as const
            ).map(([modeKey, Icon]) => (
              <button
                key={modeKey}
                type="button"
                onClick={() => setViewMode(modeKey)}
                aria-label={`${modeKey} view`}
                className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                  viewMode === modeKey
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
          <button
            type="button"
            onClick={() => {
              setSelectedClass(null);
              setSelectedSubject(null);
              setSelectedLanguage("All");
              setSearchQuery("");
            }}
            className="hover:text-foreground cursor-pointer"
          >
            All Classes
          </button>
          {selectedClass && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject(null);
                  setSelectedLanguage("All");
                }}
                className="hover:text-foreground cursor-pointer"
              >
                {selectedClass}
              </button>
            </>
          )}
          {selectedSubject && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-foreground font-semibold">{selectedSubject}</span>
            </>
          )}
        </nav>

        {(searchQuery || selectedSubject) && (
          <div className="flex items-center gap-2 text-xs font-mono">
            {availableLanguages.length > 2 && (
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="h-8 px-2.5 rounded-full border border-border bg-card text-foreground"
                aria-label="Filter by language"
              >
                {availableLanguages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setSortBy((prev) => (prev === "name" ? "size" : "name"))}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border bg-card text-foreground cursor-pointer"
            >
              <ArrowUpDown className="h-3 w-3" />
              <span>{sortBy === "name" ? "A–Z" : "Size"}</span>
            </button>
          </div>
        )}
      </div>

      {searchQuery.trim() ? (
        <div className="space-y-3">
          <p className="text-xs font-mono text-muted-foreground">
            {searchResults.length} result{searchResults.length === 1 ? "" : "s"} for "{searchQuery}"
          </p>
          {searchResults.length > 0 ? (
            renderBooks(searchResults)
          ) : (
            <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
              No textbooks matched your search.
            </div>
          )}
        </div>
      ) : !selectedClass ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {sortedClasses.map((cls) => (
            <button
              key={cls.name}
              type="button"
              onClick={() => {
                setSelectedClass(cls.name);
                setSelectedSubject(null);
              }}
              className="rounded-2xl border border-border/80 bg-card p-5 text-left hover:border-foreground/30 transition-colors cursor-pointer space-y-2"
            >
              <Folder className="h-6 w-6 text-primary" />
              <div className="font-heading font-medium text-foreground">{cls.name}</div>
              <div className="text-xs font-mono text-muted-foreground">
                {cls.totalBooks} book{cls.totalBooks === 1 ? "" : "s"}
              </div>
            </button>
          ))}
        </div>
      ) : !selectedSubject ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedClass(null)}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to all classes</span>
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.values(classMap[selectedClass]?.subjects || {}).map((subj) => (
              <button
                key={subj.name}
                type="button"
                onClick={() => setSelectedSubject(subj.name)}
                className="rounded-2xl border border-border/80 bg-card p-5 text-left hover:border-foreground/30 transition-colors cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <FolderOpen className="h-5 w-5 text-primary" />
                  <div>
                    <div className="font-heading font-medium text-foreground">{subj.name}</div>
                    <div className="text-xs font-mono text-muted-foreground">
                      {subj.books.length} book{subj.books.length === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSelectedSubject(null)}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {selectedClass} subjects</span>
          </button>
          {renderBooks(currentSubjectBooks)}
        </div>
      )}
    </motion.div>
  );
};
