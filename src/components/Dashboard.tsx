import React, { useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import type { User } from "@supabase/supabase-js";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Cpu,
  FileText,
  Loader2,
  LogOut,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { Button } from "./ui/button";

export interface DashboardProps {
  user: User | null;
  onBackToHome: () => void;
  onSignedOut: () => void;
}

type ModuleStatus = "In Progress" | "Coming Next";

interface RoadmapModule {
  id: string;
  title: string;
  eyebrow: string;
  status: ModuleStatus;
  description: string;
  meta: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: "atlas";
  externalHref?: string;
  externalLabel?: string;
}

const ROADMAP_MODULES: readonly RoadmapModule[] = [
  {
    id: "library",
    title: "Textbook Library",
    eyebrow: "Curriculum",
    status: "In Progress",
    description:
      "Browse Indian school textbooks organized by Class 1-12 grade, subject, and chapter with automated readability grading.",
    meta: "Class 1-12 · Grade -> Subject -> Chapter",
    icon: BookOpen,
  },
  {
    id: "reader",
    title: "PDF Reader",
    eyebrow: "Reading Engine",
    status: "Coming Next",
    description:
      "Distraction-free in-browser reader with zoom controls and offline downloads built for low-bandwidth devices.",
    meta: "In-Browser · Offline Download",
    icon: FileText,
  },
  {
    id: "atlas",
    title: "Atlas Hardware",
    eyebrow: "Offline Companion",
    status: "In Progress",
    description:
      "Open-source ESP32 textbook reader using MicroSD FAT32 storage for zero-connectivity classrooms and rural areas.",
    meta: "ESP32 · MicroSD FAT32",
    icon: Cpu,
    accent: "atlas",
    externalHref: "https://github.com/Reyansh-Niranjan/Atlas",
    externalLabel: "View Hardware Repo",
  },
];

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

function readMetadataString(user: User | null, key: string): string {
  const value = user?.user_metadata?.[key];
  return typeof value === "string" ? value.trim() : "";
}

export const Dashboard: React.FC<DashboardProps> = ({
  user,
  onBackToHome,
  onSignedOut,
}) => {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const email = user?.email ?? "Signed-in session";
  const fullName = readMetadataString(user, "full_name");
  const grade = readMetadataString(user, "grade");
  const greetingName = fullName ? fullName.split(/\s+/)[0] : "";

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setSignOutError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSignOutError(error.message);
      setIsSigningOut(false);
      return;
    }
    setIsSigningOut(false);
    onSignedOut();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-[var(--color-white-darker)] text-[var(--color-black)] selection:bg-[var(--color-accent)] selection:text-white">
        <a href="#dashboard-main" className="skip-link">
          Skip to workspace
        </a>

        <header className="sticky top-0 z-30 border-b border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)]/90 backdrop-blur-sm">
          <div className="u-container flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-2.5 rounded-md text-left transition-opacity hover:opacity-80"
                aria-label="Return to NovaSlate landing page"
              >
                <img
                  src="/novaslate_icon.png"
                  alt=""
                  className="h-7 w-7 rounded-md object-contain"
                />
                <span className="font-mono text-sm font-medium uppercase tracking-[0.06em] text-[var(--color-black)]">
                  NovaSlate
                </span>
              </button>
              <span className="hidden rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--color-gray-dark)] sm:inline-flex">
                Workspace
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-[var(--color-gray-lighter)] bg-[var(--color-white)] px-3 py-1.5 md:flex">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]"
                  aria-hidden="true"
                />
                <span className="max-w-[220px] truncate font-mono text-[11px] text-[var(--color-black)]">
                  {email}
                </span>
                {grade && (
                  <span className="rounded-full bg-[var(--color-white-darker)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--color-gray-dark)]">
                    {grade}
                  </span>
                )}
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={onBackToHome}
                dataText="Home"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Home</span>
                </span>
              </Button>

              <Button
                variant="default"
                size="sm"
                onClick={handleSignOut}
                disabled={isSigningOut}
                dataText={isSigningOut ? "Signing Out" : "Sign Out"}
              >
                <span className="inline-flex items-center gap-1.5">
                  {isSigningOut ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isSigningOut ? "Signing Out" : "Sign Out"}</span>
                </span>
              </Button>
            </div>
          </div>
        </header>

        <main
          id="dashboard-main"
          tabIndex={-1}
          className="u-container pb-20 pt-10 md:pt-14"
        >
          {signOutError && (
            <div
              role="alert"
              className="mb-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs text-red-700"
            >
              <AlertCircle
                className="h-4 w-4 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <span>{signOutError}</span>
            </div>
          )}

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
            className="rounded-3xl border border-[var(--color-gray-lighter)] bg-[var(--color-white-dark)] p-6 sm:p-10 md:p-12"
          >
            <div className="flex flex-col justify-between gap-6 border-b border-[var(--color-gray-lighter)] pb-8 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="t-l-md mb-3 flex items-center gap-2 text-[var(--color-gray-dark)]">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]"
                    aria-hidden="true"
                  />
                  Signed-in Session · REWORK Preview
                </p>
                <h1 className="t-h-xl text-[var(--color-heading)]">
                  {greetingName ? `Welcome, ${greetingName}.` : "Your workspace."}
                </h1>
                <p className="t-t-md mt-4 text-[var(--color-gray-dark)]">
                  NovaSlate is rebuilding its curriculum workspace from the ground
                  up. No placeholder data is wired yet. Modules below reflect the
                  active roadmap and will open here as each ships.
                </p>
              </div>

              <div className="flex flex-col gap-1 rounded-2xl border border-[var(--color-gray-lighter)] bg-[var(--color-white)] px-4 py-3 sm:min-w-[240px]">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-gray-dark)]">
                  Account
                </span>
                <span className="truncate text-sm font-medium text-[var(--color-black)]">
                  {email}
                </span>
                <span className="font-mono text-[11px] text-[var(--color-gray-dark)]">
                  {grade || "Grade not set"}
                </span>
              </div>
            </div>

            <div className="pt-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="t-l-lg text-[var(--color-black)]">
                  Planned Modules
                </h2>
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-gray-dark)]">
                  3 Core Surfaces · Zero Backend Mocks
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {ROADMAP_MODULES.map((mod, index) => {
                  const Icon = mod.icon;
                  const isAtlas = mod.accent === "atlas";

                  return (
                    <motion.article
                      key={mod.id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.35,
                        delay: 0.06 * index,
                        ease: EASE_EDITORIAL,
                      }}
                      className={`group flex h-full flex-col justify-between rounded-2xl border border-[var(--color-gray-lighter)] bg-[var(--color-white)] p-6 transition-all duration-300 motion-reduce:transition-none ${
                        isAtlas
                          ? "shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:-translate-y-1 hover:border-[#0F6B91]/40 hover:shadow-[0_12px_24px_rgba(15,107,145,0.08)]"
                          : "hover:-translate-y-0.5 hover:border-[var(--color-gray-light)]"
                      }`}
                    >
                      <div>
                        <div className="mb-5 flex items-center justify-between gap-3">
                          <span
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${
                              isAtlas
                                ? "border-[#0F6B91]/20 bg-[#0F6B91]/5 text-[#0F6B91]"
                                : "border-[var(--color-gray-lighter)] bg-[var(--color-white-dark)] text-[var(--color-black)]"
                            }`}
                          >
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
                              isAtlas
                                ? "border-[#0F6B91]/25 bg-[#0F6B91]/5 text-[#0F6B91]"
                                : "border-[var(--color-gray-lighter)] bg-[var(--color-white-darker)] text-[var(--color-gray-dark)]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isAtlas
                                  ? "bg-[#0F6B91]"
                                  : mod.status === "In Progress"
                                    ? "bg-[var(--color-accent)]"
                                    : "bg-[var(--color-gray)]"
                              }`}
                              aria-hidden="true"
                            />
                            {mod.status}
                          </span>
                        </div>

                        <p
                          className={`t-l-md mb-1.5 ${
                            isAtlas
                              ? "text-[#0F6B91]"
                              : "text-[var(--color-gray-dark)]"
                          }`}
                        >
                          {mod.eyebrow}
                        </p>
                        <h3
                          className={`t-h-xs transition-colors ${
                            isAtlas
                              ? "text-[var(--color-heading)] group-hover:text-[#0F6B91]"
                              : "text-[var(--color-heading)]"
                          }`}
                        >
                          {mod.title}
                        </h3>
                        <p className="t-t-2xs mt-3 text-[var(--color-gray-dark)]">
                          {mod.description}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-2 border-t border-[var(--color-gray-lighter)] pt-4">
                        <span className="font-mono text-[11px] text-[var(--color-gray-dark)]">
                          {mod.meta}
                        </span>

                        {mod.externalHref ? (
                          <a
                            href={mod.externalHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-[#0F6B91] underline-offset-4 hover:underline"
                          >
                            <span>{mod.externalLabel ?? "Open"}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-gray)]">
                            Queued
                          </span>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </motion.section>
        </main>
      </div>
    </MotionConfig>
  );
};

export default Dashboard;
