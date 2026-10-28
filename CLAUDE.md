@AGENTS.md

# CLAUDE.md — App Studio by CamelCode

Permanent implementation instructions for this repository. Read this file, `PROJECT_PLAN.md`
and `PROGRESS.md` before making changes.

## What this app is

**App Studio** (by CamelCode) is one platform hosting guided courses:

- **QIIB Advanced** · Banking Challenge (`qiib`, 4 sessions) — the original course: from a banking
  problem to a deployed full-stack project and a competition presentation.
- **ABP** · Build Your Own App (`abp`, 5 workshops) — students build their own small app; Workshop 1
  contains the **App Builder** (idea, pages, layouts, components, colours, UI design images).
  Never call the course "Girls App Studio/Builder" and never expand "ABP".

It does **not** replace ChatGPT or Codex: it asks simple questions, stores the student's decisions,
generates structured prompts, and turns saved data into the next prompt, a final `.pptx`
presentation, and a submission. Admins create accounts and manage enrollments at `/admin`.

## Brand & UI rules (CamelCode)

- **Read the brand sources before any UI work.** The source of truth is
  `New - Brand Guideline CamelCode/` (brand book PDF, `colors/`, `fonts/`, `logo & icons/`,
  mascots, and the lesson PPT template). The extracted design tokens live in
  `app/globals.css` (`@theme`) and `lib/presentation/theme.ts` — use those, never new hex values.
  Exception: ABP colour palettes in `lib/abp/options.ts` are the STUDENT'S app colours (data shown
  only in previews/prompts), never App Studio's own UI colours.
- Palette: navy `#0E1F39` (text/primary shapes), orange `#FCAD0F` / deep orange `#F39B22`
  (primary accent), neutrals sage `#D0DBD3` and cream `#FCF5F0` (large backgrounds),
  secondary accents purple `#91278E`, green `#8DC63F`, lime `#A3E349`, blue `#295AA6`
  (10–30% of a design only). Approved gradients: `#F39B22 → #FCAD0F` and `#0E1F39 → #295AA6`.
- Fonts: **Roboto** (official English), **Montserrat-Arabic** (official Arabic),
  **Baloo Bhaijaan 2** only for playful display numerals. Font files are in `app/fonts/`.
- Logos: use the files in `public/brand/` exactly as supplied. Never recolour, stretch, add
  shadows/effects, rearrange icon/wordmark, or go below 60px wide. Keep clear space around them.
  Do not invent QIIB or CamelCode logos.
- Text on orange must be navy (contrast). Do not communicate status by colour alone —
  always pair with text and/or an icon.
- Prompt cards (`components/PromptCard.tsx`) must stay visually distinct from info cards.

## Engineering rules

- Keep it simple: one Next.js (App Router, TypeScript) app, Tailwind CSS v4, Neon PostgreSQL via
  the `postgres` package with plain SQL. **No** Prisma, Supabase, Redis, ORMs, state libraries,
  microservices or separate backends.
- Do not introduce new dependencies without a clear need (the ABP Codex ZIP uses the in-house
  `lib/zip.ts`, not a zip library). Current runtime deps:
  `next`, `react`, `react-dom`, `postgres`, `pptxgenjs`, `qrcode`. (`@neon/config` and `@neon/env`
  are used only by `neon.ts`, the Neon CLI policy file — not by the app.)
- Neon: this directory is linked to Neon project `plain-star-18785774`, branch `production`
  (`.neon`, git-ignored). `neon env pull` / `neon deploy` refresh `.env.local` with `DATABASE_URL`.
- Database access is server-only (`lib/db.ts` imports `server-only`). Never import DB, auth or
  password code into client components. Never ship passwords or secrets to the client.
- Every server action / route handler must call `requireUser()` / `getCurrentUser()` and scope
  every query by the signed-in `user_id` (and `course_id`). A student must never see another
  student's data. Course pages/actions/routes go through `loadCourseState()` /
  `courseStateForAction()` (active enrollment + step locking). Admin pages use `requireAdmin()`;
  EVERY admin server action calls `getAdminUser()` first.
- Never store or log plaintext passwords (`logging.serverFunctions` is off in `next.config.ts`).
  The admin password comes only from a temporary `ADMIN_PASSWORD` env var (`npm run db:admin`).
- **Prompt templates live only in `lib/prompts/en/*` and `lib/prompts/ar/*`** (one module per
  session/workshop and language, same purpose and output structure). UI code gets them through
  `getPrompts(locale)` / `useI18n().prompts` (QIIB) and `getAbpPrompts(locale)` / `useI18n().abp`
  (ABP); components never contain prompt text.
- Courses are registered only in `lib/courses.ts`. Course structure (steps, fields, validation)
  lives only in `lib/course.ts` (QIIB) and `lib/abp/course.ts` (ABP); step ids are unique across
  courses and must never be renamed (they are stored in `completed_steps`). Locking/progress logic
  lives only in `lib/progress.ts` and is computed per course. Do not scatter lock checks in components.
- QIIB projects stay in `student_projects` (do not migrate or rename QIIB data, cookies or fields);
  other courses use `course_projects` via `lib/course-projects.ts`.
- Presentation content/practice/PPTX code lives in `lib/presentation/`.
- Student data persists in PostgreSQL (`student_projects` / `course_projects` `project_data` JSONB).
  ABP design image bytes live in `abp_design_images` (never in JSONB); uploads are validated from
  their bytes (PNG/JPEG/WebP only, ≤ 3 MB). `localStorage` may only be used for non-critical UI convenience.
- Schema changes are additive and idempotent in `scripts/schema.sql`; never run migrations or
  provisioning against production without explicit authorization (use a Neon branch for testing).
- Show user-friendly errors; log technical details server-side with `console.error`. Never show
  raw database errors to students.
- Reuse components in `components/` when they genuinely simplify; do not abstract one-liners.
- Do not redesign unrelated parts of the repository or modify the brand folder.

## Structured AI imports (ChatGPT → app)

- Any AI answer the app fills forms from must use a deterministic, machine-readable format.
  Prefer **strict JSON** (one object, no prose) over Markdown headings/regex. Never rely only on
  localized headings or regex for a critical structured import.
- JSON **keys are fixed English machine keys in every language**; only the values may be Arabic.
  The Arabic prompt must say so explicitly.
- One canonical schema per import, shared by the prompt, parser, validation, form, persistence and
  downstream prompts. The Final Project Plan (step 2.2) lives in `lib/project-plan.ts`
  (`PLAN_JSON_TEMPLATE` is embedded in both S1-D prompts — never hand-copy the schema into a prompt).
  ABP: idea `lib/abp/idea.ts` (`IDEA_JSON_TEMPLATE`, ABP-1B), pages `lib/abp/pages.ts`
  (`PAGES_JSON_TEMPLATE`, ABP-1D). Shared extraction helpers: `lib/json-import.ts`.
  (ABP-4P in step 4.1 is NOT an import: ChatGPT shows route cards in Markdown with the step 4.2 card labels,
  and the student adds them to the route cards by hand. Emergency help: a quiet "Need help?" link in step 4.2 opens
  ABP-4J, which returns the routes as strict JSON (`API_JSON_TEMPLATE` in `lib/abp/api-plan.ts`) for `importApiPlan`.)
- Import atomically: extract → parse → validate → normalise → only then update form state. A failed
  import must show a specific, friendly error, keep the pasted text, and never change existing data.
- Any change to an import schema must be run against `npm test` and every downstream step that reads
  it (S1-E, S1-G, S2-A, S2-C, the Session 2 review panel, presentation content/PPTX).

## Bilingual rules (English + Arabic)

- **Every student-facing (and admin) feature must support both English and Arabic.** Add every new
  string to BOTH languages: `messages/en.ts`/`ar.ts`, `messages/admin.en.ts`/`admin.ar.ts`,
  `messages/abp.en.ts`/`abp.ar.ts` (TypeScript and `npm test` enforce identical structure). Never hardcode
  interface text in components and never write `locale === "ar" ? ... : ...` for text.
- Server code: `getI18n()` (`lib/i18n/server.ts`). Client code: `useI18n()` -> `{ m, locale, prompts }`.
- Any new prompt needs an English and an Arabic version with the same structure; if its answer is
  pasted back into structured fields, use a JSON contract (see "Structured AI imports"). The older
  heading parsers in `lib/parsers.ts` (S1-B idea, S2-B backend plan, legacy plan text) accept both
  languages' headings.
- The language lives in the `qiib_lang` cookie (never in the database) and never changes student data.
  Never translate or rewrite student-written text; show it with `dir="auto"` so it keeps its own direction.
- RTL: use logical utilities only (`ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s`),
  never `ml-/mr-/pl-/pr-/left-/right-/text-left/text-right`. Mirror directional icons with
  `rtl:-scale-x-100`. Keep code, routes, env names and URLs LTR (`<code>`, `.ltr`, `dir="ltr"`).
- Arabic uses the official CamelCode Arabic font (Montserrat-Arabic). Never flip the logo.
- New PPTX elements must use the deck helpers in `lib/presentation/pptx.ts` (`X()` mirroring,
  `sys()` for system text, `own()` for student text) so Arabic decks stay RTL.

## Course UX rules

- Every step has a clear purpose, a clear action, and a clear saved output.
- Students must never re-type information already saved; later prompts pull it automatically.
- Keep student UX guided: explain where to paste each prompt (same ChatGPT chat vs Codex).
- Completed steps must always be re-openable. Sessions unlock sequentially (configurable in
  `lib/progress.ts`).

## Process rules

- After every meaningful milestone, update `PROGRESS.md`. Only tick a box when the feature
  actually works (verified by running it).
- Keep `PROJECT_PLAN.md` accurate when the architecture changes.
- Before finishing any task run and fix: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Useful commands

```bash
npm run dev          # local dev server
npm run db:init      # create/upgrade tables (safe to re-run, never drops data)
npm run db:seed      # insert/update student accounts (+ "courses") from data/students.json (or example)
ADMIN_PASSWORD=... npm run db:admin   # create the admin once (never resets an existing password)
npm test             # unit tests (node:test via tsx) + server PPTX tests (tests/server, server-only stub)
npm run lint && npm run typecheck && npm run build
```
