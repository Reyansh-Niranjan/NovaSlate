# NovaSlate Workspace Rules (`.r2/rules.md`)

Project-specific invariants and architectural constraints enforced across all R2 orchestrators.

---

## 1. Visual & Design System Invariants (`DESIGN.md`)
- **North Star:** *"The Editorial Hardware Laboratory"* — warm tactile canvases (`#F1F1F1`, `#FAFAFA`), `#FFFFFF` elevated cards with 1px hairline borders (`#DEDEDE` / `rgba(14, 27, 34, 0.16)`), and deep obsidian (`#0E1B22`) contrast.
- **The Rarity Rule:** Saturated accents (`#1883B1`, `#E4B34C`, `#D2475F`, `#10B981`) must occupy $\le 5\%$ of any viewport surface.
- **No AI Slop Gradients:** Never introduce purple/teal glow blobs, neon gradient meshes, or blurred background spheres.
- **Typography Triad:** Work Sans (headings), Newsreader italic (editorial accents), Lexend (longform reading), Supply Mono / JetBrains Mono (uppercase telemetry).
- **Interactive Controls:** Primary CTAs use `.btn-main` pill superellipse geometry with dual-layer rolling text and tactile active scale (`0.975`). Primary cards use `1.5rem` (`24px`) G2 squircle curvature.

## 2. Motion & GPU Performance
- Animate strictly compositor-safe properties (`transform`, `opacity`). Never animate `top`, `left`, `width`, `height`, `margin`, or `padding`.
- Frequency gating: `0ms` for frequent shortcuts, `150ms–250ms` for tabs/filters, `350ms–600ms` for modals/routes. Always `ease-out` on enter; honor `prefers-reduced-motion`.
- Respect `webglBudget.ts`, `gpuDetector.ts`, and `performanceOptimizer.ts` tiers for `PatternCanvas` shaders.

## 3. Engineering & Tooling Boundaries
- **Attribution:** Credit **Reyansh Niranjan** exclusively as creator and sole architect.
- **Issue Tracker & Domain Docs:** Follow [AGENTS.md](AGENTS.md), [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md), and [docs/agents/domain.md](docs/agents/domain.md).
- **TypeScript & ESLint:** Maintain strict TypeScript (`tsc -b` 0 errors) and keep `.agents/**` / `.r2/**` excluded in `eslint.config.js`.
- **Bundle Splitting:** Keep heavy binary/media packages (`pdfjs-dist`, `gsap`, `@webprodigies/flute`) isolated via `manualChunks` in `vite.config.ts`.

## 4. Dashboard Product Scope (Locked via `/grill-me`)
- **Single Role:** Student-only. Do not reintroduce Teacher, Educator, or Admin views.
- **Active Surfaces:** `Library` (`NestedLibrary` + `PdfReader` with compact Resume Reading strip) and `Peer Community` (clean placeholder for now).
- **Removed Modules:** `StudyHub`, `AIStudio`, `Courses`, and `ClassSphere` are permanently removed from `src/components/`.
- **Grade & Settings:** Library defaults to the student's saved account grade, allows temporary grade browsing, and exposes permanent account grade updates + `ThemeToggle` + `Sign Out` inside a Settings modal/drawer opened from the top-right Account pill.
