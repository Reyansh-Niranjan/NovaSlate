# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary:** Indian school learners across Classes 1 through 12 who need structured, accessible textbooks for their specific grade and subject.

**Secondary:** Teachers and tutoring-center educators who browse cross-grade content and download materials for classroom use.

**Tertiary:** Administrators who manage content, user accounts, and platform announcements.

## Product Purpose

NovaSlate is an automated curriculum curation platform. It organizes scattered textbook archives by grade and subject, giving learners direct access without searching across disparate portals. A student should be able to open and read their textbook in seconds on any device, even with low bandwidth.

## Positioning

An end-to-end curriculum delivery chain: automated textbook ingestion → readability grading → curriculum-aligned curation → fast web delivery → optional offline Atlas ESP32 hardware reader.

## Operating Context

- **Implemented & locked in `REWORK`:** Public landing page and Supabase-backed authentication modal (email/password sign-in, account creation with Class 1–12 grade selection, password recovery, and Google OAuth).
- **Planned / reset in `REWORK`:**
  - Authenticated student library browsing a Class 1–12 grade → subject → chapter hierarchy.
  - Cross-grade educator browsing and classroom PDF downloads.
  - Admin panel for managing content, user accounts, and platform announcements.
  - Companion Atlas ESP32 offline reader (MicroSD FAT32) for low-connectivity classrooms and rural areas.

## Capabilities and Constraints

**Currently implemented & locked (`REWORK` branch):**
- Public landing page covering the NovaSlate mission, core values, Atlas hardware overview, FAQ, and final call to action
- Supabase Auth modal (`LoginModal`): Sign In, Create Account (full name + Class 1–12 grade metadata), Forgot Password, and Google OAuth
- Session state listener in `App.tsx` toggling header CTA between `Get Started` and `Dashboard`
- Contact dialog and Vercel Analytics integration

**Planned / to be rebuilt in `REWORK`:**
- Grade-based digital library (Class 1–12) with subject and chapter hierarchy
- In-browser PDF reader with zoom controls and offline download
- External/planned Python ingestion and PDF compression pipeline (separate from this frontend repo)
- Role-based access (Student, Teacher, Admin) and authenticated dashboard
- User profile with grade configuration and onboarding
- Atlas ESP32 companion offline hardware documentation and distribution

**Technical stack:**
- Frontend: React 19 + TypeScript + Tailwind CSS 3 + Vite
- Auth & database: Supabase (`@supabase/supabase-js`, `supabase/`)
- Motion & scrolling: GSAP (`ScrollTrigger`), Lenis, Framer Motion
- Icons: Lucide React
- Deploy target: Vercel (`vercel.json`)
- External / planned infrastructure: Internet Archive (IAS3) zero-egress PDF storage, Python ingestion pipeline, Atlas ESP32 firmware (C++, MicroSD FAT32)

**Creator & Governance:**
- Independent project created and engineered solely by **Reyansh Niranjan**.
- Not affiliated with CPX-SE.

## Brand Commitments

- Product name: **NovaSlate** and monogram icon (`/novaslate_icon.png`).
- Independent, student-first, ad-free, open-access educational infrastructure.

## Evidence on Hand

- Clean `REWORK` frontend branch (`src/`, `supabase/`, `vercel.json`) with locked landing page and Supabase authentication flow.
- Open-source Atlas hardware repository: `https://github.com/Reyansh-Niranjan/Atlas`.
- Open-source NovaSlate repository: `https://github.com/Reyansh-Niranjan/NovaSlate`.
- Solo engineer & creator: Reyansh Niranjan.

## Product Principles

1. **Instant access wins** — A student should go from opening the app to reading their textbook in the fewest possible steps.
2. **Connectivity is not assumed** — Design for mixed connectivity; offline-capable delivery is a real product line, not an afterthought.
3. **Curation over aggregation** — Quality grading and curriculum alignment distinguish this from a raw file dump.
4. **Student-first, educator-supported** — The primary experience serves students; teacher and admin surfaces exist to support that mission.
5. **Automation removes grunt work** — Automated ingestion replaces hours of manual searching across disconnected portals.
6. **Zero distractions** — No ads, social feeds, or noisy promotions competing with study time.

## Accessibility & Inclusion

Mixed-connectivity audience includes students in rural India with limited internet. The companion Atlas ESP32 hardware line addresses fully offline access. Web accessibility standards (keyboard navigation, skip links, screen-reader labels, ARIA dialog/disclosure states, and reduced-motion support) are maintained across active flows.
