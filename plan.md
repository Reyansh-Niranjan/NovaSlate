# NovaSlate REWORK Plan

Goal: transfer NovaSlate from `D:\NovaSlate` (`main`) into a clean `REWORK` branch in `D:\NovaSlate-REWORK` with explicit `KEEP` / `REWORK` / `SCRATCH` triage for every tracked file.

## Summary

| Metric | Count |
| :--- | ---: |
| Total tracked files on main | 394 |
| Already decided by user | 46 |
| Proposed in this plan (awaiting approval) | 348 |
| Final KEEP (copy verbatim, no changes needed) | 50 |
| Final REWORK (copy verbatim, rework later) | 68 |
| Final SCRATCH (skip / rebuild from scratch) | 276 |

## Key Architectural Decisions

1. **REWORK = REMAKE Fresh (not copy-and-patch):** Treat every `REWORK` file on `main` (`D:\NovaSlate`) as a read-only behavior reference and remake it fresh in `D:\NovaSlate-REWORK` with the same core logic and UX — dropping dead state, unused props/exports/imports, unreachable branches, duplicate styles, and obsolete workarounds.
2. **KEEP = Copy Verbatim:** `src/components/ErrorBoundary.tsx`, `src/lib/gpuDetector.ts`, `src/lib/performanceOptimizer.ts`, `src/lib/utils.ts`, `src/lib/webglBudget.ts` (copied verbatim) plus approved config/test/asset `KEEP` files.
3. **SCRATCH = Skip & Remove References:** `src/assets/{hero.png,react.svg,vite.svg}`, `src/flute/*`, `scraper/*`, `scraper/tests/*`, `ncert_book_codes.json`, generated `catalog.json`, bubbledrop, `public/reference/*` (58), `.github/skills/*` + agents/hooks (63), `.jury/*` (47), `.agents/*` on `main` (34), `.r2/*` (10), root promo `.mp4`s (4), and legacy reports/dumps. Remove all references (including `FluteProjectPreview` in `src/main.tsx`).
4. **StudyOS Decision (CONFIRMED):** Dropped completely (`studyKitStore.ts`, `studyos.ts`, `studyosCatalog.ts` -> `SCRATCH`). Remove StudyOS/PYQ/chapter features from `PdfReader.tsx` and `curriculumCatalog.ts`.
5. **Scraper & Supabase:** Scraper rebuilt from scratch. Supabase re-initialized from scratch (`supabase/migrations/20261001101049_schema.sql` kept as read-only blueprint).
6. **Manifest Tracking Rule:** After remaking each group/file, update `REWORK_MANIFEST.md` with Status `REMADE` and a brief list of dead code / unused deps / obsolete hooks eliminated compared to `main`.
7. **Feature Preservation Rule:** Pause and ask before skipping any real user-facing feature; drop clearly dead code directly.
8. **Temporary pstack install untouched:** `D:\NovaSlate-REWORK\.agents` is left alone and excluded from the `main` file inventory.

## Remake Execution Order

1. **Foundation:** `src/index.css`, `src/styles/*` (consolidate duplicate tokens into clean minimal CSS), `src/lib/*` (non-StudyOS first; gate StudyOS on confirmation), `src/data/*`
2. **Shell:** `src/main.tsx` (remove `FluteProjectPreview`), `src/App.tsx`
3. **Core components:** `Header`, `Footer`, `Dashboard`, `LoginModal`, `NestedLibrary`, `PdfReader`, `PeerCommunity/CommunityHub`, `PrivacyPolicy`, `TermsOfService`, `ThemeToggle`, `ui/button`
4. **Landing page:** `src/components/landing/*` (audit against `src/data/content.ts` so unused fields and components are dropped)

1. **Scraper rebuilt from scratch:** All `scraper/*`, `scraper/tests/*`, `ncert_book_codes.json`, and generated `catalog.json` files are `SCRATCH`.
2. **Supabase re-initialized from scratch:** `supabase/.gitignore` and `scripts/catalog_schema.sql` are `SCRATCH`; `supabase/migrations/20261001101049_schema.sql` is copied as `REWORK` reference only.
3. **Remove dead weight & tooling noise:** All `public/reference/*` (58), `.github/skills/*` + agents/hooks (63), `.jury/*` (47), `.agents/*` (34 on `main`), `.r2/*` (10), Flute (9), bubbledrop (2), unused `src/assets/*` (3), and root promo videos (4) are `SCRATCH`.
4. **Temporary pstack install untouched:** `D:\NovaSlate-REWORK\.agents` is left alone and excluded from the `main` file inventory.
5. **Next step after approval:** Apply the approved buckets to `REWORK_MANIFEST.md`, copy all remaining `KEEP` and `REWORK` files verbatim from `D:\NovaSlate` into `D:\NovaSlate-REWORK`, then start rework phase (Supabase init, Tailwind/UI rebuild, `main.tsx` Flute removal, dependency trim).

## 1. Foundation & Config

| File | Status | Bucket | Notes / Rationale |
| :--- | :---: | :---: | :--- |
| `package.json` | DECIDED | **REWORK** | Already decided: Copied verbatim; review/trim unused deps later |
| `package-lock.json` | DECIDED | **REWORK** | Already decided: Copied verbatim; regenerate after package.json deps are finalized |
| `tsconfig.json` | DECIDED | **REWORK** | Already decided: Copied verbatim; revisit paths/refs if needed |
| `tsconfig.app.json` | DECIDED | **KEEP** | Already decided: Copied verbatim; required by tsconfig.json references |
| `tsconfig.node.json` | DECIDED | **KEEP** | Already decided: Copied verbatim; required by tsconfig.json references |
| `vite.config.ts` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `tailwind.config.js` | DECIDED | **SCRATCH** | Already decided: Skipped; rebuild Tailwind config from scratch later |
| `postcss.config.cjs` | DECIDED | **REWORK** | Already decided: Copied verbatim; revisit when Tailwind config is rebuilt |
| `eslint.config.js` | DECIDED | **REWORK** | Already decided: Copied verbatim; tighten softened warnings later |
| `oxlint.config.ts` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `components.json` | DECIDED | **SCRATCH** | Already decided: Skipped; regenerate with shadcn after Tailwind rebuild |
| `index.html` | DECIDED | **REWORK** | Already decided: Copied verbatim; revisit fonts, metadata, and impeccable attrs later |
| `.gitignore` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `.gitattributes` | DECIDED | **SCRATCH** | Already decided: Skipped; only configured graphify merge driver |
| `.vercelignore` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `.env.example` | DECIDED | **SCRATCH** | Already decided: Skipped; write fresh env template later |
| `.env.local` | DECIDED | **KEEP** | Already decided: Copied verbatim for local dev (ignored by .gitignore; do not commit) |
| `vercel.json` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `netlify.toml` | DECIDED | **SCRATCH** | Already decided: Skipped; redundant with vercel.json and unauthenticated StudyOS proxy |
| `supabase/config.toml` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `supabase/.gitignore` | DECIDED | **SCRATCH** | Already decided: Skipped; re-init Supabase from scratch after triage |
| `.github/workflows/dependabot-automerge.yml` | DECIDED | **KEEP** | Already decided: Copied verbatim |
| `.github/workflows/scrape_and_replenish.yml` | DECIDED | **SCRATCH** | Already decided: Skipped; rebuild workflow later after scraper rework |
| `skills-lock.json` | DECIDED | **SCRATCH** | Already decided: Skipped; agent-skills lockfile, not part of app |

## 2. Backend, Scrapers & Scripts

| File | Status | Bucket | Notes / Rationale |
| :--- | :---: | :---: | :--- |
| `api/studyos/[...path].ts` | DECIDED | **SCRATCH** | Already decided: Skipped; rebuild proxy/auth later if keeping StudyOS |
| `scraper/catalog.json` | DECIDED | **SCRATCH** | Already decided: Skipped; regenerate catalog later |
| `scraper/catalog.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/checkpoint.json` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/download_books.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/downloader.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/failed_combinations.json` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/ia_uploader.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/main.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/ncert_book_codes.json` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/ncert_scraper.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/optimizer.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/README.md` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/requirements.txt` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scraper/scraper.py` | DECIDED | **SCRATCH** | Already decided: Skipped; scraper will be built from scratch |
| `scripts/analyze_bubbledrop.py` | DECIDED | **SCRATCH** | Already decided: Skipped; one-off audio beat analysis script |
| `scripts/bubbledrop_analysis.json` | DECIDED | **SCRATCH** | Already decided: Skipped; bubbledrop media/analysis removed |
| `scripts/catalog_schema.sql` | DECIDED | **SCRATCH** | Already decided: Skipped; re-init Supabase schema from scratch |
| `scripts/check-supabase.js` | DECIDED | **SCRATCH** | Already decided: Skipped; tied to old Supabase schema and IA setup |
| `scripts/fetch-pyq.js` | DECIDED | **SCRATCH** | Already decided: Skipped; one-off StudyOS API probe |
| `supabase/migrations/20261001101049_schema.sql` | DECIDED | **REWORK** | Already decided: Copied verbatim as schema blueprint; re-init Supabase from scratch later |

## 3. Frontend (`src/`)

| File | Status | Bucket | Notes / Rationale |
| :--- | :---: | :---: | :--- |
| `src/App.tsx` | PROPOSED | **REWORK** | Core app shell; simplify routing/state during rework |
| `src/assets/hero.png` | PROPOSED | **SCRATCH** | Unused Vite starter asset (0 imports in src/) |
| `src/assets/react.svg` | PROPOSED | **SCRATCH** | Unused Vite starter asset (0 imports in src/) |
| `src/assets/vite.svg` | PROPOSED | **SCRATCH** | Unused Vite starter asset (0 imports in src/) |
| `src/components/Dashboard.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/ErrorBoundary.tsx` | PROPOSED | **KEEP** | Clean standalone React error boundary |
| `src/components/Footer.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/Header.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/landing/Calculator.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Catchphrase.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/ContactModal.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/CustomScrollbar.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/ExecutionCanvas.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Faq.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/FinalCta.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Footer.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Header.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Hero.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/LandingPage.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/PatternCanvas.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Pricing.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Recurring.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/ShowreelModal.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/UspAssets/Capacity.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/UspAssets/Collaboration.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/UspAssets/Continuity.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/UspAssets/Experience.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/UspAssets/syncRunner.ts` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Usps.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/landing/Work.tsx` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); base; trim/redesign after UI & dep cleanup |
| `src/components/LoginModal.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/NestedLibrary.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/PdfReader.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/PeerCommunity/CommunityHub.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/PrivacyPolicy.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/TermsOfService.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/ThemeToggle.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/components/ui/button.tsx` | PROPOSED | **REWORK** | Core UI component; align with new Tailwind/Supabase/catalog |
| `src/data/content.ts` | PROPOSED | **REWORK** | Used by 21 files; review copy/links during landing rework |
| `src/data/curriculumCards.ts` | PROPOSED | **REWORK** | Align card metadata with new catalog/scraper schema |
| `src/flute/catalog.js` | PROPOSED | **SCRATCH** | Dev-only Flute video scene tool; remove wrapper from main.tsx |
| `src/flute/ProjectPreview.tsx` | PROPOSED | **SCRATCH** | Dev-only Flute video scene tool; remove wrapper from main.tsx |
| `src/flute/scenes/novaslate-carl.scene.json` | PROPOSED | **SCRATCH** | Dev-only Flute video scene tool; remove wrapper from main.tsx |
| `src/flute/scenes/novaslate-carl.tsx` | PROPOSED | **SCRATCH** | Dev-only Flute video scene tool; remove wrapper from main.tsx |
| `src/flute/scenes/novaslate-zach.scene.json` | PROPOSED | **SCRATCH** | Dev-only Flute video scene tool; remove wrapper from main.tsx |
| `src/flute/scenes/novaslate-zach.tsx` | PROPOSED | **SCRATCH** | Dev-only Flute video scene tool; remove wrapper from main.tsx |
| `src/index.css` | PROPOSED | **REWORK** | Rebuild with new Tailwind config (tailwind.config.js is SCRATCH) |
| `src/lib/curriculumCatalog.ts` | PROPOSED | **REWORK** | Core app logic; align with new Supabase/catalog schema |
| `src/lib/gpuDetector.ts` | PROPOSED | **KEEP** | Self-contained GPU tier detector with unit test |
| `src/lib/performanceOptimizer.ts` | PROPOSED | **KEEP** | Self-contained perf helper with unit test |
| `src/lib/readingEngine.ts` | PROPOSED | **REWORK** | Core app logic; align with new Supabase/catalog schema |
| `src/lib/studyKitStore.ts` | PROPOSED | **REWORK** | Depends on /api/studyos (SCRATCH); confirm StudyOS integration |
| `src/lib/studyos.ts` | PROPOSED | **REWORK** | Depends on /api/studyos (SCRATCH); confirm StudyOS integration |
| `src/lib/studyosCatalog.ts` | PROPOSED | **REWORK** | Depends on /api/studyos (SCRATCH); confirm StudyOS integration |
| `src/lib/supabaseClient.ts` | PROPOSED | **REWORK** | Update after re-initializing Supabase from scratch |
| `src/lib/userBooks.ts` | PROPOSED | **REWORK** | Core app logic; align with new Supabase/catalog schema |
| `src/lib/utils.ts` | PROPOSED | **KEEP** | Standard cn() Tailwind class helper |
| `src/lib/webglBudget.ts` | PROPOSED | **KEEP** | Self-contained WebGL budget helper |
| `src/main.tsx` | PROPOSED | **REWORK** | App entry; remove FluteProjectPreview wrapper and verify CSS imports |
| `src/styles/buttons.css` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); style reference; consolidate with new CSS tokens |
| `src/styles/fonts.css` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); style reference; consolidate with new CSS tokens |
| `src/styles/modal.css` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); style reference; consolidate with new CSS tokens |
| `src/styles/novaslate_editorial.css` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); style reference; consolidate with new CSS tokens |
| `src/styles/scrollbar.css` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); style reference; consolidate with new CSS tokens |
| `src/styles/variables.css` | PROPOSED | **REWORK** | REMAKE fresh (read-only ref from main); style reference; consolidate with new CSS tokens |

## 4. Tests, Docs, Assets & Other

| File | Status | Bucket | Notes / Rationale |
| :--- | :---: | :---: | :--- |
| `.agents/agents/r2-cad.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-code.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-judge.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-plan.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/agents/r2-web.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/check-console-log.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/desktop-notify.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/doc-file-warning.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/gateguard-fact-force.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/hook-utils.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-bash-build-complete.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-bash-pr-created.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-edit-console-warn.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-edit-format.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-edit-typecheck.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/post-read-cap.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-bash-commit-quality.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-bash-git-push-reminder.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-bash-tmux-reminder.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-compact.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-invocation-reanchor.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/pre-read-guard.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/quality-gate.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/README.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/session-end.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/session-start.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/stop-verify-gate.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/hooks/suggest-compact.js` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/r2-subagents.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/graphify.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/r2-headless-critique.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/r2-skill-gate.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/rules/r2-token-efficiency.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.agents/workflows/graphify.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.flute/integration.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.flute/project.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.github/agents/impeccable-asset-producer.agent.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/agents/impeccable-documenter.agent.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/agents/impeccable-finish-reviewer.agent.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/agents/impeccable-manual-edit-applier.agent.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/hooks/impeccable.json` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/adapt.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/adapt.native.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/android.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/animate.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/audit.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/audit.native.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/bolder.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/clarify.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/colorize.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/component-review.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/craft.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/craft-floor.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/critique.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/asset-producer.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/documenter.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/finish-reviewer.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/degraded/manual-edit-applier.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/delight.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/distill.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/doctor.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/document.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/extract.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/generate.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/harden.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/hooks.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/init.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/ios.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/layout.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/live.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/live-setup.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/mode-operate.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/mode-persuade.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/mode-read.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/new-work.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/onboard.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/operate.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/optimize.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/overdrive.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/polish.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/quieter.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/region-map.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/routing.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/shape.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/typeset.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/reference/visualize.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/bin/windows-x64/impeccable.exe` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/command-metadata.json` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/data/font-index.json` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/data/font-index-failures.json` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/impeccable` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/impeccable.cmd` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser.js` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser-dom.js` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser-ignores.js` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/live-browser-session.js` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/modern-screenshot.umd.js` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/scripts/VERSION` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.github/skills/impeccable/SKILL.md` | PROPOSED | **SCRATCH** | Legacy impeccable skill bundle on main |
| `.jury/127.0.0.1-4400/audit.txt` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/scorecard.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-01-top.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-02-scrolled.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-03-focus.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-04-community.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/d-05-settings.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/m-01-top.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/127.0.0.1-4400/shots/m-02-scrolled.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/audit.txt` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-00-firstpaint.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-01-hero.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-02-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-03-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-04-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-05-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-06-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/d-07-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-01-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-01-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-02-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-02-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-03-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-03-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-04-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-04-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-05-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-05-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-06-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-06-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-07-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-07-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-08-hover.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/h-08-rest.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-01-focus.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-02-focus.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-03-focus.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/k-04-focus.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-01-hero.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-02-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-03-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-04-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-05-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/m-06-scroll.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/r-01-hero.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/r-02-mid.png` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.jury/dashboard/shots/report.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/config.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/project-profile.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/reanchor-state.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/REVIEW.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/rules.md` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/session-reads.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/session-state.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/stop-gate.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/tests/checks.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `.r2/tests/history.json` | PROPOSED | **SCRATCH** | Legacy tooling, session state, or screenshot audit artifact |
| `AGENTS.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `CODE_OF_CONDUCT.md` | PROPOSED | **KEEP** | Standard repo legal/community file |
| `DESIGN.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `docs/agents/domain.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `docs/agents/issue-tracker.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `docs/incredibles_raw_dump.json` | PROPOSED | **SCRATCH** | External UI reference scrape dump |
| `docs/incredibles-conversation-modal.md` | PROPOSED | **SCRATCH** | External UI reference scrape dump |
| `docs/PERFORMANCE_OPTIMIZATION.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `docs/smodal_raw.js` | PROPOSED | **SCRATCH** | External UI reference scrape dump |
| `FLUTE.md` | PROPOSED | **SCRATCH** | Legacy report/plan or Flute doc from main |
| `LICENSE` | PROPOSED | **KEEP** | Standard repo legal/community file |
| `ncert_book_codes.json` | PROPOSED | **SCRATCH** | Legacy scraper input; rebuild scraper from scratch |
| `novaslate-carl-flute.mp4` | PROPOSED | **SCRATCH** | Root promo video render |
| `novaslate-carl-vert.mp4` | PROPOSED | **SCRATCH** | Root promo video render |
| `novaslate-zach-flute.mp4` | PROPOSED | **SCRATCH** | Root promo video render |
| `novaslate-zach-vert.mp4` | PROPOSED | **SCRATCH** | Root promo video render |
| `plan.md` | PROPOSED | **SCRATCH** | Legacy report/plan or Flute doc from main |
| `poster/novaslate-atlas-4panel-a4.html` | PROPOSED | **SCRATCH** | Standalone print poster artifact |
| `PRODUCT.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `public/bubbledrop_75s.mp3` | DECIDED | **SCRATCH** | Already decided: Skipped; bubbledrop media/analysis removed |
| `public/catalog.json` | PROPOSED | **SCRATCH** | Generated catalog; rebuild alongside new scraper |
| `public/esp32_device.jpeg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/favicon.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/favicon/apple-touch-icon.png` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/favicon/favicon.ico` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/favicon/favicon.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/favicon/favicon-96x96.png` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/fonts/frama/PPFrama-Medium-RD.woff` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/frama/PPFrama-Medium-RD.woff2` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/frama/PPFrama-Regular-RD.woff` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/frama/PPFrama-Regular-RD.woff2` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/neue-montreal/PPNeueMontreal-Book-RD.woff` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/neue-montreal/PPNeueMontreal-Book-RD.woff2` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/neue-montreal/PPNeueMontreal-Medium-RD.woff` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/neue-montreal/PPNeueMontreal-Medium-RD.woff2` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/neue-montreal/PPNeueMontreal-Regular-RD.woff` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/neue-montreal/PPNeueMontreal-Regular-RD.woff2` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/supply-mono/PPSupplyMono-Medium.woff` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/fonts/supply-mono/PPSupplyMono-Medium.woff2` | PROPOSED | **KEEP** | Self-hosted webfont asset |
| `public/icons.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/images/logos/atlas-esp32.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/images/logos/internet-archive-real.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/images/logos/ncert-real.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/images/logos/python-real.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/logo.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/logo-icon.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/novaslate_icon.png` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/novaslate_logo.png` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/novaslate_logo_clean.png` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/novaslate_web_banner.svg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `public/reference/background_audio_instrumental.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/background_audio_instrumental.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/background_sfx_and_drop_continuous.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/background_sfx_and_drop_continuous.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/carl_background_audio_no_speech.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/carl_background_audio_no_speech.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/carl_raw_audio.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/clean_drop_beat.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_background_audio.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_background_audio.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_background_music_18s_loop.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_background_music_18s_loop.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_drop_carl_6s.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_drop_carl_6s.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_drop_zach_13s.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/common_drop_zach_13s.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/HsROKWgPWs8.webm` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/line1_apple.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/line2_name.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/line3_craft.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/line4_steal.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/line5_bored.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_background_only.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_background_only.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_beat_drop_only.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_beat_drop_only.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_carl_names_removed.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_carl_names_removed.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_background_only.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_background_only.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_beat_drop_only.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_beat_drop_only.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_names_removed.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/manual_cut_zach_names_removed.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_copy_final.mp4` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_final.mp4` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_parody_audio.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_remix.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_carl_voice.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_copy_final.mp4` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_final.mp4` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_parody_audio.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/novaslate_zach_remix.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/test_carl_end.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/test_leak.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/test_sp5.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/test_whoosh2.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/test_whoosh3.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/test_whoosh4.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/XpHsEGOEdo8.webm` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_background_audio_no_speech.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_background_audio_no_speech.wav` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_line1.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_line2.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_line3.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_line4.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_line5.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/reference/zach_raw_audio.mp3` | PROPOSED | **SCRATCH** | Old audio/video remix reference cuts |
| `public/videos/showreel.mp4` | PROPOSED | **REWORK** | Showreel media; keep only if ShowreelModal stays |
| `public/videos/showreel-loop.mp4` | PROPOSED | **REWORK** | Showreel media; keep only if ShowreelModal stays |
| `public/videos/showreel-loop-poster.webp` | PROPOSED | **REWORK** | Showreel media; keep only if ShowreelModal stays |
| `public/web_hub_preview.jpg` | PROPOSED | **KEEP** | Brand logo, favicon, or image asset |
| `R2_AUDIT_REPORT.md` | PROPOSED | **SCRATCH** | Legacy report/plan or Flute doc from main |
| `R2_REMEDIATION_REPORT.md` | PROPOSED | **SCRATCH** | Legacy report/plan or Flute doc from main |
| `README.md` | PROPOSED | **REWORK** | Useful project doc; update to reflect REWORK architecture |
| `reports/migration/final-verification.md` | PROPOSED | **SCRATCH** | Historical migration report |
| `reports/migration/ia-to-ncert-migration.md` | PROPOSED | **SCRATCH** | Historical migration report |
| `scraper/tests/fixtures/textbook.php.html` | PROPOSED | **SCRATCH** | Scraper is being rebuilt from scratch |
| `scraper/tests/test_download_books.py` | PROPOSED | **SCRATCH** | Scraper is being rebuilt from scratch |
| `scraper/tests/test_downloader_correctness.py` | PROPOSED | **SCRATCH** | Scraper is being rebuilt from scratch |
| `scraper/tests/test_ia_uploader.py` | PROPOSED | **SCRATCH** | Scraper is being rebuilt from scratch |
| `scraper/tests/test_integration.py` | PROPOSED | **SCRATCH** | Scraper is being rebuilt from scratch |
| `scraper/tests/test_ncert_scraper.py` | PROPOSED | **SCRATCH** | Scraper is being rebuilt from scratch |
| `SKILLS_REPORT.md` | PROPOSED | **SCRATCH** | Legacy report/plan or Flute doc from main |
| `tests/architecture_modules.test.ts` | PROPOSED | **KEEP** | Existing unit test suite |
| `tests/gpuDetector.test.ts` | PROPOSED | **KEEP** | Existing unit test suite |
| `tests/performanceOptimizer.test.ts` | PROPOSED | **KEEP** | Existing unit test suite |

