# Plan: Fix Landing Pages, Matrix Pattern, Copy Humanization & Browser Warnings

**Builder Handoff:** `/r2:web`
**Scope:** Landing page WebGL/2D matrix pattern (`PatternCanvas.tsx`, `performanceOptimizer.ts`, `webglBudget.ts`), Firefox/React 19 console warnings (`LandingPage.tsx`, `CustomScrollbar.tsx`, `scrollbar.css`), and full-site `humanizer` copy pass (`src/data/content.ts`, `src/components/landing/*.tsx`, `src/components/LoginModal.tsx`, `src/components/PrivacyPolicy.tsx`, `src/components/TermsOfService.tsx`).

---

## Root Causes Found

1. **Matrix pattern broken & missing from USP cards (`PatternCanvas.tsx`, `performanceOptimizer.ts`, `webglBudget.ts`):**
   - `performanceOptimizer.ts:66` defaults `navigator.deviceMemory ?? 4`, and line 128 classifies `deviceMemory <= 4` as `tier = 'low'` ("Eco Mode"). Firefox and Safari do not implement `navigator.deviceMemory`, so they **always** fall into `'low'`.
   - `PatternCanvas.tsx:262,347` forces `isStatic = staticFlow || bypassShaders || tier === 'low'` and routes `isStatic` to `try2DFallback()`, which only draws a flat 4x4 repeating Bayer tile—removing the organic `shapeNoise` + `bayer4` fluid matrix shader from both the Hero (on Firefox) and all USP cards (`staticFlow={true}`).
   - `webglBudget.ts` caps active WebGL contexts at `1/2/4` and calls `WEBGL_lose_context` + `cleanCanvasMemory()` (`width = 0; height = 0`) on older instances, blanking cards when >4 `PatternCanvas` instances mount (`Hero` + 4 `Usps` cards + `FinalCta`).
2. **Deprecated `Window.fullScreen` & `InstallTrigger` in `react-dom-client.development.js:4022`:**
   - `LandingPage.tsx:132` passes `<CustomScrollbar lenis={lenisInstance} />` as a React prop. `Lenis` holds a reference to `window`. In React 19 dev mode, `addObjectToProperties` walks props/objects (`for (key in window)`), triggering Firefox's deprecated `Window.fullScreen` and `InstallTrigger` getters.
3. **Scroll-linked positioning effect warning:**
   - `CustomScrollbar.tsx:38,98` attaches a `window` `scroll` listener that updates `position: fixed` `.site-scrollbar__thumb` via `transform: translate3d(...)`, triggering Firefox's APZ scroll-linked positioning warning.
4. **`Security Error: Content at http://localhost:5173/ may not load or link to file:///.`:**
   - `Select-String` across `src/` and `public/` found **0** `file:///` literals. Likely originates from Vite dev source maps, a browser extension, or an uninspected dynamic link; verify in clean Firefox DevTools after fixes.
5. **AI-sounding copy (`humanizer` pass):**
   - Tells across `src/data/content.ts` and landing components: dramatic fragments (`Learning. Finally, in one place`), forced triads/em-dashes (`—`), stock AI words (`unified`, `streamlined`, `seamless`, `robust`, `delivers`, `empowers`, `guarantees`), decorative title-case headings, and `Not X, but Y` (`Learning, Not Selling`).

---

## Milestones

### Milestone 1: Restore Organic Matrix Pattern (`Hero` + `Usps` Cards + `FinalCta` + Modals)
- **Files:** `src/lib/performanceOptimizer.ts`, `src/components/landing/PatternCanvas.tsx`, `src/lib/webglBudget.ts`
- **Changes:**
  1. In `performanceOptimizer.ts`: when `(navigator as any).deviceMemory` is `undefined` (Firefox/Safari), do not treat it as `4` GB constrained hardware; classify using `hardwareConcurrency`, `prefersReducedMotion`, `saveData`, and battery state instead.
  2. In `PatternCanvas.tsx`:
     - Restore the `shapeNoise` + `bayer4` matrix rendering for `staticFlow={true}` cards without exhausting WebGL contexts: render the exact `GLSL_FS` shader once on a shared offscreen WebGL canvas (or exact 2D `shapeNoise` + `bayer4` port when WebGL is unavailable) and blit to the target 2D canvas via `drawImage`, then release—0 persistent WebGL contexts per static card, never evicted, works even when `visibility: hidden` initially (redraw on `ResizeObserver` when `clientWidth > 0 && clientHeight > 0`).
     - Reserve live WebGL/WebGPU slots in `webglBudget.ts` for animated canvases (`Hero.tsx`, `staticFlow={false}`).
     - Keep `bypassShaders` (explicit Eco mode / `prefers-reduced-motion` / `saveData`) using the lightweight static render.

### Milestone 2: Eliminate Firefox Console Warnings
- **Files:** `src/components/landing/LandingPage.tsx`, `src/components/landing/CustomScrollbar.tsx`, `src/styles/scrollbar.css`
- **Changes:**
  1. Remove `lenisInstance` React state and `<CustomScrollbar lenis={lenisInstance} />` prop passing; keep `lenis` in a `useRef` inside `LandingPage.tsx` so React never inspects a `Lenis`/`window` reference in dev mode.
  2. Replace JS `scroll`-listener-driven `position: fixed` thumb positioning in `CustomScrollbar.tsx` with native CSS scrollbar styling (`scrollbar-width: thin; scrollbar-color: ...` in `scrollbar.css`), eliminating the Firefox APZ scroll-linked positioning warning.
  3. Inspect Firefox DevTools Console/Network on `http://localhost:5173/` in a clean profile to confirm whether `file:///` security error still appears or was extension/sourcemap-induced.

### Milestone 3: Full-Website `humanizer` Copy Pass
- **Files:**
  - `src/data/content.ts` (Hero, USPs, Work/Delivery, Catchphrase, Pricing/Recurring, FAQ, FinalCTA, Strings)
  - `src/components/landing/Work.tsx`
  - `src/components/landing/Calculator.tsx`
  - `src/components/landing/ContactModal.tsx`
  - `src/components/landing/Footer.tsx`
  - `src/components/landing/Header.tsx`, `Pricing.tsx`, `Faq.tsx`, `ShowreelModal.tsx`
  - `src/components/LoginModal.tsx`, `PrivacyPolicy.tsx`, `TermsOfService.tsx` (verify/clean any remaining AI tells)
- **Changes:**
  - Apply `.agents/r2-specialists/humanizer/SKILL.md` rules:
    - Cut `Not X, but Y` contrasts, one-line dramatic fragments, forced triads, and em/en dashes (`—` / `–`) in prose.
    - Replace overused AI words (`unified`, `guarantees`, `delivers`, `empowers`, `streamlined`, `seamless`, `robust`, `showcasing`, `serves as`).
    - Use sentence case for headings where appropriate, active voice, and plain verbs (`is`, `are`, `has`).
    - Preserve all factual claims, numbers (`Class 1–12`, `₹899`, `32GB`), proper nouns (`NovaSlate`, `Atlas ESP32`, `Reyansh Niranjan`, `NCERT`, `CBSE`, `IAS3`), and links.

---

## Verification Plan

1. **Type-check & Build:** `npm run build` (`tsc -b && vite build`) — 0 TypeScript or build errors.
2. **Unit Tests:** `npm test` — all existing tests (including `tests/performanceOptimizer.test.ts`, updating if tier logic for `deviceMemory === undefined` is tested) pass.
3. **Lint:** `npm run lint` — 0 errors.
4. **Browser Check (Firefox / Dev Server):**
   - Start `npm run dev` and inspect `http://localhost:5173/`.
   - Confirm Hero displays animated `shapeNoise` + `bayer4` matrix pattern.
   - Confirm all 4 USP cards in `#architecture` and `FinalCta` display the static `shapeNoise` + `bayer4` matrix pattern (none blank).
   - Confirm Firefox console has no `Window.fullScreen`, `InstallTrigger`, or `scroll-linked positioning effect` warnings, and check for any `file:///` error.
   - Review all landing sections + modals for natural, human-sounding copy with no `humanizer` tells.
