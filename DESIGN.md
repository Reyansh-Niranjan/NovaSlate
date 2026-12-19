# NovaSlate Design System (`DESIGN.md`)

> **North Star:** *The Editorial Hardware Laboratory* — tactile light canvases, crisp 1px hairline borders, obsidian ink typography, and restrained cerulean/amber/crimson telemetry.
> **Source of Truth:** Extracted directly from the live **Landing Page** (`src/components/landing/*`) and **Sign In / Create Account Modal** (`src/components/LoginModal.tsx`, `src/styles/*`, `src/index.css`).

---

## 1. Visual Philosophy & Non-Negotiable Rules

1. **Utilitarian Minimalist Editorial:** Content and textbooks come first. Surfaces look like calibrated paper, anodized aluminum, and precision laboratory instruments — never generic SaaS templates.
2. **The Rarity Rule (<= 5% Saturation):** Saturated accents (`#1883B1`, `#E4B34C`, `#D2475F`, `#10B981`) must occupy $\le 5\%$ of any viewport surface. Neutrals carry 95%+ of the visual weight.
3. **Zero AI-Slop Gradients:** Strictly prohibit neon purple/teal glow blobs, blurred mesh spheres, glassmorphic rainbow borders, or multi-stop decorative gradients.
4. **Dithered Procedural Texture (`PatternCanvas`):** Atmospheric depth is achieved solely via the WebGPU/WebGL/Canvas2D 4×4 Bayer dithered flow field (`PatternCanvas`), never static stock blobs.
5. **Surface Hierarchy via Contrast & 1px Hairlines:** Elevation uses subtle background stepping (`#EBF1F3` -> `#F5F8F9` -> `#FFFFFF`) and 1px hairline borders (`#DEE4E6` / `rgba(14, 27, 34, 0.16)`) rather than heavy drop shadows.

---

## 2. Color Palette & Semantic Tokens

### Light Mode (Landing Page, Auth Modal, & Default Workspace)

| Role | Token | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| **Canvas Base** | `--color-white-darker` / `--background` | `#EBF1F3` | Page canvas, hero shell, recessed input fills |
| **Canvas Elevated** | `--color-white-dark` / `--secondary` | `#F5F8F9` | USP cards, delivery container, secondary surfaces |
| **Card Surface** | `--color-white` / `--card` | `#FFFFFF` | Elevated bento cards, auth form surface, active tab pill |
| **Border Hairline** | `--color-white-darkest` / `--border` | `#DEE4E6` | 1px card borders, dividers, input outlines |
| **Border Subtle** | `--color-gray-light` | `#C4D2D7` | Secondary dividers, hover borders |
| **Obsidian Ink** | `--color-black` / `--foreground` | `#0E1B22` | Primary headings, primary `.btn-main--black` CTA, high-contrast quotes |
| **Body Ink** | `--color-text` | `#1B313C` | Longform reading copy, descriptions |
| **Muted Ink** | `--color-gray-dark` / `--muted-foreground` | `#55717D` | Labels, helper copy, footer links, placeholders |
| **Slate Glaze** | `--color-gray` / `--color-secondary` | `#88A9B6` | Subtle icons, inactive glyphs, secondary accents |
| **Primary Cerulean** | `--color-primary` / `--ring` | `#1883B1` (hover `#146D93`, accessible link `#0F6B91`) | Brand accent, active focus rings, editorial highlights |
| **Warm Amber** | `--color-accent-gold` | `#E4B34C` (pastel `#FCF6E9` / `#85580A`) | Highlights, warm telemetry badges |
| **Impact Crimson** | `--color-accent-ruby` / `--destructive` | `#D2475F` (pastel `#FCEEF1` / `#B82844`) | Error alerts, destructive actions |
| **Live Emerald** | `--pastel-green-bg` / `--pastel-green-text` | `#10B981` (pastel `#E8F6EE` / `#1A693B`) | Security verification (`ShieldCheck`), live sync status |

### Dark Mode (Workspace / Dashboard Toggle)
- Driven by `[data-theme="dark"]` and `.dark` on `<html>` (Landing page forces `light` editorial mode; Dashboard honors `localStorage.getItem("theme")`).
- Maintains the same obsidian/cerulean/slate contrast ratios with accessible `#47A2C6` cerulean links on dark surfaces.

---

## 3. Typography Triad

Loaded via `src/index.css` & `src/styles/fonts.css`:

1. **Display & Headings — `Work Sans`** (`--font-family-heading`)
   - Tight tracking: `-0.025em` (display) to `-0.02em` (section headings).
   - Tight leading: `0.86` for hero/display (`t-h-3xl` at `8.5rem` down to `t-h-lg` at `2.5rem`), `1.0`–`1.06` for modal/card titles (`t-h-xl`, `t-h-md`).
2. **Literary & Editorial Accents — `Newsreader` (Italic)** (`--font-family-serif`)
   - Used sparingly for emphasis phrases (e.g., *"personal shelf."* in `LoginModal.tsx`) to reinforce the editorial textbook feel.
3. **Reading & UI Body — `Lexend`** (`--font-family-sans` / `--font-family-text`)
   - Designed for sustained K–12 reading legibility (`16px` base, `1.5`–`1.55` line-height, weight `300`–`400`).
4. **Telemetry, Labels & Controls — `JetBrains Mono` / `Supply Mono`** (`--font-family-mono`)
   - Uppercase micro-labels (`10px`–`12px`), `tracking-wider` / `tracking-widest`, mode switcher tabs, security footers, and technical pills.

---

## 4. Layout, Grid & Curvature

- **12-Column Responsive Grid (`variables.css`):**
  - Max container width: `1920px` (`120rem`)
  - Outer gutter (`--grid-offset`): `48px` desktop → `32px` tablet (`<=767px`) → `24px` mobile (`<=576px`)
  - Section vertical rhythm (`--section-spacing`): `4.6875rem` desktop → `3rem` (`<=1080px`)
- **G2 Squircle & Pill Curvature:**
  - Primary containers (`s-hero`, `b-execution`, `b-quote`, `b-delivery`, `s-modal .s__inner`, `.u-white-box`): `1.5rem` (`24px`) desktop, `1rem` (`16px`) mobile/compact.
  - Nested cards & inputs (`sb-project`, form `<input>` / `<select>`, alert banners): `0.75rem`–`1rem` (`12px`–`16px`).
  - Interactive pills, tabs, and `.btn-main` CTAs: `9999px` full pill.

---

## 5. Core Component Patterns (From Landing & Auth)

### A. `.btn-main` Kinetic Pill Button (`src/styles/buttons.css`)
- **Structure:** `.btn-main` > `.btn-main__outer` > `.btn-main__inner` + `.btn-main__hover[aria-hidden="true"]` with `data-text` dual-layer rolling text.
- **Variants:** `.btn-main--primary.btn-main--black` (Obsidian `#0E1B22` → Light `#F5F8F9`), `.btn-main--primary.btn-main--white`, `.btn-main--secondary`.
- **Sizes:** `--lg` (`0.9375rem`), `--md` (standard CTA), `--sm` (icon/close buttons), `--xs`.
- **Tactile Feedback:** `active: scale(0.975)` in `80ms`; elliptical `clip-path` lens bloom on pointer hover; degrades cleanly to `opacity` fade under `prefers-reduced-motion: reduce`.

### B. `LoginModal` Split-Pane Auth & Slit Unmask (`src/components/LoginModal.tsx`)
- **Layout:** Two-column `.b-form__core` (`.js-form-left` editorial welcome + trust note; `.js-form-right` interactive auth card).
- **Mode Switcher:** Pill `tablist` (`Sign In` / `Create Account`) with sliding `translateX(100%)` active pill (`300ms cubic-bezier(0.16, 1, 0.3, 1)`).
- **Progressive Disclosure:** `grid-rows-[0fr]` → `grid-rows-[1fr]` CSS grid transition reveals `Full Name`, `Grade Level / Role`, and `Confirm Password` without layout thrash.
- **Submit Morph:** Dual-line vertical text roll (`Enter Workspace` ↔ `Create Workspace`).

### C. Editorial Header & Footer (`src/components/landing/Header.tsx`, `Footer.tsx`)
- **Header:** Fixed floating brand mark (`/novaslate_icon.png` + `NovaSlate` wordmark) on the left; single primary `.btn-main` CTA (`Get Started` / `Dashboard`) on the right.
- **Footer:** 3-column grid (`s__nav` links, `s__contact` attribution to **Reyansh Niranjan**, `s__socials` copyright).

---

## 6. Motion & GPU Performance Contract

- **Compositor-Only Properties:** Animate strictly `transform`, `opacity`, and GPU-composited `clip-path`. Never animate `top`, `left`, `width`, `height`, `margin`, or `padding`.
- **Timing & Easing:**
  - Instant feedback / shortcuts: `0ms`
  - Tab switches, toggles, form disclosures: `150ms–300ms` (`cubic-bezier(0.16, 1, 0.3, 1)`)
  - Modals & slit reveals: `350ms–600ms` (or GSAP `expo.inOut` / `expo.out` for hero/modal choreography)
- **Smooth Scroll & Reduced Motion:** Lenis smooth scroll synced to `gsap.ticker` on landing; `data-lenis-prevent` on scrollable modals; full `prefers-reduced-motion: reduce` fallback across all CSS & GSAP timelines.
- **WebGL/WebGPU Budget:** `PatternCanvas` respects `gpuDetector.ts`, `webglBudget.ts`, and `performanceOptimizer.ts` tiering.

---

## 7. Accessibility & Mobile-Native Standards

- **Focus & Semantics:** Visible `2px solid var(--color-accent)` focus ring (`outline-offset: 2px`), `.skip-link` to `#main-content`, `role="dialog"` + `aria-modal="true"`, `role="tablist"` / `role="tab"` with `aria-selected`.
- **Touch & Viewport:** `min-h-[100dvh]` / `100lvh` viewport units (no `100vh` mobile jump), `touch-manipulation`, `-webkit-tap-highlight-color: transparent`, and `h-11` (`44px`) minimum touch targets on all inputs and buttons.
