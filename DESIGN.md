---
name: NovaSlate
description: "Utilitarian Minimalist Editorial Platform with High-Craft Tactile Physics"
colors:
  primary: "#1883B1"
  secondary: "#88A9B6"
  surface: "#DEE4E6"
  canvasLight: "#F5F8F9"
  canvasWarm: "#F1F1F1"
  canvasMist: "#FAFAFA"
  canvasDark: "#0E1B22"
  obsidian: "#0B1120"
  white: "#FFFFFF"
  black: "#2B2B2B"
  charcoal: "#0E1B22"
  slateDark: "#55717D"
  slateLight: "#C4D2D7"
  gold: "#E4B34C"
  crimson: "#D2475F"
  emerald: "#10B981"
  borderSubtle: "#DEDEDE"
  borderHairline: "rgba(14, 27, 34, 0.16)"
  borderDark: "rgba(255, 255, 255, 0.12)"
  amberBg: "#FCF6E9"
  amberText: "#99680F"
  overlayDark: "rgba(20, 20, 20, 0.45)"
typography:
  display:
    fontFamily: "Work Sans"
    fontSize: "clamp(2.5rem, 5vw, 4rem)"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.035em"
  displaySerif:
    fontFamily: "Newsreader"
    fontSize: "clamp(2.25rem, 4.5vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Work Sans"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headingLg:
    fontFamily: "Work Sans"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  headingMd:
    fontFamily: "Work Sans"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  headingSm:
    fontFamily: "Work Sans"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  bodyLg:
    fontFamily: "Lexend"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Lexend"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.01em"
  bodySm:
    fontFamily: "Lexend"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  mono:
    fontFamily: "Supply Mono, JetBrains Mono"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.02em"
  monoSm:
    fontFamily: "Supply Mono, JetBrains Mono"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "0.03em"
  monoMicro:
    fontFamily: "Supply Mono, JetBrains Mono"
    fontSize: "10px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.04em"
rounded:
  hairline: "2px"
  sm: "4px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  card: "1.5rem"
  cardMobile: "1rem"
  pill: "9999px"
  curvature: "G2"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  "2xl": "48px"
  "3xl": "64px"
components:
  button-primary:
    backgroundColor: "{colors.charcoal}"
    textColor: "{colors.canvasLight}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.canvasMist}"
    textColor: "{colors.charcoal}"
  button-accent:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "36px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "36px"
  card-bento:
    backgroundColor: "{colors.white}"
    textColor: "{colors.black}"
    rounded: "{rounded.card}"
    padding: "24px 28px"
---

# Design System: NovaSlate

## Overview

**Creative North Star: "The Editorial Hardware Laboratory"**

NovaSlate unifies the disciplined restraint of precision scientific instrumentation with the refined typography of an architectural journal. Across the Landing page, the Authentication flows (Sign In & Sign Up), and the In-App Dashboard, the interface shares a single coherent visual world:

1. **Warm Canvas Foundation:** The application breathes on warm, tactile tones (`#F1F1F1` and `#FAFAFA`) rather than cold digital grays. Elevated content rests in clean white containers (`#FFFFFF`) framed by crisp 1px hairline borders (`#DEDEDE` / `rgba(14, 27, 34, 0.16)`).
2. **Subtle Bayer Fluid Dither Matrix (`PatternCanvas`):** Atmospheric depth is rendered using a mathematical 4×4 Bayer matrix stipple shader (WebGPU Tier 1, WebGL Tier 2, Canvas 2D fallback). It serves as an organic ambient texture across hero headers, modal containers, and architectural borders—never as loud decorative noise.
3. **Typography Triad:** 
   - **Headings:** Work Sans (`var(--font-family-heading)`) with tight tracking (`-0.025em` to `-0.035em`) and compact leading (`1.06` to `1.15`).
   - **Literary Accents:** Newsreader italic (`var(--font-family-serif)`), deployed with restraint on key poetic phrases (*"personal shelf"*, *"Good evening"*).
   - **Body:** Lexend / Neue Montreal (`var(--font-family-text)`), providing supreme legibility across curriculum textbooks, chapter descriptions, and study notes.
   - **Telemetry:** Supply Mono / JetBrains Mono (`var(--font-family-mono)`), uppercase with tracking (`0.02em` to `0.05em`) for dates, badges, streaks, file sizes, and hardware metrics.
4. **The Gold Standard Button System (`.btn-main`):** Every interactive button shares a pill superellipse geometry (`border-radius: 9999px`), a dual-layer kinetic text roll, an elliptical lens clip-path bloom, and an active tactile scale press (`transform: scale(0.975)` over `0.08s`).
5. **Sliding Pill Navigation & Modal Surfaces:** Asymmetric bento grids, sliding pill segment switches, and GSAP timeline-driven clip-path reveals (`inset(...) round 1.5rem`).
6. **Sole Architect & Creator:** Created and engineered exclusively by **Reyansh Niranjan**.

---

## Colors

NovaSlate operates on a restrained, high-contrast palette where color serves function and telemetry:

### 1. Canvas & Structural Tones
- **Warm Canvas (`#F1F1F1` / `--color-white-darker`):** The primary warm viewport background.
- **Mist Canvas (`#FAFAFA` / `--color-white-dark`):** Secondary container surface and modal backplate.
- **Card White (`#FFFFFF` / `--color-white`):** Elevated interactive cards, form columns, and reader surfaces.
- **Deep Obsidian (`#0E1B22` / `--color-black`):** Primary text headlines, dark buttons, and dark mode base.
- **Dark Slate Glaze (`#88A9B6` / `--color-secondary`):** Muted subheadings, secondary borders, and secondary buttons.
- **Neutral Mist Border (`#DEDEDE` / `--color-gray-lighter` / `rgba(14, 27, 34, 0.16)`): Consistent 1px boundary lines.

### 2. Accent & Semantic Accents (≤5% Surface Area)
- **Primary Cerulean (`#1883B1` / `--color-primary`):** Brand ocean blue for active tabs, selected states, and primary accent buttons.
- **Warm Amber (`#E4B34C` / Text: `#99680F`, Bg: `#FCF6E9`):** Daily study streak flames, battery telemetry, and offline tags.
- **Impact Crimson (`#D2475F` / Red: `#DC2626`):** Destructive actions, alerts, error pills, and exam countdowns.
- **Live Emerald (`#10B981`):** Active status pulses, sync confirmations, and verified badges.

### Named Rules
- **The Rarity Rule:** Saturated color accents occupy ≤5% of any viewport. The serene warm canvas provides reading clarity; color exists exclusively for functional state.
- **The No-AI-Gradient Rule:** Prohibit purple/teal glow blobs, neon gradient meshes, and blurred background spheres. Depth is established through 1px hairline border contrast, tactile Bayer stipple matrices, and crisp window layering.

---

## Typography

### Font Stack
- **Headings & Primary Actions:** `Work Sans`, `-apple-system`, `BlinkMacSystemFont`, `sans-serif`
- **Editorial Italic Accent:** `Newsreader`, `Georgia`, `serif`
- **Reading Body & Longform:** `Lexend`, `Neue Montreal`, `sans-serif`
- **Telemetry & Technical Data:** `Supply Mono`, `JetBrains Mono`, `ui-monospace`, `monospace`

### Hierarchy & Application
- **Hero Title / Display:** `Work Sans` 700, `clamp(2.25rem, 5vw, 3.75rem)`, line-height `1.06`, letter-spacing `-0.035em`.
- **Editorial Empathy:** `Newsreader` 400 italic, `clamp(2rem, 4.5vw, 3.5rem)`, paired seamlessly within display lines.
- **Section Heading:** `Work Sans` 700, `clamp(1.5rem, 3vw, 2.25rem)`, line-height `1.15`, letter-spacing `-0.025em`.
- **Card Title:** `Work Sans` 600, `1.125rem` – `1.25rem`, line-height `1.25`, letter-spacing `-0.015em`.
- **Body Text:** `Lexend` 300 / 400, `0.875rem` – `1rem`, line-height `1.55`, letter-spacing `-0.01em`. Max line length: `60ch`.
- **Monospace Telemetry:** `Supply Mono` / `JetBrains Mono` 500, `10px` – `12px`, uppercase, tracking `0.02em` – `0.04em`. Used for stats, dates, streaks, badges, and tabs.

---

## Dither & Atmospheric Texture (`PatternCanvas`)

The Bayer matrix dither texture (`PatternCanvas`) provides physical, tactile depth across all surfaces:

1. **Landing Page:** Present in the Hero container (`.s-hero .s__fluid`), Work section, and Final CTA (`.s-final-cta .s__fluid`).
2. **Authentication Modal (Sign In / Sign Up):** Embedded as a static-flow ambient canvas behind the form columns (`.s-modal .s__fluid`) at 35% opacity.
3. **Dashboard (Matrix Theme Frame):** Integrated along the top architectural boundary as a 2.5px hairline dither strip and in the corner bloom with a radial fade mask.
4. **Shader Specification:**
   - Multi-tier rendering: WebGPU compute pipeline → WebGL fallback → 2D Canvas Bayer lookup table.
   - Low GPU draw: runs at `devicePixelRatio`, pauses when hidden or offscreen.
   - Dark Mode Inversion: `filter: invert(0.85) hue-rotate(180deg) brightness(0.65)` with `mix-blend-mode: screen`.

---

## Layout & Spatial Geometry

- **Grid System:** 12-column modular grid with responsive padding (`24px` mobile, `32px` tablet, `48px` desktop) constrained to `max-width: 80rem (1280px)`.
- **Rhythm:** Multiples of 8px (4px, 8px, 16px, 24px, 32px, 48px, 64px).
- **Asymmetric Bento Composition:** Asymmetric card pairings (e.g. 7:5, 8:4, or 4-cell metric bands) create visual balance and hierarchy without feeling generic or templated.
- **Z-Index Layering:**
  - Base Canvas: `z-0`
  - Atmospheric Dither: `z-1`
  - Content Cards & Bento Surfaces: `z-10`
  - Fixed Header / Sticky Controls: `z-20`
  - Modals & Reader Overlays: `z-100`

---

## Shapes & Radii

**The G2 Continuous Curvature Rule:** All rounded corners use G2 continuous curvature (squircle corner smoothing) to produce smooth transitions with zero sharp edge-to-curve seams.

- **Primary Bento Cards & Elevated Boxes (`.u-white-box`):** `1.5rem` (`24px`) on desktop, `1rem` (`16px`) on mobile.
- **Inner Metric Tiles & Form Fields:** `1rem` (`16px`) to `0.75rem` (`12px`).
- **Interactive Buttons & Pill Tabs:** Full Pill (`border-radius: 9999px`).
- **Telemetry Chips & Micro-Badges:** Full Pill (`rounded-full`) or `6px` (`rounded-md`).
- **Borders:** Consistent `1px solid var(--color-gray-lighter, #dedede)` or `rgba(14, 27, 34, 0.16)`.

---

## Components

### 1. The Gold Standard Button System (`.btn-main`)
The canonical button architecture across the entire platform.

#### DOM Contract
```html
<button class="btn-main btn-main--primary btn-main--black btn-main--md">
  <span class="btn-main__outer">
    <span class="btn-main__inner">
      <span class="btn-main__text">Browse Catalog</span>
    </span>
    <span class="btn-main__hover" aria-hidden="true">
      <span class="btn-main__text" data-text="Browse Catalog"></span>
    </span>
  </span>
</button>
```

#### Sizing & Variants
- **Large (`btn-main--lg`):** `height: 48px`, `padding: 0 32px`, `font-size: 0.9375rem`.
- **Medium (`btn-main--md`):** `height: 40px`, `padding: 0 20px`, `font-size: 0.8125rem` (Standard CTA).
- **Small (`btn-main--sm`):** `height: 32px`, `padding: 0 14px`, `font-size: 0.75rem` (In-table & tool actions).
- **Icon (`btn-main--icon`):** `width: 36px`, `height: 36px`, `border-radius: 9999px`.
- **Colorways:**
  - `btn-main--black`: Solid `#0E1B22` fill, `#F5F8F9` text. Hover blooms to clean white surface with `#0E1B22` text.
  - `btn-main--accent`: Solid `#1883B1` fill, `#FFFFFF` text. Hover blooms to white surface with `#1883B1` text.
  - `btn-main--secondary`: Transparent fill, 1px border `rgba(14, 27, 34, 0.16)`. Hover blooms to `#0E1B22` with `#F5F8F9` text.

#### Physics & Kinetic Feedback
- **Tactile Active Press:** `:active { transform: scale(0.975); transition: transform 0.08s cubic-bezier(0.25, 1, 0.5, 1); }`.
- **Elliptical Lens Bloom:** Hover blooms upward via `clip-path: ellipse(100% 70% at 50% 50%)` over `0.8s cubic-bezier(0.86, 0, 0.07, 1)`.
- **Dual-Text Roll:** Resting text rolls up `-0.75em`; hover text translates into center with `0.35s` delay.
- **Accessibility:** Disabled during `@media (prefers-reduced-motion: reduce)` with clean 150ms opacity fades.

---

### 2. Sliding Pill Segmented Tabs
Used in the LoginModal mode switcher and Dashboard navigation tabs:
- **Container:** Full pill (`rounded-full`), warm canvas background (`var(--color-white-darker)`), 1px border (`var(--color-gray-lighter)`).
- **Sliding Indicator:** Pure white (`#FFFFFF`) pill with 1px border and subtle shadow, animated smoothly via `transform: translateX(...)` with `transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)`.
- **Tab Buttons:** Monospace uppercase tracking `0.05em`, `text-xs`, active scale feedback `0.98`.

---

### 3. Elevated Bento Cards (`.u-white-box` / Card)
- **Background:** Pure white (`#FFFFFF`) in light mode; obsidian `#0E1B22` in dark mode.
- **Border:** 1px hairline border (`#DEDEDE` / `border-border`).
- **Corner Radius:** `1.5rem` (`24px`) with G2 squircle curvature.
- **Padding:** `24px` to `32px`.
- **Shadow:** Whisper shadow `0 20px 45px -12px rgba(0, 0, 0, 0.06)`, never heavy drop shadows.

---

### 4. Form Controls & Search Inputs
- **Height:** 42px – 44px for primary inputs; 36px for compact search.
- **Radius:** `12px` to `16px` (`rounded-xl` / `rounded-2xl`).
- **Surface:** `var(--color-white-darker)` resting, transitioning to pure white on focus with 1px active border (`var(--color-black)` or `var(--color-primary)`).
- **Labels:** Uppercase `Supply Mono`, `11px`, tracking `0.04em`, `var(--color-gray-dark)`.

---

## Motion & Animation Engineering (Emil Kowalski Philosophy)

1. **Frequency Gating:**
   - Actions triggered 100+ times/day (keyboard shortcuts, quick filters): **0ms animation**. Instant state change.
   - Frequent actions (tab switches, search filtering): **150ms – 250ms**.
   - Occasional actions (modal opens, page route transitions): **350ms – 600ms**.
2. **Easing Standards:**
   - Elements entering or appearing: **Always `ease-out`** (e.g. `cubic-bezier(0.16, 1, 0.3, 1)` or `cubic-bezier(0.23, 1, 0.32, 1)`). Never use `ease-in` on enter.
   - Elements exiting: Fast `ease-in` or power2.in over 150ms.
   - Interactive scaling: Swift haptic spring/curve over 80ms (`cubic-bezier(0.25, 1, 0.5, 1)`).
3. **Compositor Efficiency:**
   - Animate exclusively GPU-accelerated properties: `transform` (`x`, `y`, `scale`) and `opacity`.
   - Never animate `width`, `height`, `top`, `left`, `margin`, or `padding`.
   - Clean up `will-change` properties after timeline completion.

---

## Do's and Don'ts

### Do:
- **Do** use `.btn-main` pill buttons with the dual-layer rolling text contract for primary actions.
- **Do** anchor surfaces to the warm canvas `#F1F1F1` / `#FAFAFA` with elevated `#FFFFFF` cards.
- **Do** apply G2 squircle corner curvature (`1.5rem` / `24px`) to all primary cards and modals.
- **Do** pair Work Sans headlines with Newsreader italic accents for evocative statements.
- **Do** integrate the Bayer matrix `PatternCanvas` as an ambient atmospheric layer.
- **Do** use sliding pill indicators for tab switching.
- **Do** credit **Reyansh Niranjan** exclusively as the architect and creator.

### Don't:
- **Don't** use generic AI-slop gradients, neon purple/teal meshes, or floating blur balls.
- **Don't** use standard unstyled square HTML buttons or generic Tailwind blue rectangles.
- **Don't** animate `top`, `left`, `width`, or `height`; use `transform` and `opacity`.
- **Don't** use `ease-in` on enter transitions.
- **Don't** use emojis in functional UI badges; use crisp Lucide icons.
- **Don't** reference CPX-SE or fictional corporate teams anywhere.
