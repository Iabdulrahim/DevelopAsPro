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

## Session 1 Step 2.2 Auto-Fill (2026-09-27)
- [x] Reproduced Auto-Fill issue (old parser vs realistic ChatGPT answers: 0 pages / 0 tables / 0 APIs)
- [x] Identified root cause (see note below)
- [x] Reviewed Step 2.2 prompt/output contract
- [x] Implemented deterministic response structure (S1-D returns ONE strict JSON object, EN + AR)
- [x] Added JSON parsing (fences, text around the JSON, BOM/zero-width chars, raw line breaks, trailing commas)
- [x] Added schema validation (required sections/fields, exactly 3 features, 3–4 pages, HTTP methods)
- [x] Added normalization (missing optional lists → [], string lists → arrays, method upper-cased)
- [x] Added project-plan field mapping (one canonical `ProjectPlan` = prompt schema = form state = saved JSONB)
- [x] Added 3-page support
- [x] Added optional 4-page support (add/remove page 4)
- [x] Added dynamic database tables (add/remove)
- [x] Added dynamic APIs (GET/POST/PUT/PATCH/DELETE, routes like `/api/transactions/[id]` kept exactly)
- [x] Added Arabic content support (English keys, Arabic values)
- [x] Added English content support
- [x] Added code-fence handling
- [x] Added graceful parse errors (not found / cut off / older format / listed missing fields; pasted text kept)
- [x] Protected existing data from failed imports (atomic; replacing an existing plan asks first)
- [x] Tested persistence (save, navigate away, refresh, logout/login — EN + AR)
- [x] Tested downstream prompts (S1-E, S1-G, S2-A, S2-B, S2-C, S2-D, Session 2 review, presentation content + PPTX — EN + AR)
- [x] Build/lint/type checks pass; `npm test` 27/27

**Root cause.** Two sides were fragile and did not match. (1) The S1-D prompt gave ChatGPT a
Markdown skeleton with empty labels, so real answers varied: bold labels, values on the next line,
numbered headings (`## 4. Data Needed`), Markdown tables for APIs, Arabic ordinal page headings
(«الصفحة الأولى»), or no `#` at all when the rendered answer was selected and copied. (2) The
parser (`structurePlan` in `lib/parsers.ts`) only understood the exact skeleton: `label: value` on
one line, `#` headings with exact text, numeric page headings, `Method:`/`Route:` pairs. Against a
typical ChatGPT answer it found 0 pages, 0 tables, 0 APIs and no data. On top of that the
"Auto-fill" button sat in a collapsed optional panel, only filled 4 summary textareas (never name,
purpose, features, page details, development plan or scope rules), and wrote `""` over existing
fields when parsing failed.

**Fix.** S1-D now asks for one strict JSON object whose schema (`PLAN_JSON_TEMPLATE`) comes from the
canonical module `lib/project-plan.ts`; keys stay English in both languages. The importer extracts,
parses, validates and normalises atomically; the new editable plan form (`components/steps/ProjectPlanStep.tsx`)
is filled from it and saved as `structuredPlan`. Downstream prompts render the plan via `planText(d)`;
Session 2 review and the presentation read `getPlan(d)`. Older saved Markdown plans (`projectPlan`) still
work everywhere; pasting Markdown into the importer is recognised and the student is told to re-copy the
prompt (no fragile Markdown→form parser was kept).

## Student Accounts (2026-09-27)
- [x] Added 21 course accounts (17 students + camelcode1–4) to `data/students.json` (git-ignored; username = password, lowercase)
- [x] Added/updated seed data — existing `npm run db:seed` upsert, no new account system
- [x] Seeded the production Neon database: 21 created, 0 updated (24 users total); all 21 passwords and display names verified read-only
- [x] Preserved existing student projects (production users/projects compared before and after: unchanged; test branch: a pre-existing `noor` project survived seeding, re-seeding = 0 created / 21 updated, no duplicates)
- [x] Verified account isolation (camelcode1–4 are four separate records; each account sees and stores only its own data)
- [x] Tested representative logins on the production build against the test branch: noor, abdulrahman1, mohammed, camelcode1, camelcode4 (login, own session, blank project for new accounts, existing data kept, logout, login again restores progress, wrong password rejected) — 47/47

## Deployment (2026-09-27)
- [x] Production Neon database (`plain-star-18785774` / `production`): tables created, 24 accounts
- [x] Vercel project `develop-as-pro` (team "Abdulrahim's projects"), connected to GitHub `Iabdulrahim/DevelopAsPro` (pushes to `main` deploy to production)
- [x] `DATABASE_URL` set as a Secret for the Production environment only (preview deployments have no database access)
- [x] `.vercelignore` keeps `data/students.json`, `.env*` and the brand-source folder out of CLI uploads
- [x] Live at https://develop-as-pro.vercel.app — verified: public, login/wrong password, database save → logout → login restores, Arabic RTL, step 2.2 loads, PPTX API refuses anonymous requests, `/data/students.json` not served
- [ ] Live PPTX download not yet checked on Vercel (needs an account that has reached Session 4)

## App Studio — multi-course platform (2026-10-23)

Verified on the dev server against a Neon branch copy of production (`app-studio-dev-test`,
`br-fancy-heart-b2tvwtqb`); production itself was not changed.

### Platform
- [x] Renamed to **App Studio by CamelCode** (login, header, footer, titles); QIIB course branding kept inside QIIB
- [x] Course registry (`lib/courses.ts`): QIIB Advanced (4 sessions, 22 unchanged steps) + ABP (5 workshops, 27 steps)
- [x] Course-aware routes `/courses/[course]/session/[n]/[step]`; old `/session/...` links redirect (307)
- [x] Roles (student/admin), account activation, enrollments; landing: admin → /admin, one course → course, several/none → My Courses
- [x] Unassigned course by URL → denied (redirect to My Courses with a notice)
- [x] Per-course progress/locking and storage (QIIB `student_projects` untouched, ABP `course_projects`)
- [x] Additive idempotent migration: branch copy before/after — QIIB project data hash identical, 30 sessions kept, 27 existing students enrolled in QIIB, second run changes nothing
- [x] Admin provisioning script (`npm run db:admin`, password only from a temporary env var, scrypt hash, never resets an existing admin unless `--reset-password`)

### Admin
- [x] Dashboard: totals, QIIB + ABP cards with enrolled/started/submitted/average progress
- [x] Add Students (bulk rows, add/remove row, per-row errors, all-or-nothing, duplicate detection)
- [x] Enrol an existing account in another course; remove (confirmation, data kept) / enrol again
- [x] Student list + search, student detail with per-course progress and ABP design thumbnails
- [x] Password reset (new password only; old sessions signed out); deactivate (confirmation) / activate
- [x] Read-only course content view; every admin action re-checks the admin role on the server

### ABP — Build Your Own App
- [x] Workshop 1 App Builder: idea cards + custom idea, ChatGPT discussion, strict-JSON idea import, 1–3 page plan (JSON import + editable cards), layout templates with wireframe previews, component picker, palettes/colour pickers/typography/corners/style with live preview, per-page UI image prompts (page 2+ reference approved page 1), upload → preview → approve/replace, needs-review flag after design changes
- [x] Workshop 2: design review, frontend basics, Codex frontend prompt, Codex package ZIP, checklist, improvement prompt
- [x] Workshop 3: data identification prompt, schema builder (types, PK, required, validation incl. reserved words), relationships + SVG diagram, SQL + Codex prompt, checklist
- [x] Workshop 4: data-flow explainer, API planner (CRUD suggestions, validation), backend + connect prompts, main feature, verification + feature status
- [x] Workshop 4 API routes: ABP-4P ChatGPT prompt in 4.1 shows the routes as Markdown cards with the same labels as the 4.2 route card (no JSON); route card simplified (no "feature" field, no PATCH — saved PATCH reads as PUT), colour-coded methods (GET green, POST orange, PUT blue, DELETE red), choosing a table fills in the route; quiet "Need help?" link in 4.2 (emergency, for the teacher): ABP-4J JSON prompt + Auto-Fill creates all route cards
- [x] Workshop 5: self-test, test & improve prompt, Vercel deployment + URL validation, editable ABP presentation (.pptx with approved designs, no QIIB branding), final submission
- [x] Project Blueprint page + .md / .json / Codex package .zip (only approved designs included)
- [x] Private design images: owner/admin only, type checked from bytes (SVG rejected), ≤ 3 MB
- [x] English + Arabic for all ABP and admin text (typed parity test), Arabic prompts, RTL

### Verification
- [x] `npm run lint`, `npm run typecheck`, `npm test` (83 tests: 27 QIIB plan + 21 platform + 33 ABP + 2 PPTX), `npm run build`
- [x] Browser E2E (Edge, 57/57): admin scenario, ABP student full journey incl. re-login restore, two-course student, authorization, legacy QIIB student (existing data, old links, locking), Arabic/RTL
- [x] No horizontal overflow at 390 px on student and admin pages (EN + AR)

### Still to do (needs your action)
- [ ] Production: back up, run `npm run db:init`, then `ADMIN_PASSWORD=… npm run db:admin` against the production `DATABASE_URL` — **before** this code is deployed (pushes to `main` deploy automatically)
- [ ] Deploy this branch to Vercel and smoke-test on the live URL
- [ ] Delete the Neon test branch `app-studio-dev-test` when no longer needed (it holds a copy of production data + test accounts)
- [ ] Live QIIB PPTX download on Vercel (unchanged generator; covered by automated generation tests only)

## Log
- 2026-10-23 — App Studio: multi-course platform (QIIB Advanced + ABP), admin dashboard, ABP five workshops with App Builder, Project Blueprint + Codex package, ABP presentation. Migration rehearsed on Neon branch `app-studio-dev-test` (QIIB data unchanged). lint/typecheck/build pass; `npm test` 83/83; browser E2E 57/57.
- 2026-09-27 — Step 2.2 Auto-Fill rebuilt on a strict-JSON contract (see section above). Verified on the production build against a temporary schema-only Neon branch (`e2e-plan-import`, expires 2026-09-28): browser E2E 91/91 (EN + AR import, errors, edits, persistence, legacy student) and downstream 73/73 (S1-G, S2-A…S2-D, Session 2 review, presentation + PPTX), no console errors, no horizontal overflow at 1366/390 px (LTR + RTL). `npm test` 27/27; lint, typecheck, build pass.
- 2026-09-26 — Bilingual English/Arabic support. Bilingual E2E (spec §17: EN flow → switch to AR → same project/progress, RTL, Arabic UI/prompts, copy, navigation, refresh, logout/login, back to EN) 39/39; English regression 55/55; errors 7/7; axe 0 violations EN + AR; Arabic PPTX (pure Arabic, mixed, max-length, several styles) rendered in PowerPoint. lint/typecheck/build pass.
- 2026-09-26 — Neon set up: CLI installed and signed in, agent skills (`.claude/skills`) and MCP installed, directory linked to project `plain-star-18785774` / `production` (`.env.local` now holds the Neon `DATABASE_URL`), `neon.ts` created (empty policy) and deployed (no changes). App connects to Neon (read-only check). Neon database has no tables yet — `npm run db:init` + `npm run db:seed` not run.
- 2026-09-25 — Polish: fixed step-rail horizontal overflow, dark-surface badge contrast, header wrapping at tablet width, axe contrast/heading issues; added loading state; current_step now = first unfinished step; image-size override clears npm audit. Final lint/typecheck/build + all E2E suites re-run on production build.
- 2026-09-25 — Automated browser E2E (Playwright + Chrome, local Postgres): full 25-point student journey across all 4 sessions + second-student isolation — 55/55 checks pass, no browser console errors. App-generated PPTX rendered in PowerPoint and verified.
- 2026-09-25 — Foundation: Next.js 16 app, brand tokens/fonts/assets, schema + init/seed (verified idempotent against local Postgres), auth, project persistence, course/progress modules, all prompt generators (S1-A…S4-A), parsers, presentation content/practice, PPTX generator (rendered through PowerPoint in 5 styles incl. max-length stress test). Typecheck + lint pass. Next: run the app end-to-end.
- 2026-09-25 — Repository analysed; brand extracted; CLAUDE.md, PROJECT_PLAN.md, PROGRESS.md created.
