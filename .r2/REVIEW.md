# R2 Production Review & Bug Prevention Memory

Continuous regression-prevention ledger maintained by `/r2:debug` and enforced by `/r2:code`, `/r2:web`, and `/r2:motion`.

---

## 🔒 Production Hardening Rules

| Rule ID | Category | Context | Prevention Rule |
| :--- | :--- | :--- | :--- |
| **`[BUILD-001]`** | Tooling | ESLint | Always specify `.agents/**`, `.r2/**`, and vendor tooling in `eslint.config.js` `globalIgnores` to isolate application linting from third-party specialist assets. |
| **`[BUILD-002]`** | Performance | Vite Bundler | Segregate heavy standalone dependencies (`pdfjs-dist`, `gsap`, `@webprodigies/flute`) into dedicated `manualChunks` in `vite.config.ts` to keep the vendor chunk well below 100 kB. |
| **`[REACT-003]`** | React 19 | Render Purity | Never invoke `Math.random()` inside render functions or initial `useRef` calls; use `useId()` for pure, deterministic canvas and DOM IDs. |
| **`[TS-004]`** | TypeScript | Declarations | Maintain strict TypeScript typing (`.tsx`) across all internal wrappers, scenes, and preview components to eliminate implicit `any` type errors under bundler resolution. |
| **`[ESLINT-005]`** | Quality | Code Hygiene | When declaring variables across exhaustive `if/else` branches (`backend`, `effectiveTier`), avoid redundant default values that violate `no-useless-assignment`. |
- Guardrail: Resolve verification failures before finishing ([ESLint] 211:9 warning Error: Calling setState synchronously within an effect can trigger cascading renders | [ESLint] 48:7 warning Error: Calling setState synchronously within an effect can trigger cascading renders | [).
- Guardrail: Resolve verification failures before finishing ([Node Native TypeScript Tests] (Use `node --trace-warnings ...` to show where the warning was created) | [Node Native TypeScript Tests] (Use `node --trace-warnings ...` to show where the warning was created)).
- Guardrail: Resolve verification failures before finishing (Deslop gate: git diff introduces AI slop (src/components/landing/contactmodal.tsx: new 'as any' cast). Strip redundant comments, abnormal empty/generic catch blocks, and new 'as any' casts before stopping).
- Guardrail: Resolve verification failures before finishing ([oxlint] help: Consider handling this error. | Deslop gate: git diff introduces AI slop (src/components/landing/patterncanvas.tsx: new 'as any' cast; src/components/landing/patterncanvas.tsx: abnormal empty/generic catch).
