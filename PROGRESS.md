# Project Progress

Living checklist. A box is ticked only when the feature has been run and verified.

## Planning
- [x] Repository reviewed (only brand assets present: brand book, colours, fonts, logos, mascots, PPT template)
- [x] CamelCode guidelines identified (palette, Roboto/Montserrat-Arabic/Baloo, logo rules, chevron graphics)
- [x] Architecture finalized (see PROJECT_PLAN.md)

## Foundation
- [x] Next.js 16 + TypeScript + Tailwind v4 set up with brand tokens and fonts
- [x] Application shell (header, logo, logout)
- [x] Database module + idempotent schema (`npm run db:init`)
- [x] Student seed script (`npm run db:seed`)
- [x] Authentication (login, session cookie, logout, stale session)
- [x] Student persistence (project load/save, autosave)
- [x] Progress + session locking
- [x] Dashboard

## Session 1 — Think, Plan & Build the UI
- [x] 1.1 Choose problem (+ Other)
- [x] 1.2 Discuss problem (S1-A)
- [x] 1.3 Final idea (S1-B + fields + auto-fill)
- [x] 2.1 Discuss plan (S1-C)
- [x] 2.2 Final project plan (S1-D + optional structured fields)
- [x] 2.3 Design (preferences, S1-E, S1-F, UI spec)
- [x] 3 Build frontend (S1-G Codex + checklist)

## Session 2 — Make It Full-Stack
- [x] 1 Review technical plan (S2-A)
- [x] 2 Final backend plan (S2-B)
- [x] 3 Implement DB + APIs (S2-C Codex)
- [x] 4 First complete feature checklist
- [x] 5 Remaining features (S2-D) + session checklist

## Session 3 — Test, Improve & Launch
- [x] 1 Self testing checklist
- [x] 2 Peer testing feedback
- [x] 3 Fix prompt (S3-A)
- [x] 4 Final improvement (S3-B, optional)
- [x] 5 Launch (checklist, URL validation, open link)

## Session 4 — Present & Compete
- [x] 1 Presentation preferences (pre-filled)
- [x] 2 Presentation content (auto-generated, editable)
- [x] 3 PPTX generation (branded, QR code, download)
- [x] 4 Practice guide + judge questions
- [x] 5 Final submission + rubric

## Polish
- [x] Responsive (1366 / 820 / 390 px, no horizontal overflow)
- [x] CamelCode design compliance review
- [x] Loading / error / empty states (loading skeleton, route error boundaries, friendly DB/save/clipboard/PPTX errors)
- [x] Resume-after-login behaviour

## Validation
- [x] Full student journey QA (25 checks)
- [x] Second-student isolation QA
- [x] Generated PPTX opened and visually checked
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm run build`

## Deployment preparation
- [x] `.env.example`
- [x] README setup + deployment guide (Neon, seed, Vercel)

## Localization
- [x] Language switcher (app header + login page)
- [x] English translations (messages/en.ts — all UI, course content, validation, PPTX labels)
- [x] Arabic translations (messages/ar.ts — same keys, type-checked)
- [x] RTL layout (html lang/dir, logical utilities, mirrored icons, LTR code/URLs, Arabic brand font)
- [x] Localized prompts (lib/prompts/en + lib/prompts/ar, Arabic-aware parsers)
- [x] Language persistence (qiib_lang cookie: navigation, refresh, logout/login)
- [x] Arabic PPT generation (mirrored layout, RTL text, Montserrat-Arabic, verified in PowerPoint)
- [x] RTL responsive testing (1366 / 820 / 390 px, no horizontal overflow)

## Verification summary (2026-09-25)
- Browser E2E (Playwright + Chrome) against the **production build**: full journey 55/55, error handling 9/9
  (wrong password, stale cookie, session expiry during autosave, clipboard blocked, unauthenticated API,
  database unreachable on login and on pages).
- Second student isolation: B starts at 0%, cannot see A's data, cannot generate A's PPTX, progress independent.
- PPTX: generated through the app and opened/rendered in Microsoft PowerPoint (all 5 styles + max-length stress test).
- axe-core WCAG 2 A/AA + best practice: 0 violations on login, dashboard, session and step pages.
- `npm run lint`, `npm run typecheck`, `npm run build` pass; `npm audit` 0 vulnerabilities.

## Not done here (needs the instructor's accounts)
- Actual Vercel deployment and production Neon database creation (instructions in README.md).

## Log
- 2026-09-26 — Bilingual English/Arabic support. Bilingual E2E (spec §17: EN flow → switch to AR → same project/progress, RTL, Arabic UI/prompts, copy, navigation, refresh, logout/login, back to EN) 39/39; English regression 55/55; errors 7/7; axe 0 violations EN + AR; Arabic PPTX (pure Arabic, mixed, max-length, several styles) rendered in PowerPoint. lint/typecheck/build pass.
- 2026-09-26 — Neon set up: CLI installed and signed in, agent skills (`.claude/skills`) and MCP installed, directory linked to project `plain-star-18785774` / `production` (`.env.local` now holds the Neon `DATABASE_URL`), `neon.ts` created (empty policy) and deployed (no changes). App connects to Neon (read-only check). Neon database has no tables yet — `npm run db:init` + `npm run db:seed` not run.
- 2026-09-25 — Polish: fixed step-rail horizontal overflow, dark-surface badge contrast, header wrapping at tablet width, axe contrast/heading issues; added loading state; current_step now = first unfinished step; image-size override clears npm audit. Final lint/typecheck/build + all E2E suites re-run on production build.
- 2026-09-25 — Automated browser E2E (Playwright + Chrome, local Postgres): full 25-point student journey across all 4 sessions + second-student isolation — 55/55 checks pass, no browser console errors. App-generated PPTX rendered in PowerPoint and verified.
- 2026-09-25 — Foundation: Next.js 16 app, brand tokens/fonts/assets, schema + init/seed (verified idempotent against local Postgres), auth, project persistence, course/progress modules, all prompt generators (S1-A…S4-A), parsers, presentation content/practice, PPTX generator (rendered through PowerPoint in 5 styles incl. max-length stress test). Typecheck + lint pass. Next: run the app end-to-end.
- 2026-09-25 — Repository analysed; brand extracted; CLAUDE.md, PROJECT_PLAN.md, PROGRESS.md created.
