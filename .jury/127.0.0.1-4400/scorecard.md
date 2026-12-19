# 127.0.0.1:4400/#dashboard: jury score
Estimate, not affiliated with Awwwards. Self-score (not independent — built in this conversation), from 1 page (#dashboard, desktop 1440px, mobile 390px, reduced motion) on 2026-12-02.

**The idea, as read from the screen:** A calm, editorial K–12 digital textbook desk where students jump straight into their grade's NCERT library with a scroll-shrinking glassmorphic navigation bar.
**Critic overall: 7.4** (0.4 Design + 0.3 Usability + 0.2 Creativity + 0.1 Content, on the critic's strict scale)
**Jury estimate: about 8.5** (critic + 1.1)
**Band, from the estimate:** Site of the Day range (7.2 and up)

| Criterion | Score | Evidence |
|---|---|---|
| Design (40%) | 7.8 | `d-01-top.png`, `d-05-settings.png`: Crisp `#F1F1F1` canvas, `#FFFFFF` cards, `1px` `#DEDEDE` hairlines, `Work Sans` + `JetBrains Mono` hierarchy, clean `.btn-main` & pill tabs. |
| Usability (30%) | 7.2 | `d-01-top.png`, `m-01-top.png`, `audit.txt`: Zero horizontal overflow (`1440/1440`, `390/390`), `hiddenH1Count: 0` under reduced motion, 1-click grade library access; docked for search icon overlapping `"Search"` placeholder (`d-01-top.png`) and 7 desktop targets under `32px` height (`24px–28px`). |
| Creativity (20%) | 7.0 | `m-02-scrolled.png`: Clean scroll-shrinking glassmorphic pill header (`is-compact` verified in `audit.txt`) and Monolithic Hairline Sheet rhythm; placeholder Peer Community tab is restrained. |
| Content (10%) | 7.2 | `d-01-top.png`, `d-05-settings.png`: Clear student copy (`"Every textbook on your desk."`, `"22 Verified Textbooks"`, `Class 10`), no AI-slop filler. |

| Developer | Score | Evidence |
|---|---|---|
| Semantics/SEO | 7.5 | `audit.txt`: Proper `<h1>`, `role="tablist"` / `role="tab"`, `role="dialog"`, `aria-modal="true"`. |
| Animations/Transitions | 7.8 | `audit.txt`, `m-02-scrolled.png`: Smooth compositor-safe header morph (`320ms cubic-bezier(0.16, 1, 0.3, 1)`), zero hidden elements under `prefers-reduced-motion: reduce`. |
| Accessibility | 7.0 | `d-03-focus.png`, `d-05-settings.png`: Visible focus rings and keyboard-dismissible Settings modal; `Save` disabled contrast (`opacity-40`) and `28px` tab pill height need bumping to `>=36px` / `44px`. |
| WPO | 7.6 | `vite build`: `Dashboard` chunk `93.88 kB` (`23.89 kB` gzip), `PdfReader` lazy-loaded (`27.69 kB`), 0 `pageErrors`. |
| Responsive | 7.8 | `m-01-top.png`, `m-02-scrolled.png`, `audit.txt`: Zero horizontal overflow at `390px`; mobile scrolled pill (`is-compact`) is slightly tight at `gap: 1rem`. |
| Markup/Meta-data | 7.4 | `index.html`: Proper viewport, theme-color, title, and description; 1 local 404 from `/_vercel/insights/script.js` in preview. |

## Fixes, most score first
1. [Usability] `NestedLibrary.tsx` (`d-01-top.png`, `m-01-top.png`): Increase left padding (`pl-10` / `pl-11`) on the catalog search input so the magnifying glass icon no longer overlaps the `"S"` in `"Search catalog across classes..."`.
2. [Accessibility] `Dashboard.tsx` (`audit.txt`): Bump header tab pills (`h-8` → `h-9` / `h-10`) and Settings disabled `Save` button contrast (`disabled:bg-[var(--color-white-darker)] disabled:text-[var(--color-gray-dark)]` instead of `opacity-40`).
3. [Responsive] `index.css` (`m-02-scrolled.png`): Reduce `.ns-bar-shell.is-compact` gap/padding at `<=640px` so the floating glassmorphic pill has comfortable breathing room on `390px` phones.

## Measured
- Desktop overflow: `false` (`1440 / 1440`), Mobile overflow: `false` (`390 / 390`)
- Scroll-compact header active on scroll: `true` (desktop & mobile)
- Reduced-motion hidden `h1` count: `0`
- Uncaught `pageErrors`: `0`
- `consoleErrors`: `9` (4 Archive.org PDF preview CORS blocks in local preview + 1 local `404` for Vercel Analytics script)
- Small targets (`< 32px` height): `7` on desktop (`24px–28px` nav/filter pills)

Not scored: live `axe-core` audit (`axe-core` not installed in workspace), throttled 4G LCP/FPS, and real-time feel of motion.
