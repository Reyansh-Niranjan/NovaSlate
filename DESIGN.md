# Design System

Grounded in the locked landing page and sign-in modal of `D:\NovaSlate-REWORK` (`src/styles/novaslate_editorial.css`, `src/components/landing/*`, `src/components/LoginModal.tsx`, `src/components/ui/button.tsx`).

> **Lock Notice:** The current landing page and sign-in modal are visually locked. Documented tokens describe the incumbent implementation verbatim—make zero visual changes to the landing page.

---

## 1. Visual Direction

Light-mode editorial minimalism built on warm-neutral monochrome surfaces, oversized tight-leading display type, crisp `1px` structural borders, procedural dithered fluid canvases (`PatternCanvas`), and kinetic clip-path button hovers. `App.tsx` and `LandingPage.tsx` force `data-theme="light"` (dark class removed) on the public surface.

---

## 2. Color Tokens

### Global Palette (`src/styles/novaslate_editorial.css`)

| Token | Value | Role |
| :--- | :--- | :--- |
| `--color-black` | `#2b2b2b` | Primary ink, heading text, dark buttons, modal overlay tint |
| `--color-heading` | `#2b2b2b` | Display and section headings |
| `--color-text` | `#2b2b2b` | Default body text |
| `--color-white` | `#fff` | Elevated white cards, white boxes, active segmented controls |
| `--color-white-dark` | `#fafafa` | Card surfaces (`b-usp-card`, `s-final-cta__card`), light ink on dark controls |
| `--color-white-darker` | `#f1f1f1` | Page ground (`html`/`body`), hero base, input fills, modal shell |
| `--color-white-darkest` | `#eaeaea` | Deepest neutral wash |
| `--color-gray-lighter` | `#dedede` | Hairline `1px` dividers, card borders, input borders, FAQ rules |
| `--color-gray-light` | `#d7d7d7` | Subtle structural borders |
| `--color-gray` | `#a2a2a2` | Muted icons, placeholder/secondary UI accents |
| `--color-gray-dark` | `#656565` | Secondary copy, labels, footer text, subtle metadata |
| `--color-accent` | `#fc4778` | Global editorial accent: selection highlight, `:focus-visible` outline, kinetic hover reveal text, modal accent word/icon |

### Section-Scoped Palette (`src/components/landing/Work.tsx`)

Used exclusively inside the Atlas Hardware showcase section on the landing page:

| Value | Role |
| :--- | :--- |
| `#0F6B91` | Atlas Hardware accent (light mode): eyebrow pill, headline highlight, benefit card icons, hover borders/titles |
| `#47A2C6` | Dark-mode utility variant declared alongside `#0F6B91` in `Work.tsx` |
| `#475569` | Secondary card body copy inside the Atlas section |

### Semantic Status Colors (`src/components/LoginModal.tsx`)

- **Error alert:** `border-red-200 bg-red-50/90 text-red-700` (icon `text-red-600`)
- **Success status:** `border-emerald-200 bg-emerald-50/90 text-emerald-700` (icon `text-emerald-600`)

---

## 3. Typography

### Font Families (`@font-face` in `src/styles/novaslate_editorial.css`)

| Role | Token | Family | Weights | Source |
| :--- | :--- | :--- | :--- | :--- |
| Display / Headings | `--font-family-heading` | `Frama` (`PP Frama`) | 400, 500 | `/fonts/frama/PPFrama-*.woff2` |
| Body / UI | `--font-family-text` / `--font-family-sans` | `Neue Montreal` (`PP Neue Montreal`) | 300, 400, 500 | `/fonts/neue-montreal/PPNeueMontreal-*.woff2` |
| Monospace / Labels / Buttons | `--font-family-mono` | `Supply Mono` (`PP Supply Mono`) | 500 | `/fonts/supply-mono/PPSupplyMono-Medium.woff2` |

> Note: `package.json` still lists `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`, and `index.html` retains legacy Google Fonts links (`Lexend`, `Work Sans`, `JetBrains Mono`, `Newsreader`). Neither drives the locked landing/sign-in typography; `novaslate_editorial.css` is the active source of truth.

### Type Scale (`src/styles/novaslate_editorial.css`)

| Class | Size (Desktop) | Weight | Line Height | Tracking | Family |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `.t-h-3xl` | `8.5rem` (steps down to `7.65rem` / `6.8rem` / `5.6rem` / `min(6.5rem, 13vw)`) | 400 | `0.86` | `-0.025em` | `Frama` |
| `.t-h-2xl` | `5.5rem` (steps down to `4.95rem` / `4.4rem` / `3.575rem` / `min(6.5rem, 13vw)`) | 400 | `0.86` | `-0.025em` | `Frama` |
| `.t-h-xl` | `5rem` (steps down to `4rem` / `3.5rem` / `3.575rem` / `2.75rem`) | 400 | `0.86` | `-0.025em` | `Frama` |
| `.t-h-lg` | `2.5rem` (`2rem` <= 1536px) | 400 | `0.86` | `-0.025em` | `Frama` |
| `.t-h-md` | `2.5rem` (`2rem` <= 1536px) | 500 | `0.86` | `-0.02em` | `Neue Montreal` |
| `.t-h-sm` | `2rem` | 500 | `0.86` | `-0.02em` | `Neue Montreal` |
| `.t-h-xs` | `1.5rem` | 500 | `0.86` | `-0.02em` | `Neue Montreal` |
| `.t-t-lg` | `1.25rem` (`1.125rem` <= 767px) | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-t-md` | `1.125rem` (`1.0125rem` <= 576px) | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-t-sm` | `1.0625rem` | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-t-xs` | `1rem` (`0.9375rem` <= 1680px) | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-t-2xs` | `0.875rem` | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-t-3xs` | `0.8125rem` | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-t-4xs` | `0.75rem` | 400 | `1.55` | `0` | `Neue Montreal` |
| `.t-l-lg` | `0.875rem` (uppercase) | 500 | `1.55` | `0` | `Supply Mono` |
| `.t-l-md` | `0.75rem` (uppercase) | 400 | `1.55` | `0` | `Supply Mono` |
| `.t-l-sm` | `0.75rem` (uppercase) | 400 | `1.55` | `0.0225rem` | `Frama` |

Base body style: `font-size: 16px`, `font-weight: 300`, `line-height: 1.55`, `font-family: "Neue Montreal", sans-serif`.

---

## 4. Layout & Grid

- **Max container width:** `--grid-container-max-width: 1920px` (`120rem`)
- **Columns:** 12-column editorial grid (`--grid-columns-count: 12`, `--grid-column-width: calc(var(--grid-width) * 0.07127)`, `--grid-gutter-width: calc(var(--grid-width) * 0.01316)`)
- **Viewport side offset (`--grid-offset`):** `48px` desktop, `32px` at `<= 767px`, `24px` at `<= 576px`
- **Section spacing (`--section-spacing`):** `4.6875rem` desktop, `3rem` at `<= 1080px`
- **Container utility (`.u-container`):** `width: calc(100% - var(--grid-offset) * 2)`, centered
- **White surface box (`.u-white-box`):** `padding: 3rem` / `border-radius: 1.5rem` desktop, `2rem` / `1rem` at `<= 1280px`, `1.5rem` at `<= 767px`

### Primary Breakpoints

`1680px`, `1536px`, `1280px`, `1080px`, `987px`, `767px`, `576px`.

---

## 5. Radii, Borders & Elevation

- **Border philosophy:** Crisp `1px solid var(--color-gray-lighter)` (`#dedede`) defines structural splits, cards, modals, and form fields. Final CTA card uses a `2px` border frame.
- **Border radii:**
  - `1.5rem` (`24px`): Hero card, USP cards, Final CTA card, `.u-white-box`, `LoginModal` outer shell
  - `1rem` (`16px`): Mobile hero, Atlas benefit cards (`rounded-2xl`), inner boxes
  - `0.75rem` (`12px`): Form inputs (`rounded-xl`), icon tiles, alerts
  - `0.375rem` (`6px`): `.btn-main--md` and `--sm` buttons, language/nav chips
  - `999rem` (`rounded-full`): `.btn-main--lg` pill buttons, auth mode switcher, Google OAuth button, close button, status badges
- **Elevation:** Flat editorial default. Subtle shadows only on white `Work.tsx` cards (`0 4px 20px rgba(0,0,0,0.03)` callout, `0 2px 8px rgba(0,0,0,0.04)` → `0 12px 24px rgba(15,107,145,0.08)` on hover).

---

## 6. Signature Components

- **Button (`.btn-main` / `src/components/ui/button.tsx`):** Uppercase `Supply Mono` button with `1px` inner border frame (`rgba(43,43,43,.169)`). Hover triggers a vertical clip-path wipe (`ellipse(80% 50% at 50% 152%)` → `ellipse(100% 70% at 50% 50%)`) with dual-layer text swap briefly revealing `--color-accent`. Sizes: `xs`, `sm`, `md` (default), `lg` (pill), `icon`. Variants: `black` (primary default), `white`, `accent`, `secondary` (outline).
- **Header (`.site-head` / `Header.tsx`):** Fixed at `top: var(--grid-offset)`, left monogram + `NovaSlate` wordmark aligned to `--grid-abs-offset`, right CTA button (`Get Started` / `Dashboard`).
- **Hero (`.s-hero` / `Hero.tsx`):** Rounded `#f1f1f1` card inset `1.5rem` from viewport edges (`1rem` mobile) with live `PatternCanvas` background, centered `.t-h-3xl` title and `.t-t-lg` lead copy. Scrubbed scroll shrinks scale (`1` → `0.93` desktop / `0.95` mobile) and increases corner radius (`1.5rem` → `3.5rem`).
- **Values Stack (`.s-usps` / `Usps.tsx`):** Fixed centered section heading with 5 stacked `.b-usp-card` cards (`#fafafa`, `1.5rem` radius) rotating up in 3D perspective (`rotateX: 90 → 0`, `z: 750 → 0`) while previous cards scale down and darken via `--fade`. Each card pairs a bespoke SVG asset + static `PatternCanvas`.
- **Atlas Hardware Section (`.s-work` / `Work.tsx`):** Two-band layout separated by `1px` `--color-gray-lighter` top rules: a 12-column masthead with a white GitHub callout card, followed by a 5-column responsive student-benefits strip using the scoped `#0F6B91` accent.
- **Catchphrase (`.s-catchphrase` / `Catchphrase.tsx`):** Sticky centered `.t-h-3xl` two-line statement scrubbed into view on scroll.
- **FAQ Accordion (`.s-faq` / `Faq.tsx`):** Centered `max-w-3xl` hairline-divided disclosure list with rotating `↓` mono indicator and `grid-template-rows` height transition. Opening one row dims sibling rows to `opacity-45` (hover `opacity-85`).
- **Final CTA (`.s-final-cta` / `FinalCta.tsx`):** Rounded `#fafafa` / `#f1f1f1` card with static `PatternCanvas`, left-to-right white readability scrim (`from-white/85 via-white/65 to-transparent`), `.t-h-2xl` heading, and primary black button.
- **Sign-In Modal (`LoginModal.tsx`):** Fixed `z-50` centered `max-w-4xl` rounded-3xl dialog over `bg-[var(--color-black)]/40 backdrop-blur-xs`. Split 5/7 grid: left editorial headline + copy over static `PatternCanvas` (`opacity-40`); right `.u-white-box` hosting segmented `Sign In` / `Create Account` pill toggle, Google OAuth button, email/password form, and `Forgot Password` flow.
- **Footer (`.site-foot` / `Footer.tsx`):** 3-column grid (`1fr auto 1fr`) on desktop, wrapping flex on mobile (`<= 576px`), muted `--color-gray-dark` `.t-t-3xs` links and creator credit.

---

## 7. Motion & Interaction

- **Smooth Scroll:** Lenis (`duration: 1.2`, exponential ease-out) synced to `ScrollTrigger.update` via `gsap.ticker`. Disabled when `prefers-reduced-motion: reduce` matches.
- **Scroll Choreography:** GSAP `ScrollTrigger` with `scrub: 0` on Hero shrink/parallax, USP 3D card stack, and Catchphrase line reveal. `IntersectionObserver` pauses/resumes USP SVG runner off-screen.
- **Modal Transitions:** Framer Motion `AnimatePresence` with bottom-up clip-path curtain (`inset(100% 15% 0% 15% round 1.5rem)` → `inset(0% 0% 0% 0% round 1.5rem)`, `0.45s`, `cubic-bezier(0.16, 1, 0.3, 1)`), subtle vertical/scale settle (`0.4s`), and overlay fade (`0.25s`).
- **Micro-interactions:** `btn-main` clip-path hover wipe (`0.6s–0.8s` exponential eases), FAQ chevron rotation and row reveal (`0.2s cubic-bezier(0.16, 1, 0.3, 1)` with `motion-reduce:transition-none`), Atlas card lift (`hover:-translate-y-1`, `300ms`).

---

## 8. Accessibility

- **Skip link:** `.skip-link` slides into view on focus at top-left.
- **Focus ring:** Global `:focus-visible` uses `2px solid var(--color-accent)` (`#fc4778`) with `outline-offset: 2px`.
- **Selection:** `::selection` uses `--color-accent` background and white text.
- **Dialogs & Disclosures:** `LoginModal` sets `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `data-lenis-prevent`, locks body scroll, and closes on `Escape` or backdrop click. `Faq` wires `aria-expanded`, `aria-controls`, `role="region"`, and `aria-labelledby`.
- **Motion safety:** Lenis initialization and FAQ transitions honor `prefers-reduced-motion: reduce`.
