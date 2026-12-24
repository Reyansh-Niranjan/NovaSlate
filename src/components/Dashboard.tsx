import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LogOut,
  Settings,
  Users,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { NestedLibrary, SAMPLE_NCERT_CATALOG } from "./NestedLibrary";
import ThemeToggle from "./ThemeToggle";
import { Button } from "./ui/button";

const PdfReader = lazy(() =>
  import("./PdfReader").then((mod) => ({ default: mod.PdfReader }))
);

export interface DashboardProps {
  onLogout?: () => void;
}

type DashboardTab = "library" | "community";

interface ActivePdf {
  url: string;
  title: string;
  className?: string;
  subject?: string;
}

interface LastReadEntry extends ActivePdf {
  openedAt: string;
}

const LAST_READ_STORAGE_KEY = "novaslate_last_read";

const STUDENT_GRADES = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);

function normalizeStudentGrade(raw?: string | null): string {
  const num = raw ? parseInt(raw.match(/\d+/)?.[0] || "", 10) : NaN;
  return num >= 1 && num <= 12 ? `Class ${num}` : "Class 10";
}

function readLastOpenedBook(): LastReadEntry | null {
  try {
    const raw = localStorage.getItem(LAST_READ_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastReadEntry>;
    if (typeof parsed.url !== "string" || typeof parsed.title !== "string") return null;
    return {
      url: parsed.url,
      title: parsed.title,
      className: parsed.className,
      subject: parsed.subject,
      openedAt: parsed.openedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export default function Dashboard({ onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("library");
  const [studentName, setStudentName] = useState("Student");
  const [studentEmail, setStudentEmail] = useState("");
  const [accountGrade, setAccountGrade] = useState("Class 10");

  const [isScrolled, setIsScrolled] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [pendingGrade, setPendingGrade] = useState("Class 10");
  const [isSavingGrade, setIsSavingGrade] = useState(false);
  const [gradeStatus, setGradeStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [activePdf, setActivePdf] = useState<ActivePdf | null>(null);
  const [lastRead, setLastRead] = useState<LastReadEntry | null>(readLastOpenedBook);

  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted || !data.user) return;
        const meta = data.user.user_metadata || {};
        const name =
          typeof meta.full_name === "string" && meta.full_name.trim()
            ? meta.full_name.trim()
            : data.user.email?.split("@")[0] || "Student";
        const grade = normalizeStudentGrade(typeof meta.grade === "string" ? meta.grade : null);
        setStudentName(name);
        setStudentEmail(data.user.email || "");
        setAccountGrade(grade);
        setPendingGrade(grade);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isSettingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSettingsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSettingsOpen]);

  const handleOpenPdf = useCallback(
    (url: string, title: string, className?: string, subject?: string) => {
      const entry: LastReadEntry = {
        url,
        title,
        className,
        subject,
        openedAt: new Date().toISOString(),
      };
      setActivePdf({ url, title, className, subject });
      setLastRead(entry);
      try {
        localStorage.setItem(LAST_READ_STORAGE_KEY, JSON.stringify(entry));
      } catch {
        // Ignore storage quota errors
      }
    },
    []
  );

  const handleOpenSettings = () => {
    setPendingGrade(accountGrade);
    setGradeStatus(null);
    setIsSettingsOpen(true);
  };

  const handleSaveAccountGrade = async () => {
    if (isSavingGrade) return;
    setIsSavingGrade(true);
    setGradeStatus(null);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { grade: pendingGrade },
      });
      if (error) throw error;
      setAccountGrade(pendingGrade);
      setGradeStatus({ type: "success", message: `Account grade updated to ${pendingGrade}.` });
    } catch (err) {
      setGradeStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Could not update account grade.",
      });
    } finally {
      setIsSavingGrade(false);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await supabase.auth.signOut();
    } catch {
      // Clear view even when offline
    } finally {
      setIsSigningOut(false);
      setIsSettingsOpen(false);
      onLogout?.();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-background text-foreground flex flex-col transition-colors duration-200">
        <header
          className={`sticky top-0 z-30 transition-all duration-300 ${
            isScrolled
              ? "pt-3 px-4 bg-transparent border-b border-transparent pointer-events-none"
              : "border-b border-border bg-card"
          }`}
        >
          <div className={`ns-bar-shell ${isScrolled ? "is-compact" : "is-full"}`}>
            <a
              href="#dashboard"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab("library");
              }}
              className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            >
              <img
                src="/novaslate_icon.png"
                alt="NovaSlate"
                className={`object-contain transition-all duration-300 ${
                  isScrolled ? "w-6 h-6" : "w-8 h-8"
                }`}
              />
              <span
                className={`font-heading font-bold tracking-tight text-foreground transition-all duration-300 hidden sm:inline ${
                  isScrolled ? "text-sm" : "text-lg"
                }`}
              >
                NovaSlate
              </span>
            </a>

            <nav
              role="tablist"
              aria-label="Dashboard sections"
              className="relative inline-flex items-center gap-1 p-1 rounded-full bg-background border border-border"
            >
              {(
                [
                  { id: "library", label: "Library", icon: BookOpen },
                  { id: "community", label: "Peer Community", icon: Users },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative z-10 inline-flex items-center gap-1.5 rounded-full text-xs font-mono uppercase tracking-wider whitespace-nowrap transition-colors duration-150 cursor-pointer touch-manipulation ${
                      isScrolled ? "h-8 px-2.5 sm:px-3.5 text-[11px]" : "h-9 px-3.5 sm:px-4"
                    } ${
                      isActive ? "text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="dashboard-active-tab"
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 rounded-full bg-card border border-border shadow-xs -z-10"
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleOpenSettings}
              aria-label="Open settings"
              title="Settings"
              className={`inline-flex items-center justify-center rounded-full border border-border bg-secondary hover:bg-card text-foreground transition-all active:scale-[0.96] cursor-pointer touch-manipulation shrink-0 ${
                isScrolled ? "w-8 h-8" : "w-10 h-10"
              }`}
            >
              <Settings className={isScrolled ? "w-3.5 h-3.5" : "w-4 h-4"} />
            </button>
          </div>
        </header>

        <main
          id="main-content"
          className="max-w-[84rem] w-full mx-auto px-4 sm:px-6 pt-9 pb-12 flex-1 space-y-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-primary mb-1">
                Student Workspace · {accountGrade}
              </p>
              <h1 className="font-heading text-2xl sm:text-4xl font-medium tracking-tight text-foreground leading-none">
                Every textbook on your desk.
              </h1>
            </div>

            {lastRead && (
              <Button
                dataText="Resume Reading"
                onClick={() =>
                  handleOpenPdf(lastRead.url, lastRead.title, lastRead.className, lastRead.subject)
                }
                className="self-start sm:self-auto"
              >
                Resume: {lastRead.title}
              </Button>
            )}
          </motion.div>

          <AnimatePresence mode="wait">
            {activeTab === "library" ? (
              <motion.div
                key="library"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="pt-6 border-t border-border"
              >
                <NestedLibrary
                  key={accountGrade}
                  items={SAMPLE_NCERT_CATALOG}
                  userClass={accountGrade}
                  onOpenPdf={handleOpenPdf}
                />
              </motion.div>
            ) : (
              <motion.div
                key="community"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="pt-10 border-t border-border"
              >
                <div className="rounded-2xl border border-border bg-card p-8 sm:p-12 text-center space-y-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary border border-border text-xs font-mono uppercase tracking-wider text-primary">
                    <Users className="w-3.5 h-3.5" />
                    <span>Peer Community · Placeholder</span>
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                    {accountGrade} peer discussions are{" "}
                    <span className="italic font-serif font-normal text-primary">coming soon.</span>
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Chapter discussion threads and shared revision notes for {accountGrade} students are being prepared.
                  </p>
                  <div className="pt-2">
                    <Button onClick={() => setActiveTab("library")}>Back to Library</Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <AnimatePresence>
          {isSettingsOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="settings-modal-title"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setIsSettingsOpen(false)}
                className="fixed inset-0 bg-black/50 backdrop-blur-xs"
                aria-hidden="true"
              />
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.96 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 w-full max-w-md rounded-3xl border border-border bg-card text-card-foreground p-6 sm:p-7 shadow-lg space-y-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Student Account
                    </span>
                    <h2
                      id="settings-modal-title"
                      className="font-heading text-xl font-semibold text-foreground mt-0.5"
                    >
                      Settings
                    </h2>
                    {studentEmail && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {studentName} · {studentEmail}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    aria-label="Close settings"
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-border bg-secondary hover:bg-muted text-foreground transition-colors cursor-pointer touch-manipulation"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <label
                    htmlFor="account-grade-select"
                    className="text-xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-primary" />
                    <span>Default Account Grade</span>
                  </label>
                  <div className="flex items-center gap-2.5">
                    <select
                      id="account-grade-select"
                      value={pendingGrade}
                      onChange={(e) => {
                        setPendingGrade(e.target.value);
                        setGradeStatus(null);
                      }}
                      className="flex-1 h-11 px-3.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:border-primary transition-colors cursor-pointer"
                    >
                      {STUDENT_GRADES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleSaveAccountGrade}
                      disabled={isSavingGrade || pendingGrade === accountGrade}
                      className="h-11 px-5 rounded-xl bg-foreground text-background text-xs font-mono uppercase tracking-wider font-semibold disabled:bg-secondary disabled:text-muted-foreground disabled:border disabled:border-border disabled:cursor-not-allowed cursor-pointer touch-manipulation transition-colors"
                    >
                      {isSavingGrade ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
                    </button>
                  </div>
                  {gradeStatus && (
                    <div
                      role={gradeStatus.type === "error" ? "alert" : "status"}
                      className="p-3 rounded-xl border border-border bg-secondary text-xs flex items-center gap-2 text-foreground"
                    >
                      {gradeStatus.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                      )}
                      <span>{gradeStatus.message}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">Appearance</p>
                    <p className="text-xs text-muted-foreground">
                      Switch between light and dark workspace theme
                    </p>
                  </div>
                  <ThemeToggle />
                </div>

                <div className="pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 px-4 rounded-full border border-border bg-secondary hover:bg-muted text-xs font-mono uppercase tracking-wider font-semibold text-foreground transition-colors active:scale-[0.98] disabled:opacity-50 cursor-pointer touch-manipulation"
                  >
                    {isSigningOut ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <LogOut className="w-4 h-4" />
                    )}
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {activePdf && (
          <Suspense fallback={null}>
            <PdfReader
              isOpen={true}
              onClose={() => setActivePdf(null)}
              pdfUrl={activePdf.url}
              title={activePdf.title}
              className={activePdf.className}
              subject={activePdf.subject}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
