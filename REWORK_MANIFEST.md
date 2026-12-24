# NovaSlate REWORK Manifest

Source: `D:\NovaSlate` (`main`)
Target: `D:\NovaSlate-REWORK` (`REWORK`)
Total tracked files on main: 394

Buckets: `TODO` | `KEEP` (Copy full) | `REWORK` (Copy verbatim, rework later) | `SCRATCH` (Skip / plan later)

## 1. Foundation & Config

| File | Bucket | Notes |
| :--- | :---: | :--- |
| `package.json` | REMADE | Removed 9 unused deps (@gsap/react, @radix-ui/react-icons, @webprodigies/flute, clsx, pdfjs-dist, radix-ui, tailwind-merge, puppeteer-core, tsx) |
| `package-lock.json` | REMADE | Regenerated via npm install after trimming unused dependencies |
| `tsconfig.json` | REWORK | Copied verbatim; revisit paths/refs if needed |
| `tsconfig.app.json` | KEEP | Copied verbatim; required by tsconfig.json references |
| `tsconfig.node.json` | KEEP | Copied verbatim; required by tsconfig.json references |
| `vite.config.ts` | REMADE | Removed /api/studyos dev proxy after dropping StudyOS |
| `tailwind.config.js` | REMADE | Added minimal Tailwind 3 config with content globs and only active font/surface tokens referencing DESIGN.md CSS vars |
| `postcss.config.cjs` | REWORK | Copied verbatim; revisit when Tailwind config is rebuilt |
| `eslint.config.js` | REWORK | Copied verbatim; tighten softened warnings later |
| `oxlint.config.ts` | KEEP | Copied verbatim |
| `components.json` | SCRATCH | Skipped; regenerate with shadcn after Tailwind rebuild |
| `index.html` | REWORK | Copied verbatim; revisit fonts, metadata, and impeccable attrs later |
| `.gitignore` | KEEP | Copied verbatim |
| `.gitattributes` | SCRATCH | Skipped; only configured graphify merge driver |
| `.vercelignore` | KEEP | Copied verbatim |
| `.env.example` | SCRATCH | Skipped; write fresh env template later |
| `.env.local` | KEEP | Copied verbatim for local dev (ignored by .gitignore; do not commit) |
| `vercel.json` | KEEP | Copied verbatim |
| `netlify.toml` | SCRATCH | Skipped; redundant with vercel.json and unauthenticated StudyOS proxy |
| `supabase/config.toml` | KEEP | Copied verbatim |
| `supabase/.gitignore` | SCRATCH | Skipped; re-init Supabase from scratch after triage |
| `.github/workflows/dependabot-automerge.yml` | KEEP | Copied verbatim |
| `.github/workflows/scrape_and_replenish.yml` | SCRATCH | Skipped; rebuild workflow later after scraper rework |
| `skills-lock.json` | SCRATCH | Skipped; agent-skills lockfile, not part of app |

## 2. Backend, Scrapers & Scripts

| File | Bucket | Notes |
| :--- | :---: | :--- |
| `api/studyos/[...path].ts` | SCRATCH | Skipped; rebuild proxy/auth later if keeping StudyOS |
| `scraper/catalog.json` | SCRATCH | Skipped; regenerate catalog later |
| `scraper/catalog.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/checkpoint.json` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/download_books.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/downloader.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/failed_combinations.json` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/ia_uploader.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/main.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/ncert_book_codes.json` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/ncert_scraper.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/optimizer.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/README.md` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/requirements.txt` | SCRATCH | Skipped; scraper will be built from scratch |
| `scraper/scraper.py` | SCRATCH | Skipped; scraper will be built from scratch |
| `scripts/analyze_bubbledrop.py` | SCRATCH | Skipped; one-off audio beat analysis script |
| `scripts/bubbledrop_analysis.json` | SCRATCH | Skipped; bubbledrop media/analysis removed |
| `scripts/catalog_schema.sql` | SCRATCH | Skipped; re-init Supabase schema from scratch |
| `scripts/check-supabase.js` | SCRATCH | Skipped; tied to old Supabase schema and IA setup |
| `scripts/fetch-pyq.js` | SCRATCH | Skipped; one-off StudyOS API probe |
| `supabase/migrations/20261001101049_schema.sql` | REWORK | Copied verbatim as schema blueprint; re-init Supabase from scratch later |

## 3. Frontend (`src/`)

| File | Bucket | Notes |
| :--- | :---: | :--- |
| `src/App.tsx` | REMADE | Wired Dashboard view toggle for signed-in Supabase sessions with back-to-landing navigation |
| `src/assets/hero.png` | SCRATCH | Unused Vite starter asset |
| `src/assets/react.svg` | SCRATCH | Unused Vite starter asset |
| `src/assets/vite.svg` | SCRATCH | Unused Vite starter asset |
| `src/components/Dashboard.tsx` | REMADE | Regenerated clean signed-in workspace shell matching DESIGN.md & PRODUCT.md (no mock APIs, Supabase sign out, roadmap cards) |
| `src/components/ErrorBoundary.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/components/Footer.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/components/Header.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/components/landing/Calculator.tsx` | SCRATCH | Orphaned component (0 imports in src/) |
| `src/components/landing/Catchphrase.tsx` | REMADE | Code-only optimization: rAF-throttled resize listener with cleanup cancel (zero design changes) |
| `src/components/landing/ContactModal.tsx` | REMADE | Code-only optimization: typed ContactInitialData, removed unused isAnimatingRef & redundant window checks (zero design changes) |
| `src/components/landing/CustomScrollbar.tsx` | SCRATCH | Orphaned component (0 imports in src/) |
| `src/components/landing/ExecutionCanvas.tsx` | SCRATCH | Orphaned component (0 imports in src/) |
| `src/components/landing/Faq.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/FinalCta.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/Footer.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/Header.tsx` | REMADE | Removed unused onOpenContact prop, dead router-link classes, legacy font name; reused Button |
| `src/components/landing/Hero.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/LandingPage.tsx` | REMADE | Removed unused contactInitialData any state and redundant try/catch history blocks |
| `src/components/landing/PatternCanvas.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/Pricing.tsx` | SCRATCH | Orphaned component (0 imports in src/) |
| `src/components/landing/Recurring.tsx` | SCRATCH | Orphaned component (0 imports in src/) |
| `src/components/landing/ShowreelModal.tsx` | SCRATCH | Removed along with showreel videos and unused LandingPage/Work/content refs |
| `src/components/landing/UspAssets/Capacity.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/UspAssets/Collaboration.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/UspAssets/Continuity.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/UspAssets/Experience.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/UspAssets/syncRunner.ts` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/landing/Usps.tsx` | REMADE | Code-only optimization: replaced CSS var as any cast with React.CSSProperties (zero design changes) |
| `src/components/landing/Work.tsx` | REWORK | Active landing module transferred as working base (ready for visual polish) |
| `src/components/LoginModal.tsx` | REMADE | Remade cleanly by Subagent 2 against PRODUCT.md & novaslate_editorial.css tokens; zero broken refs |
| `src/components/NestedLibrary.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/components/PdfReader.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/components/PeerCommunity/CommunityHub.tsx` | REMADE | Remade cleanly by Subagent 2 against remaining scope & tokens; minimal, typed |
| `src/components/PrivacyPolicy.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1; legal pages later) |
| `src/components/TermsOfService.tsx` | SCRATCH | Deleted in staged REWORK reset (Step 1; legal pages later) |
| `src/components/ThemeToggle.tsx` | REMADE | Remade cleanly by Subagent 2; minimal, typed, zero broken refs |
| `src/components/ui/button.tsx` | REMADE | Remade cleanly by Subagent 2; inlined cn helper (removed deleted @/lib/utils import) |
| `src/data/content.ts` | REMADE | Cleaned formatting/types; audit unused fields in Phase 4 landing remake |
| `src/data/curriculumCards.ts` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/flute/catalog.js` | SCRATCH | Removed Flute dev video preview tool |
| `src/flute/ProjectPreview.tsx` | SCRATCH | Removed Flute dev video preview tool |
| `src/flute/scenes/novaslate-carl.scene.json` | SCRATCH | Removed Flute scene |
| `src/flute/scenes/novaslate-carl.tsx` | SCRATCH | Removed Flute scene |
| `src/flute/scenes/novaslate-zach.scene.json` | SCRATCH | Removed Flute scene |
| `src/flute/scenes/novaslate-zach.tsx` | SCRATCH | Removed Flute scene |
| `src/index.css` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/lib/curriculumCatalog.ts` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/lib/gpuDetector.ts` | REMADE | Fresh minimal rewrite; identical exports, zero dead code, SSR-safe |
| `src/lib/performanceOptimizer.ts` | REMADE | Fresh minimal rewrite; identical exports, extracted matchMediaFlag, zero dead code |
| `src/lib/readingEngine.ts` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/lib/studyKitStore.ts` | SCRATCH | User confirmed: drop StudyOS completely |
| `src/lib/studyos.ts` | SCRATCH | User confirmed: drop StudyOS completely (compat wrapper) |
| `src/lib/studyosCatalog.ts` | SCRATCH | User confirmed: drop StudyOS completely (4,282 lines removed) |
| `src/lib/supabaseClient.ts` | REMADE | Removed globalThis as any casts; clean import.meta.env fallback |
| `src/lib/userBooks.ts` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/lib/utils.ts` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/lib/webglBudget.ts` | REMADE | Fresh minimal rewrite; removed unreachable low-tier branch, identical exports |
| `src/main.tsx` | REMADE | Switched CSS import from deleted index.css to styles/novaslate_editorial.css |
| `src/styles/buttons.css` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/styles/fonts.css` | SCRATCH | Dropped: 8-line empty comment with 0 CSS rules |
| `src/styles/modal.css` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `src/styles/novaslate_editorial.css` | REWORK | Copied as Phase 4 landing reference; trim unused selectors with landing audit |
| `src/styles/scrollbar.css` | SCRATCH | Removed: only used by orphaned CustomScrollbar.tsx |
| `src/styles/variables.css` | SCRATCH | Deleted in staged REWORK reset (Step 1) |

## 4. Tests, Docs, Assets & Other

| File | Bucket | Notes |
| :--- | :---: | :--- |
| `.agents/agents/r2-cad.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-code.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-judge.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-plan.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-web.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/check-console-log.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/desktop-notify.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/doc-file-warning.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/gateguard-fact-force.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/hook-utils.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-bash-build-complete.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-bash-pr-created.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-edit-console-warn.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-edit-format.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-edit-typecheck.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-read-cap.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-bash-commit-quality.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-bash-git-push-reminder.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-bash-tmux-reminder.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-compact.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-invocation-reanchor.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-read-guard.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/quality-gate.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/README.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/session-end.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/session-start.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/stop-verify-gate.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/suggest-compact.js` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/r2-subagents.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/graphify.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/r2-headless-critique.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/r2-skill-gate.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/r2-token-efficiency.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/workflows/graphify.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.flute/integration.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.flute/project.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.github/agents/impeccable-asset-producer.agent.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/agents/impeccable-documenter.agent.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/agents/impeccable-finish-reviewer.agent.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/agents/impeccable-manual-edit-applier.agent.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/hooks/impeccable.json` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/adapt.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/adapt.native.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/android.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/animate.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/audit.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/audit.native.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/bolder.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/clarify.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/colorize.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/component-review.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/craft.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/craft-floor.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/critique.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/asset-producer.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/documenter.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/finish-reviewer.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/manual-edit-applier.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/delight.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/distill.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/doctor.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/document.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/extract.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/generate.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/harden.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/hooks.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/init.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/ios.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/layout.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/live.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/live-setup.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/mode-operate.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/mode-persuade.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/mode-read.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/new-work.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/onboard.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/operate.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/optimize.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/overdrive.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/polish.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/quieter.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/region-map.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/routing.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/shape.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/typeset.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/visualize.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/bin/windows-x64/impeccable.exe` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/command-metadata.json` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/data/font-index.json` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/data/font-index-failures.json` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/impeccable` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/impeccable.cmd` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser.js` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser-dom.js` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser-ignores.js` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser-session.js` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/modern-screenshot.umd.js` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/VERSION` | SCRATCH | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/SKILL.md` | SCRATCH | Legacy impeccable skill bundle on main |
| `.jury/127.0.0.1-4400/audit.txt` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/scorecard.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-01-top.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-02-scrolled.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-03-focus.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-04-community.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-05-settings.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/m-01-top.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/m-02-scrolled.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/audit.txt` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-00-firstpaint.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-01-hero.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-02-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-03-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-04-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-05-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-06-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-07-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-01-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-01-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-02-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-02-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-03-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-03-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-04-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-04-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-05-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-05-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-06-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-06-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-07-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-07-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-08-hover.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-08-rest.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-01-focus.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-02-focus.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-03-focus.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-04-focus.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-01-hero.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-02-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-03-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-04-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-05-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-06-scroll.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/r-01-hero.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/r-02-mid.png` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/report.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/config.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/project-profile.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/reanchor-state.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/REVIEW.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/rules.md` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/session-reads.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/session-state.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/stop-gate.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/tests/checks.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/tests/history.json` | SCRATCH | Legacy tooling, session state, or screenshot audit artifact |
| `AGENTS.md` | SCRATCH | Removed per user decision |
| `CODE_OF_CONDUCT.md` | KEEP | Copied verbatim from main |
| `DESIGN.md` | SCRATCH | Removed per user decision |
| `docs/agents/domain.md` | SCRATCH | Removed per user decision |
| `docs/agents/issue-tracker.md` | SCRATCH | Removed per user decision |
| `docs/incredibles_raw_dump.json` | SCRATCH | External UI reference scrape dump |
| `docs/incredibles-conversation-modal.md` | SCRATCH | External UI reference scrape dump |
| `docs/PERFORMANCE_OPTIMIZATION.md` | SCRATCH | Removed per user decision |
| `docs/smodal_raw.js` | SCRATCH | External UI reference scrape dump |
| `FLUTE.md` | SCRATCH | Legacy report/plan or Flute doc from main |
| `LICENSE` | KEEP | Copied verbatim from main |
| `ncert_book_codes.json` | SCRATCH | Legacy scraper input; rebuild scraper from scratch |
| `novaslate-carl-flute.mp4` | SCRATCH | Root promo video render |
| `novaslate-carl-vert.mp4` | SCRATCH | Root promo video render |
| `novaslate-zach-flute.mp4` | SCRATCH | Root promo video render |
| `novaslate-zach-vert.mp4` | SCRATCH | Root promo video render |
| `plan.md` | SCRATCH | Legacy report/plan or Flute doc from main |
| `poster/novaslate-atlas-4panel-a4.html` | SCRATCH | Standalone print poster artifact |
| `PRODUCT.md` | KEEP | Copied verbatim from main |
| `public/bubbledrop_75s.mp3` | SCRATCH | Skipped; bubbledrop media/analysis removed |
| `public/catalog.json` | SCRATCH | Generated catalog; rebuild alongside new scraper |
| `public/esp32_device.jpeg` | KEEP | Copied verbatim from main |
| `public/favicon.svg` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/favicon/apple-touch-icon.png` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/favicon/favicon.ico` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/favicon/favicon.svg` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/favicon/favicon-96x96.png` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/fonts/frama/PPFrama-Medium-RD.woff` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/frama/PPFrama-Medium-RD.woff2` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/frama/PPFrama-Regular-RD.woff` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/frama/PPFrama-Regular-RD.woff2` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/neue-montreal/PPNeueMontreal-Book-RD.woff` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/neue-montreal/PPNeueMontreal-Book-RD.woff2` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/neue-montreal/PPNeueMontreal-Medium-RD.woff` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/neue-montreal/PPNeueMontreal-Medium-RD.woff2` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/neue-montreal/PPNeueMontreal-Regular-RD.woff` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/neue-montreal/PPNeueMontreal-Regular-RD.woff2` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/supply-mono/PPSupplyMono-Medium.woff` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/fonts/supply-mono/PPSupplyMono-Medium.woff2` | KEEP | Restored verbatim from main (referenced by @font-face in novaslate_editorial.css) |
| `public/icons.svg` | KEEP | Copied verbatim from main |
| `public/images/logos/atlas-esp32.svg` | KEEP | Copied verbatim from main |
| `public/images/logos/internet-archive-real.svg` | KEEP | Copied verbatim from main |
| `public/images/logos/ncert-real.svg` | KEEP | Copied verbatim from main |
| `public/images/logos/python-real.svg` | KEEP | Copied verbatim from main |
| `public/logo.svg` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/logo-icon.svg` | KEEP | Restored verbatim from main (referenced by index.html favicon) |
| `public/novaslate_icon.png` | KEEP | Restored verbatim from main (referenced by src/components/landing/Header.tsx) |
| `public/novaslate_logo.png` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/novaslate_logo_clean.png` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/novaslate_web_banner.svg` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `public/reference/background_audio_instrumental.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/background_audio_instrumental.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/background_sfx_and_drop_continuous.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/background_sfx_and_drop_continuous.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/carl_background_audio_no_speech.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/carl_background_audio_no_speech.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/carl_raw_audio.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/clean_drop_beat.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_background_audio.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_background_audio.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_background_music_18s_loop.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_background_music_18s_loop.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_drop_carl_6s.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_drop_carl_6s.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_drop_zach_13s.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/common_drop_zach_13s.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/HsROKWgPWs8.webm` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/line1_apple.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/line2_name.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/line3_craft.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/line4_steal.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/line5_bored.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_background_only.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_background_only.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_beat_drop_only.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_beat_drop_only.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_carl_names_removed.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_carl_names_removed.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_background_only.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_background_only.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_beat_drop_only.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_beat_drop_only.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_names_removed.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_names_removed.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_copy_final.mp4` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_final.mp4` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_parody_audio.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_remix.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_voice.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_copy_final.mp4` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_final.mp4` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_parody_audio.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_remix.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/test_carl_end.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/test_leak.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/test_sp5.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/test_whoosh2.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/test_whoosh3.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/test_whoosh4.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/XpHsEGOEdo8.webm` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_background_audio_no_speech.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_background_audio_no_speech.wav` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_line1.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_line2.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_line3.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_line4.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_line5.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/reference/zach_raw_audio.mp3` | SCRATCH | Old audio/video remix reference cuts |
| `public/videos/showreel.mp4` | SCRATCH | Removed per user decision |
| `public/videos/showreel-loop.mp4` | SCRATCH | Removed per user decision |
| `public/videos/showreel-loop-poster.webp` | SCRATCH | Removed per user decision |
| `public/web_hub_preview.jpg` | KEEP | Copied verbatim from main |
| `R2_AUDIT_REPORT.md` | SCRATCH | Legacy report/plan or Flute doc from main |
| `R2_REMEDIATION_REPORT.md` | SCRATCH | Legacy report/plan or Flute doc from main |
| `DESIGN.md` | KEEP | Added active design system specification grounded in locked landing page and sign-in modal |
| `README.md` | KEEP | Copied verbatim from main |
| `reports/migration/final-verification.md` | SCRATCH | Historical migration report |
| `reports/migration/ia-to-ncert-migration.md` | SCRATCH | Historical migration report |
| `scraper/tests/fixtures/textbook.php.html` | SCRATCH | Scraper is being rebuilt from scratch |
| `scraper/tests/test_download_books.py` | SCRATCH | Scraper is being rebuilt from scratch |
| `scraper/tests/test_downloader_correctness.py` | SCRATCH | Scraper is being rebuilt from scratch |
| `scraper/tests/test_ia_uploader.py` | SCRATCH | Scraper is being rebuilt from scratch |
| `scraper/tests/test_integration.py` | SCRATCH | Scraper is being rebuilt from scratch |
| `scraper/tests/test_ncert_scraper.py` | SCRATCH | Scraper is being rebuilt from scratch |
| `SKILLS_REPORT.md` | SCRATCH | Legacy report/plan or Flute doc from main |
| `tests/architecture_modules.test.ts` | SCRATCH | Deleted in staged REWORK reset (Step 1) |
| `tests/gpuDetector.test.ts` | SCRATCH | Removed per user request |
| `tests/performanceOptimizer.test.ts` | SCRATCH | Removed per user request |
