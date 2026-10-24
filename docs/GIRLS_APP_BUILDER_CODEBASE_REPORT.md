# Girls App Builder — Codebase Analysis Report

**Repository:** `DevelopAsPro` (package name `qiib-ai-banking-companion`, v1.0.0)
**Analysed on:** 2026-10-23, branch `update1` (clean; latest commit `01a1ba9`)
**Purpose:** a self-contained description of the existing CamelCode course companion, written so an AI
assistant can plan a new **Girls App Builder** feature (part of *Girls App Studio*) without opening the repository.

> **How to read this report**
> - **Confirmed** = read directly in the source code (file paths and line numbers are given).
> - **Inference** = my interpretation of the code. These are labelled *(inference)*.
> - **Suggestion** = a possible future change, not something that exists. These appear only in §12 and §15 and are labelled.
> - No secrets, connection strings, passwords or student data are included. Environment variables are named, never valued.

---

## 1. Executive Summary

The repository is **one Next.js 16 (App Router, TypeScript, React 19, Tailwind CSS v4) application** backed by
**Neon PostgreSQL** (plain SQL through the `postgres` package). It is a **course companion for exactly one course**:
the *CamelCode × QIIB Coding Club, Advanced Level — "QIIB AI Banking Challenge"*, made of **4 sessions / 22 steps**.

The app is a **prompt-workflow tool, not an AI client**. It never calls an AI API. For each step it:

1. asks simple questions (radio cards, text fields, checklists) and saves the answers;
2. generates a structured prompt from everything already saved (pure functions, English + Arabic);
3. tells the student where to paste it (a new ChatGPT chat, the same ChatGPT chat, or Codex);
4. brings the student back to paste ChatGPT's answer, which is stored (and, for two steps, parsed into form fields);
5. feeds saved data into every later prompt, a generated `.pptx` presentation and a final submission.

Key architectural facts relevant to Girls App Builder:

| Fact | Where | Consequence |
|---|---|---|
| All course structure is one global `STEPS` array with `SessionNumber = 1 \| 2 \| 3 \| 4` | `lib/course.ts:12`, `:92-283` | There is **no concept of multiple courses**. |
| One project row per student (`user_id UNIQUE`) | `scripts/schema.sql:22-34` | A student cannot hold two course projects without a schema change. |
| All answers live in one JSONB object, merged by top-level key | `lib/project.ts:62-77` | New features can add keys without migrations, but every key must be declared in `FIELD_SPECS`. |
| Routes are `/session/[1-4]/[slug]` with no course segment | `app/(course)/session/[session]/[step]/page.tsx` | A second course needs its own routing. |
| The best model to copy is the **Final Project Plan strict-JSON import** (step 2.2) | `lib/project-plan.ts`, `components/steps/ProjectPlanStep.tsx` | One canonical schema shared by prompt, parser, validation, form, storage and downstream prompts. |
| The closest thing to a UI/UX builder is step 2.3 "Design Your Application" | `components/steps/session1.tsx:199-293` | Radio choices + free-text colours → S1-E prompt → pasted free-text UI spec. No layouts/components/typography pickers. |
| **No file/image upload, no object storage, no image display of student content** | (searched whole codebase) | Uploading and approving UI design images is entirely new infrastructure. |
| Everything is bilingual (EN/AR, RTL) with type-enforced message parity | `messages/en.ts`, `messages/ar.ts:11` | Any new feature must ship both languages. |

The well-separated, reusable layers are: **auth/session**, **DB client**, **i18n**, **UI primitives**
(`PromptCard`, `FormField`, `InfoCard/HowTo`, `Checklist`, `CopyButton`, `StatusBadge`, `ProgressBar`, `ui.ts`),
the **strict-JSON import pattern**, and the **autosave step-shell pattern**. The tightly coupled layers are:
**course definition, progress/locking, the step registry, `saveStepAction`, `StepShell`, the prompt set,
the message catalogue's `course`/`s1..s4` sections, and the presentation generator** — all hard-wired to the QIIB banking course.

---

## 2. Technology Stack

All confirmed from `package.json`, `next.config.ts`, `tsconfig.json` and source.

| Layer | Technology | Notes |
|---|---|---|
| Framework | **Next.js 16.3.6** (App Router) | `AGENTS.md` warns this version has breaking changes vs. older Next.js; its docs are bundled at `node_modules/next/dist/docs/`. Uses Next 16 global helpers `PageProps<"/route">` / `LayoutProps<"/">`. No `middleware`/`proxy` file exists. |
| UI | **React 19.2.8**, client + server components | No state library; React context only (`I18nProvider`, `StepContext`). |
| Language | **TypeScript 5**, `strict: true`, path alias `@/*` → repo root | `tsconfig.json` |
| Styling | **Tailwind CSS v4** via `@tailwindcss/postcss`; design tokens in `app/globals.css` `@theme` | Logical (RTL-safe) utilities only. |
| Database | **Neon PostgreSQL** via **`postgres` 3.4.9** (postgres.js), tagged-template SQL | No ORM. `prepare: false` for Neon's pooled endpoint (`lib/db.ts:39`). |
| Auth | Custom: scrypt password hashes (`node:crypto`) + opaque random session tokens in `auth_sessions` | No external auth provider. |
| Documents | **`pptxgenjs` 4.0.1** (PowerPoint), **`qrcode` 1.5.4** (QR in slides) | Both listed in `serverExternalPackages` (`next.config.ts:5`). |
| Fonts | Local TTFs via `next/font/local`: Roboto (EN), Montserrat-Arabic (AR), Baloo Bhaijaan 2 (display numerals) | `app/layout.tsx:10-38`, files in `app/fonts/`. |
| Testing | Node's built-in `node:test` run through **`tsx`** | `npm test` → `tsx --test tests/*.test.ts`. |
| Lint | ESLint 9 + `eslint-config-next` (core-web-vitals + typescript) | `eslint.config.mjs` |
| Neon tooling | `@neon/config`, `@neon/env` (only for `neon.ts`, the Neon CLI policy file — not used by the app) | `neon.ts` is an empty `defineConfig({})`. |
| Hosting | **Vercel** (Next.js preset) | See §13 "Deployment". |

**Runtime dependencies (complete list):** `next`, `react`, `react-dom`, `postgres`, `pptxgenjs`, `qrcode`, plus `@neon/config`, `@neon/env`.
`CLAUDE.md` forbids adding dependencies "without a clear need" and explicitly forbids Prisma, Supabase, Redis, ORMs, state libraries, microservices and separate backends.

**Environment variables (names only):**

| Name | Required | Used in |
|---|---|---|
| `DATABASE_URL` | yes | `lib/db.ts:32`, `scripts/env.ts` |
| `COURSE_LOCK_MODE` | no (`sequential` default, `session`, `open`) | `lib/progress.ts:19-22` |
| `NODE_ENV` | (framework) | cookie `secure` flag in `lib/auth.ts:47`, `app/locale-actions.ts` |

---

## 3. Project Structure and File Map

### 3.1 Compact folder tree (git-tracked, excluding fonts/images detail)

```
DevelopAsPro/
├── AGENTS.md, CLAUDE.md            # mandatory agent/dev instructions (see §13.6)
├── PROJECT_PLAN.md, PROGRESS.md    # architecture doc + living verification checklist
├── README.md, HOW_TO_RUN.md        # setup, seeding, deploy, instructor SQL
├── package.json, next.config.ts, tsconfig.json, eslint.config.mjs, postcss.config.mjs, neon.ts
├── .env.example                    # DATABASE_URL template, optional COURSE_LOCK_MODE
├── .vercelignore                   # keeps secrets, student list, brand folder, tests out of CLI uploads
├── app/
│   ├── layout.tsx                  # <html lang dir>, fonts, I18nProvider
│   ├── page.tsx                    # "/" → redirect to /dashboard or /login
│   ├── globals.css                 # CamelCode tokens (@theme), RTL rules, gradients
│   ├── locale-actions.ts           # setLocaleAction (language cookie)
│   ├── login/{page,login-form,actions}.tsx|ts
│   ├── (course)/                   # route group: everything behind login
│   │   ├── layout.tsx              # requireUser() + AppShell
│   │   ├── actions.ts              # saveStepAction, submitProjectAction, logoutAction
│   │   ├── dashboard/page.tsx
│   │   ├── session/[session]/page.tsx          # session overview
│   │   ├── session/[session]/[step]/page.tsx   # step page → StepShell
│   │   └── error.tsx, loading.tsx
│   ├── api/presentation/route.ts   # GET → .pptx download
│   ├── error.tsx, global-error.tsx, not-found.tsx, icon.png, fonts/
├── components/
│   ├── AppShell, ProgressBar, SessionCard, StatusBadge, StepRail          # layout/progress
│   ├── PromptCard, CopyButton, Checklist, FormField, InfoCard(+HowTo)     # step building blocks
│   ├── ProjectSummaryCard, Rubric, Rich, LanguageSwitcher, I18nProvider, icons, ui.ts
│   └── steps/
│       ├── StepShell.tsx           # step frame: autosave, Save, Save & Continue, sticky bar
│       ├── StepContext.tsx         # useStep() context
│       ├── registry.tsx            # stepId → component
│       ├── session1..4.tsx         # one component per step
│       └── ProjectPlanStep.tsx     # step 2.2 strict-JSON import + editable plan form
├── lib/
│   ├── db.ts, auth.ts, password.ts           # server-only infrastructure
│   ├── project.ts, course-state.ts           # server-only persistence / page loader
│   ├── project-data.ts                       # ProjectData type + FIELD_SPECS + sanitizePatch (pure)
│   ├── course.ts                             # sessions/steps/options/checklists/completion rules (pure)
│   ├── progress.ts                           # locking + progress % (pure)
│   ├── project-plan.ts                       # canonical Final Project Plan schema + JSON importer (pure)
│   ├── parsers.ts                            # heading parsers (S1-B idea, S2-B backend plan, legacy plan)
│   ├── validation.ts                         # live URL validation
│   ├── i18n/{config,messages,server}.ts
│   ├── prompts/{index,shared}.ts + en/{common,session1..4}.ts + ar/{common,session1..4}.ts
│   └── presentation/{types,content,practice,pptx,theme}.ts
├── messages/en.ts, messages/ar.ts  # ALL interface text + course content (typed parity)
├── scripts/schema.sql, init-db.ts, seed-students.ts, env.ts
├── tests/project-plan.test.ts + fixtures/plan-{en,ar}.json
├── data/students.example.json      # (data/students.json exists locally, git-ignored — real accounts)
├── public/brand/                   # logo, icon, wordmark, chevrons, 4 mascot PNGs (web UI)
├── assets/ppt/                     # brand images embedded in generated slides
└── New - Brand Guideline CamelCode/  # brand source of truth (PDF book, colours, fonts, logos, mascots, PPT template) — do not modify
```

### 3.2 Responsibility map (approximate source size in lines)

| Area | Files | Lines | Pure / server-only / client |
|---|---|---|---|
| Course definition | `lib/course.ts` | 325 | pure |
| Progress & locks | `lib/progress.ts` | 89 | pure |
| Data shape & sanitising | `lib/project-data.ts` | 136 | pure |
| Persistence | `lib/project.ts`, `lib/course-state.ts`, `lib/db.ts` | 97 + 12 + 47 | `server-only` |
| Auth | `lib/auth.ts`, `lib/password.ts` | 85 + 29 | `server-only` (auth) |
| Plan schema/import | `lib/project-plan.ts` | 493 | pure |
| Legacy parsers | `lib/parsers.ts` | 197 | pure |
| Prompts | `lib/prompts/**` | ~1,750 (EN + AR) | pure |
| Presentation | `lib/presentation/**` | ~860 | pure except `pptx.ts` (reads files, server) |
| Messages | `messages/en.ts`, `messages/ar.ts` | 1,059 + 1,028 | pure |
| Step UI | `components/steps/**` | ~2,100 | client |
| Shared UI | `components/*.tsx` | ~1,000 | mixed |

---

## 4. Current Pages and Routes

| Route | File | Auth | Purpose |
|---|---|---|---|
| `/` | `app/page.tsx` | checks session | Redirects to `/dashboard` (signed in) or `/login`. |
| `/login` | `app/login/page.tsx`, `login-form.tsx`, `actions.ts` | public | Username/password form (`useActionState`). No sign-up, no password reset. Language switcher on page. |
| `/dashboard` | `app/(course)/dashboard/page.tsx` | required | Hero with overall progress, "Start Session 1"/"Continue" to the first unfinished step, learning-flow chips, 4 `SessionCard`s, `ProjectSummaryCard`. |
| `/session/[session]` | `app/(course)/session/[session]/page.tsx` | required | Session overview: goal, flow chips, step list with status, outcomes, lock notice, Session-complete banner (`?complete=1`), rubric on Session 4. `notFound()` unless session ∈ 1–4. |
| `/session/[session]/[step]` | `app/(course)/session/[session]/[step]/page.tsx` | required | A step page. Locked steps render a lock screen with a link to the current step; otherwise renders `<StepShell>`. |
| `GET /api/presentation` | `app/api/presentation/route.ts` | required (401 JSON otherwise) | Builds and streams the student's `.pptx` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`). 403 if step `s4-generate-pptx` is locked. |

**Server actions** (all return localized messages):

| Action | File | Purpose |
|---|---|---|
| `loginAction` | `app/login/actions.ts:10` | Validates credentials, creates session, redirects. |
| `saveStepAction` | `app/(course)/actions.ts:24-72` | Autosave / Save / Save & Continue for any step. |
| `submitProjectAction` | `app/(course)/actions.ts:74-88` | Final submission (hard-coded to step `s4-submit`). |
| `logoutAction` | `app/(course)/actions.ts:90-93` | Deletes session row + cookie. |
| `setLocaleAction` | `app/locale-actions.ts:7` | Sets the `qiib_lang` cookie. |

**Navigation:** `AppShell` header (logo → dashboard, "Dashboard" link, student name, language switch, logout) → breadcrumbs (Dashboard / Session N / Step) → `StepRail` (horizontal per-session step pills) → sticky bottom bar (Back, save status, Save, Save & Continue). There is no sidebar or global course menu.

**Error/loading surfaces:** `app/(course)/error.tsx`, `app/(course)/loading.tsx`, `app/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`.

---

## 5. Current Student Journey

### 5.1 End-to-end flow (confirmed)

```
Instructor seeds accounts (npm run db:seed) ─► Student opens site ─► /login
  ─► loginAction → lib/auth.login(): scrypt verify, random token, SHA-256 stored in auth_sessions, httpOnly cookie "qiib_session" (30 days)
  ─► /dashboard  (loadCourseState(): requireUser → getProject (auto-creates the single row) → computeProgress)
  ─► "Start Session 1" → /session/1/choose-problem
  ─► each step: StepShell (autosave ~1.2 s, Save, Save & Continue → validation → mark complete → next step)
  ─► finishing a session's last step → /session/N?complete=1 (celebration + "Start Session N+1")
  ─► Session 4: presentation prefs → editable slide content → GET /api/presentation (.pptx) → practice → Submit
  ─► log out / log in on any device → everything restored from PostgreSQL
```

### 5.2 Answers to the specific workflow questions

| # | Question | Confirmed answer | Responsible code |
|---|---|---|---|
| 1 | How students start a new project | There is **no "new project" action**. The single project row is created implicitly on first page load (`INSERT … ON CONFLICT (user_id) DO NOTHING`). The dashboard button leads to the first unfinished step. There is no reset, rename or second project. | `lib/project.ts:42-49` (`getProject`), `app/(course)/dashboard/page.tsx:57-66` |
| 2 | How they choose/define an idea | Step **1.1** chooses one of 8 preset banking problems or "Other" (≥10 chars). Step **1.2** copies prompt S1-A into a *new* ChatGPT chat to discuss. Step **1.3** copies S1-B into the *same* chat; ChatGPT returns a fixed heading structure; the student pastes it and **Auto-fill** fills 8 fields, which remain editable. | `lib/course.ts:20-30, 94-116`; `components/steps/session1.tsx:21-172`; `lib/parsers.ts:41-68` (`parseIdea`) |
| 3 | How the site guides development | Each step page shows session name, step label, title, summary and **"Output:"** (what will be saved), then the step body: `HowTo` numbered instructions, `PromptCard`s with paste destination, form fields/checklists. Completion rules either **block** or **warn** ("Continue anyway?"). | `components/steps/StepShell.tsx:192-317`; `lib/course.ts:67-90` |
| 4 | How workshops/steps are organised | 4 sessions (= workshops) × steps, defined once in `STEPS` (id, session, slug, label like "2.2", allowed fields, `check`). Text for titles/summaries/outputs is in `messages/*.ts → course.steps[stepId]`. Sessions unlock sequentially. | `lib/course.ts:92-283`; `messages/en.ts:260-420`; `lib/progress.ts` |
| 5 | How prompts are generated | Pure functions `promptS1A(data) … promptS4A(data)` in `lib/prompts/{en,ar}/sessionN.ts`, collected into a `PromptSet` by `getPrompts(locale)`. Components call `useI18n().prompts.S1E(data)` with **saved data merged with the step's unsaved values**, so previews update live. | `lib/prompts/index.ts:21-82`; `components/steps/StepShell.tsx:159`; §8 |
| 6 | How answers are submitted/saved/updated | `StepShell` keeps the step's values in state; any change → status "dirty" → debounced autosave (1200 ms) → `saveStepAction({stepId, values, complete:false})`. "Save & Continue" sends `complete:true`; the server runs the step's `check`; on a blocking error the values are still saved as a draft. Unsaved changes trigger a `beforeunload` warning. | `StepShell.tsx:39, 67-157`; `app/(course)/actions.ts:24-72` |
| 7 | How information moves between steps | Everything is one `project_data` JSONB object. Each step page receives the **whole** saved object (`savedData`) and later steps read earlier keys (e.g. S1-G uses idea + `structuredPlan` + `uiSpec`). Students never re-type: prompts, summary cards, Session 2 review blocks and the presentation all read the same object. | `StepShell.tsx:47-51, 159`; `lib/prompts/en/common.ts` |
| 8 | How progress is saved/restored | `completed_steps` JSONB `{stepId: ISO timestamp}`; `computeProgress()` derives %, current step, session status and accessibility. `current_session`/`current_step` columns are written on every save but only as a mirror (the UI recomputes). Restoration is simply re-reading the row. | `lib/progress.ts:48-89`; `lib/project.ts:62-77`; `actions.ts:52-60` |
| 9 | Existing plans / blueprints / Codex instructions? | **Yes.** Step 2.2 produces a structured **Final Project Plan** (pages, data, DB tables, APIs, dev order, scope rules). Step 2.3 produces a free-text **UI Design Specification**. Codex prompts S1-G (frontend), S2-C (DB + APIs), S2-D (remaining features), S3-A (fixes), S3-B (improvement) are assembled from saved data. These are **copy-to-clipboard prompts**, not downloadable exports. | `lib/project-plan.ts`; `lib/prompts/en/session1.ts:293-358`; `session2.ts`; `session3.ts` |
| 10 | Can workflows support multiple courses? | **No, not as built.** One global step list, `SessionNumber` fixed to 1–4, one project per user, routes without a course segment, messages with a single `course` section, banking-specific prompts. The *patterns* are reusable; the *instances* are not. | see §6.3 |

### 5.3 Step-by-step map of the whole course

| Session | Label · slug | Saved keys | Prompt (tool) | Completion rule (`lib/course.ts`) |
|---|---|---|---|---|
| 1 Think, Plan & Build the UI | 1.1 `choose-problem` | `problemChoice`, `customProblem` | — | blocking: choice (and ≥10 chars if Other) |
| | 1.2 `discuss-problem` | — | **S1-A** (ChatGPT, new chat) | none |
| | 1.3 `final-idea` | `bankingProblem`, `targetUser`, `solution`, `feature1-3`, `whyUseful`, `projectName` | **S1-B** (same chat) + paste → Auto-fill | blocking: all 8 fields |
| | 2.1 `discuss-plan` | — | **S1-C** (same chat) | none |
| | 2.2 `project-plan` | `structuredPlan` (object), legacy `projectPlan` | **S1-D** (strict JSON) | blocking: `planIssues()` empty |
| | 2.3 `design` | `designStyle(+Custom)`, `designTheme`, `designColors`, `designCardStyle`, `designDashboardPriority`, `designSpecialRequest`, `uiSpec` | **S1-E**, then **S1-F** | blocking: style/theme/card style + `uiSpec` ≥80 chars |
| | 3 `build-frontend` | `frontendChecklist` | **S1-G** (Codex) | warning: checklist |
| 2 Make It Full-Stack | 1 `review-plan` | `backendNotes` | **S2-A** | none |
| | 2 `backend-plan` | `backendPlan` (pasted text) | **S2-B** | blocking: ≥80 chars |
| | 3 `implement-backend` | `backendBuildChecklist` | **S2-C** (Codex) | warning |
| | 4 `first-feature` | `firstFeature` (1–3), `firstFeatureChecklist` | — | blocking choice + warning |
| | 5 `remaining-features` | `session2Checklist` | **S2-D** (Codex) | warning |
| 3 Test, Improve & Launch | 1 `self-test` | `selfTest`, `selfTestNotes` | — | blocking: all items or a note |
| | 2 `peer-test` | `peerBug`, `peerConfusing`, `peerImprovement` (≤300) | — | blocking: all 3 |
| | 3 `fix` | `fixChecklist` | **S3-A** (Codex) | warning |
| | 4 `final-improvement` | `finalImprovement`, `finalImprovementStatus` | **S3-B** (Codex) | skip allowed |
| | 5 `launch` | `deployChecklist`, `vercelUrl`, `launchChecklist` | — | blocking: valid URL (also copied to `final_project_url`) |
| 4 Present & Compete | 1 `presentation-preferences` | `presStudentName`, `presProjectName`, `presTagline`, `presStyle`, `presHighlight`, `presTechLevel` | — | blocking: required fields (pre-filled from saved data) |
| | 2 `presentation-content` | `presContent` (JSON), `presContentLang` | — | none |
| | 3 `generate-pptx` | (server writes `presentationGeneratedAt`) | — | blocking: PPTX generated once |
| | 4 `practice` | `practiceChecklist` | **S4-A** (ChatGPT judge rehearsal) | warning |
| | 5 `submit` | `submitted_at` column | — | own Submit button (`NO_CONTINUE`) |

---

## 6. Existing Courses and Workshop Architecture

### 6.1 Course model (confirmed)

```ts
// lib/course.ts:12, 70-77
export type SessionNumber = 1 | 2 | 3 | 4;
export type StepDef = {
  id: string;               // e.g. "s1-project-plan" — key into messages, registry, completed_steps
  session: SessionNumber;
  slug: string;             // URL segment
  label: string;            // display number, e.g. "2.2"
  fields: readonly FieldKey[];                       // the ONLY keys this step may write
  check?: (d: ProjectData, m: Messages) => StepCheck; // { blocking } | { warning } | null
};
export const STEPS: StepDef[] = [ /* 22 entries, lib/course.ts:92-283 */ ];
```

Helpers: `stepsForSession`, `getStepById`, `getStepBySlug`, `stepHref` (`/session/${session}/${slug}`), `adjacentSteps` (global order — next/prev across sessions), `stepText` (messages lookup), `chosenProblemText` (banking presets), `checklistItems` (labels from messages). Option-id lists: `BANKING_PROBLEMS`, `DESIGN_STYLES`, `DESIGN_THEMES`, `CARD_STYLES`, `CHECKLISTS`, `RUBRIC` (`lib/course.ts:20-61`). Stored option values are language-neutral ids; labels come from messages.

### 6.2 Progress and locking (confirmed, `lib/progress.ts`)

- `computeProgress(completed, mode)` (lines 48-89) walks the global `STEPS` order.
- `sequential` (default): a step is accessible if completed, or if it is at/before the first incomplete step. `session`: free inside an unlocked session. `open`: everything open. **Completed steps are always accessible.**
- A session is "unlocked" if any of its steps is accessible; status = completed / in-progress / not-started / locked.
- Lock checks are enforced on the server in `saveStepAction` (`actions.ts:40`), `submitProjectAction` (`:81`) and the PPTX route (`route.ts:24`), and in the UI by the step page (`[step]/page.tsx:31-47`).

### 6.3 Hard-coded assumptions that prevent a second course (confirmed)

| Assumption | Location |
|---|---|
| `SessionNumber = 1\|2\|3\|4`, `SESSION_NUMBERS = [1,2,3,4]`, `isSessionNumber()` | `lib/course.ts:12-14, 289-291` |
| Single global `STEPS`; progress % = done / 22 | `lib/course.ts:92`, `lib/progress.ts:78-82` |
| Fallback current session `4` | `lib/progress.ts:84`, `app/(course)/actions.ts:59` |
| Routes `/session/[session]/[step]`; breadcrumbs and Back link to `/session/${n}` | `lib/course.ts:305-307`, `StepShell.tsx:195-213, 283` |
| Step ids `"s4-submit"`, `"s4-generate-pptx"` hard-coded | `actions.ts:81-82`, `api/presentation/route.ts:24`, `StepShell.tsx:41` |
| Global step registry | `components/steps/registry.tsx:10-33` |
| One `project_data` per user (`user_id UNIQUE`) | `scripts/schema.sql:24` |
| Messages: `m.course.sessions[1..4]`, `m.course.steps[stepId]`, `m.course.problems`, `m.s1…m.s4` | `messages/en.ts:260-952` |
| Prompts are banking-specific ("QIIB AI Banking Challenge", `bankingProblem`, fallback name "My Banking Project") | `lib/prompts/en/common.ts:18-24`, `session1.ts` |
| Dashboard `hasIdea` and `ProjectSummaryCard` read `bankingProblem`/`problemChoice` | `dashboard/page.tsx:27`, `ProjectSummaryCard.tsx:23` |
| Cookie names `qiib_session`, `qiib_lang`; PPTX filename prefix `QIIB_AI_Banking_` | `lib/auth.ts:14`, `lib/i18n/config.ts:10`, `lib/presentation/pptx.ts:440` |

---

## 7. Existing Builders and Features

For each feature: what it does, interaction, storage, implementation, reusability, dependants.

### 7.1 Banking Idea Builder (Session 1, steps 1.1–1.3) — *the model for Girls App Builder's idea phase*

- **What it does:** turns a chosen banking problem into a final idea (problem, target user, solution, 3 features, why useful, project name).
- **Interaction:** (1.1) pick a card from 8 presets + "Other" with a free-text description → (1.2) copy **S1-A** into a new ChatGPT chat and *discuss* (no data saved; the prompt instructs ChatGPT to challenge, ask questions, keep scope small, not design pages) → (1.3) copy **S1-B** into the same chat; ChatGPT answers in a fixed labelled structure; student pastes the whole answer into a textarea and clicks **Auto-fill**, which fills the 8 fields; fields stay editable and are all required.
- **Storage:** top-level keys `problemChoice`, `customProblem`, `bankingProblem`, `targetUser`, `solution`, `feature1`, `feature2`, `feature3`, `whyUseful`, `projectName` (`lib/project-data.ts:21-30`).
- **Implementation:** `ChooseProblem` (`session1.tsx:21-60`), `DiscussProblem` (`:63-88`), `FinalIdea` (`:102-172`, `autoFill` at `:109-118`); `parseIdea()` heading parser (`lib/parsers.ts:41-68`, accepts EN and AR headings); presets `BANKING_PROBLEMS` (`lib/course.ts:20-30`) with titles/descriptions in `messages/*.ts → course.problems` (`messages/en.ts:420`); prompts `promptS1A`/`promptS1B` (`lib/prompts/en/session1.ts:12-80`).
- **Reusability:** *pattern* highly reusable (preset cards → discuss prompt → structure prompt → paste → auto-fill → editable fields). *Instance* tightly coupled: banking presets, banking wording in prompts, field names (`bankingProblem`), and the S1-B import uses a **regex heading parser**, which `CLAUDE.md` now discourages for critical imports (prefer strict JSON).
- **Dependants:** S1-C, S1-E, S1-G, S2-A, S2-C, S2-D, S3-A, S3-B, S4-A prompts (`common.ts:projectContext/numberedFeatures`), `ProjectSummaryCard`, dashboard, Session 2 feature choice (`splitFeature`), presentation content, judge questions.

### 7.2 Project Planning — Final Project Plan (steps 2.1–2.2) — *the strongest reusable pattern*

- **What it does:** discusses (S1-C) then captures a complete MVP plan as **one strict JSON object**.
- **Interaction:** copy **S1-D** (which embeds `PLAN_JSON_TEMPLATE`) into the same chat → ChatGPT returns JSON → paste once → **Auto-Fill Project Plan** → success summary ("N pages · N tables · N APIs") or a specific, friendly error that keeps the pasted text and never changes existing data → editable form (project, 3 features, 3–4 pages with features/information lists, data needed, dynamic tables, dynamic APIs with method select, development plan, scope rules). Importing over an existing plan asks for confirmation. "Fill in manually" starts from `emptyPlan()`.
- **Canonical schema** (`lib/project-plan.ts:13-27`):
  ```ts
  ProjectPlan = {
    project: { name; purpose; targetUser };
    mainFeatures: string[3];
    pages: { name; purpose; features: string[]; importantInformation: string[] }[];   // 3–4
    dataNeeded: string[];
    databasePlan: { tableName; purpose; importantFields: string[] }[];
    apiPlan: { method; route; purpose; input; output }[];
    developmentPlan: string[];
    scopeRules: { mustComplete: string[]; optional: string[]; doNotAddUnlessExtraTime: string[] };
  }
  ```
- **Pipeline functions:** `PLAN_JSON_TEMPLATE` (`:77-90`, embedded in both EN/AR S1-D) → `importProjectPlan(raw)` (`:363-384`: normalise invisible chars → `extractPlanJson` tolerates code fences and chatty text, tries each `{` → `tryParse` with safe `repairJson` for raw newlines/trailing commas → `missingKeys` → `coercePlan` → `planIssues`) → returns `{ok:true, plan}` or `{ok:false, stage, issues, legacyMarkdown}`. `coercePlan` (`:175-198`) also sanitises every save. `getPlan`/`hasProjectPlan` (`:390-402`) read it back; `renderPlan(plan, labels)` (`:446-478`) turns it into Markdown for later prompts; `describePlanIssue` (`:484-493`) localises issues. `PLAN_LIMITS` (`:31-41`) caps sizes (min 3 / max 4 pages, ≤15 tables, ≤30 APIs).
- **Storage:** key `structuredPlan` with a dedicated spec type `"plan"` (`lib/project-data.ts:13, 31, 116-118`). Older students may only have `projectPlan` text (still read everywhere).
- **UI:** `components/steps/ProjectPlanStep.tsx` — `ProjectPlan` (`:33`), `PlanImport` (`:97-215`), `ImportError` (`:217-254`), `ListField` (one-item-per-line textarea ↔ `string[]`, `:260-283`), `Group`/`Item`/`AddButton` (`:285-317`), `PlanForm` (`:322-416`), `MethodSelect` (`:418-436`).
- **Reusability:** the **pipeline design** (template-in-prompt → atomic import → coerce → issues → editable form → render-for-prompts) is the explicit standard in `CLAUDE.md` ("Structured AI imports"). The helpers `extractPlanJson`, `repairJson`, `matchBrace`, `textToList` are generic in logic but currently **plan-specific in code** (they check `PLAN_SECTIONS`). `ListField`, `Group`, `Item`, `AddButton` are local (not exported) but generic.
- **Dependants:** S1-E, S1-G, S2-A, S2-C, S2-D (via `planText(d)`), Session 2 review panel (`session2.tsx:40-56`), presentation pages/tables/APIs (`lib/presentation/content.ts:68-92`), practice/judge questions, tests. **Note:** pages, database and API plans are one object, so "page planning" is not separable from DB/API planning today.

### 7.3 Page planning

No standalone page planner exists. Pages are the `pages[]` section of `ProjectPlan` (3–4 pages, each with name, purpose, features, important information). *(Inference: this is the closest existing data model for Girls App Builder's "up to three pages", but its minimum of 3 pages and its coupling to DB/API sections differ from the planned feature.)*

### 7.4 UI/UX Design (step 2.3 "Design Your Application") — *closest analog to the planned design builder*

- **What it does:** collects design preferences, generates a design-discussion prompt, then stores the final UI specification as text.
- **Interaction:** Part A — `ChoiceGroup` for style (`Modern Banking`, `Minimal`, `Youthful`, `Professional`, `Dark`, `Custom` + free text), theme (`Light`, `Dark`, `Let AI suggest`), card style (`Rounded`, `Slightly rounded`, `Square`, `Let AI suggest`); `TextField` "preferred colours" (free text ≤200); textareas for dashboard priority and special request. **S1-E** updates live from these values and the saved plan. Part B — button "Structure final UI spec" reveals **S1-F** and a required textarea where the student pastes the **FINAL UI DESIGN SPECIFICATION** (Markdown text, ≤30,000 chars).
- **Storage:** `designStyle`, `designStyleCustom`, `designTheme`, `designColors`, `designCardStyle`, `designDashboardPriority`, `designSpecialRequest`, `uiSpec` (`lib/project-data.ts:37-44`).
- **Implementation:** `Design` (`components/steps/session1.tsx:199-293`); options `DESIGN_STYLES/DESIGN_THEMES/CARD_STYLES` (`lib/course.ts:33-35`) with labels in `messages → course.designStyles/themes/cardStyles`; prompts `promptS1E` (`lib/prompts/en/session1.ts:190-277`, asks for global design, navigation, per-page layout/sections/components/actions, responsive behaviour, UX rules) and `promptS1F` (`:280-290`).
- **Not present:** layout templates, component selection, typography choice, colour pickers/palettes, image-generation prompts, visual previews, design images, approval workflow. `uiSpec` is **unstructured text** (only a length check), consumed verbatim by S1-G.
- **Reusability:** `ChoiceGroup` and the "preferences → live prompt" pattern are reusable; option lists and prompt text are banking/QIIB-specific.
- **Dependants:** S1-G (frontend Codex prompt) and the S1 "includes" indicator in `BuildFrontend` (`session1.tsx:300-304`).

### 7.5 Prompt generation

See §8. All 14 prompts plus `featureSplit` are pure functions per locale; rendered by `PromptCard`.

### 7.6 Database schema planning & API planning

- In Session 1 they are sections of `ProjectPlan` (`databasePlan`, `apiPlan`).
- In Session 2, **S2-A** reviews them in ChatGPT and **S2-B** asks for a final backend plan in a fixed Markdown heading structure; the student pastes it into `backendPlan` (free text). `extractTables`/`extractApis` (`lib/parsers.ts:133-174`) only *count/show* tables and APIs and feed the presentation; they do not fill a form.
- Implementation: `ReviewPlan`, `BackendPlan` (`components/steps/session2.tsx:59-118`), prompts in `lib/prompts/{en,ar}/session2.ts`.
- Coupling: depends on idea fields + `structuredPlan`; consumed by S2-C, S2-D and presentation.

### 7.7 Codex instructions / exports

- Codex prompts: **S1-G** (build frontend with mock data, `session1.ts:293-358`), **S2-C** (DB + APIs), **S2-D** (remaining features), **S3-A** (fix from peer feedback), **S3-B** (final improvement). Each starts with "read the repository / AGENTS.md / existing instructions" and embeds the saved idea, plan (`planText`), UI spec and/or backend plan, plus explicit rules (scope, no new pages, update PROGRESS.md, verify).
- Delivery is **copy to clipboard** via `PromptCard` with a purple "Codex" chip and destination "paste into Codex in your project repository" (`m.prompt.codexRepo`). There is **no file export** (no JSON/Markdown download, no repository write).
- The only download endpoint is the **PPTX route**, which shows the pattern for a server-generated file: auth → load project → build buffer → `Content-Disposition: attachment` (`app/api/presentation/route.ts:16-52`), with the client using `fetch` + `Blob` + object URL (`components/steps/session4.tsx:292-316`).

### 7.8 Workshop navigation

`SessionCard` (dashboard), session overview page, `StepRail`, breadcrumbs, sticky bar (Back / Save / Save & Continue), session-complete banner, lock screens. All driven by `computeProgress()` output. Reusable if fed a different step list (they take `SessionProgress`/`StepDef` objects), but they build hrefs via `stepHref` and messages via `m.course.*`.

### 7.9 Presentation builder (Session 4) — for completeness

`buildPresentationContent(data, locale)` derives 7 slides from saved data (`lib/presentation/content.ts:103-160`); students edit them (`presContent`, sanitized by `sanitizePresentationContent`, `:168`); `generatePresentation()` builds a branded RTL-aware deck with 5 styles and a QR code (`lib/presentation/pptx.ts:405`); `practiceGuide`/`judgeQuestions` (`lib/presentation/practice.ts`). Deeply tied to the banking course's data model. *(Inference: a Girls App Builder presentation could reuse `pptx.ts` helpers and `theme.ts`, but the content builder would need to be rewritten.)*

---

## 8. Prompt Generation System

### 8.1 Architecture (confirmed)

```
lib/prompts/
├── index.ts         PromptSet type + PROMPTS { en, ar } + getPrompts(locale)        (:21-82)
├── shared.ts        tidy(): collapses 3+ blank lines                                 (:4-6)
├── en/common.ts     MISSING placeholder, v(), bankingProblem(), projectName(), features(),
│                    numberedFeatures(), projectContext(), PLAN_LABELS, planText()
├── en/session1.ts   promptS1A … promptS1G
├── en/session2.ts   promptS2A … promptS2D, featureSplit()
├── en/session3.ts   promptS3A, promptS3B
├── en/session4.ts   promptS4A
└── ar/…             same files, same exports, natural Arabic text
```

- **Signature:** `(d: ProjectData) => string` or `() => string` for "structure what we discussed" prompts (S1-B, S1-D, S1-F, S2-B).
- **Access:** client components use `useI18n().prompts` (`components/I18nProvider.tsx:14`); server code can call `getPrompts(locale)`. Components never contain prompt text (a `CLAUDE.md` rule).
- **Missing context:** `v(d, key)` inserts `MISSING` ("(not saved yet — complete the earlier step first)") when a value is empty; `PromptCard` detects it and shows a warning (`components/PromptCard.tsx:34, 74`).
- **Embedding structured data:** `planText(d)` renders `structuredPlan` with localized labels via `renderPlan`, falling back to legacy text (`common.ts:92-95`).
- **Language rules:** Arabic prompts keep JSON keys, HTTP methods, routes and table/field names in English (`lib/prompts/ar/session1.ts:156`). Student text is inserted as saved, never translated.

### 8.2 Prompt inventory

| Code | Step | Tool / destination | Input data | Expected answer & how it returns |
|---|---|---|---|---|
| S1-A | 1.2 | ChatGPT, new chat | chosen problem | discussion (nothing pasted back) |
| S1-B | 1.3 | ChatGPT, same chat | — | labelled "PROJECT IDEA" text → `parseIdea` auto-fill |
| S1-C | 2.1 | ChatGPT, same chat | idea fields | discussion |
| S1-D | 2.2 | ChatGPT, same chat | — (embeds `PLAN_JSON_TEMPLATE`) | **strict JSON** → `importProjectPlan` → form |
| S1-E | 2.3 | ChatGPT | idea + plan + design prefs | UI spec discussion |
| S1-F | 2.3 | ChatGPT, same chat | — | Markdown UI spec → pasted into `uiSpec` (no parsing) |
| S1-G | 3 | **Codex** | idea + plan + `uiSpec` | builds frontend |
| S2-A | S2.1 | ChatGPT | idea + plan | review |
| S2-B | S2.2 | ChatGPT | — | Markdown backend plan → `backendPlan` (counted by parsers) |
| S2-C | S2.3 | **Codex** | idea + plan + backend plan | builds DB + APIs |
| S2-D | S2.5 | **Codex** | idea + first feature split | remaining features |
| S3-A | S3.3 | **Codex** | idea + self/peer test results | fixes |
| S3-B | S3.4 | **Codex** | idea + final improvement | improvement |
| S4-A | S4.4 | ChatGPT | idea + URL etc. | judge rehearsal |

### 8.3 Rendering (`components/PromptCard.tsx`)

Props: `code`, `title`, `description`, `prompt`, `tool: "chatgpt" | "codex"`, `destination` (supports `**bold**`). Navy panel distinct from info cards; orange chip = ChatGPT, purple = Codex; collapsible long prompts; `CopyButton` with clipboard fallback (auto-select + "press Ctrl+C"); "Open ChatGPT" external link (hard-coded `https://chatgpt.com/`, ChatGPT only). **There is no tool type for image-generation tools** (inference: a third tool chip/label would be needed if the design prompts target a different tool or ChatGPT image mode needs different wording).

---

## 9. Data Models, Storage, and Project State

### 9.1 Database schema (`scripts/schema.sql`, idempotent)

| Table | Columns | Notes |
|---|---|---|
| `users` (`:4-10`) | `id serial PK`, `username text UNIQUE`, `password_hash text`, `display_name text`, `created_at` | Created only by `npm run db:seed` (upsert). No role/admin column. |
| `auth_sessions` (`:13-19`) | `id text PK` (SHA-256 of cookie token), `user_id → users ON DELETE CASCADE`, `expires_at`, `created_at`; index on `user_id` | 30-day sessions. |
| `student_projects` (`:22-34`) | `id serial PK`, **`user_id int UNIQUE`** → users (cascade), `current_session int`, `current_step text`, **`project_data jsonb`**, **`completed_steps jsonb`**, `final_project_url text`, `completed bool`, `submitted_at`, `created_at`, `updated_at` | One project per student. `ALTER TABLE … ADD COLUMN IF NOT EXISTS submitted_at` (`:37`) shows the migration convention. |

Migration convention: additive only (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`); `npm run db:init` runs the whole file and "never drops data". There is no migration framework or version table.

### 9.2 Project data shape (`lib/project-data.ts`)

- `FIELD_SPECS` (`:19-77`) declares **every** key a step may write with a spec type:
  - `text(max)` → string capped at `max`;
  - `list` → `string[]`, max **50 items, each truncated to 60 chars** (`:92, 110-115`) — intended for checklist ids, unsuitable for long free text;
  - `json` → typed as `PresentationContent` and sanitized by a callback (`sanitizePresentationContent`) — *the "json" spec is currently presentation-specific*;
  - `plan` → `ProjectPlan` via `coercePlan`.
- `ProjectData` (`:90`) is derived from the specs, so new keys get types automatically.
- `sanitizePatch(allowed, input, sanitizeJson)` (`:98-125`) keeps only the step's declared fields, coerces types, drops unknown keys silently.
- Readers: `val()` (trimmed string), `listVal()`.

### 9.3 Write path (confirmed)

```
StepShell (client) values ─► saveStepAction({stepId, values, complete, confirmed})
  ├─ getCurrentUser()             → "auth" error if none
  ├─ getStepById(stepId)          → unknown step error
  ├─ computeProgress(...).steps[id].accessible → "locked" error
  ├─ sanitizePatch(step.fields, values, sanitizePresentationContent)
  ├─ if complete: step.check(merged, m) → blocking error | warning (needs confirmed)
  └─ saveProject(userId, patch, {completeStepId, currentSession, currentStep, finalProjectUrl})
        SQL: project_data = project_data || patch      (top-level merge — steps never overwrite each other)
             completed_steps = completed_steps || {stepId: now}
```

Important behaviour: the merge is **top-level only**. A nested object (e.g. `structuredPlan`) is replaced as a whole on each save. Uncompleting a step is only possible via SQL (README instructor snippet).

### 9.4 Other state

| State | Where | Persistence |
|---|---|---|
| Language | cookie `qiib_lang` (1 year), `lib/i18n/config.ts:10-11` | browser; never in DB; changing language never changes student data |
| Login session | cookie `qiib_session` + `auth_sessions` | DB |
| Step draft values | `StepShell` React state | autosaved to DB after 1.2 s |
| `localStorage` / `sessionStorage` | **not used anywhere** | — |
| Files / images | **none** | — |

### 9.5 Read path

Server pages call `loadCourseState()` (`lib/course-state.ts`) → `{user, project, progress}`. The step page passes `project.data` (the whole JSONB object) to `StepShell` as `savedData`; `StepShell` merges in the step's current values to form `data` for prompts and previews (`StepShell.tsx:159`). `getProject` and `getCurrentUser` are wrapped in React `cache()` (once per request).

---

## 10. Reusable UI Components

| Component / module | File | What it provides | Coupling |
|---|---|---|---|
| `PromptCard` | `components/PromptCard.tsx:27` | Distinct navy prompt card, tool chip, destination, missing-context warning, expand/collapse, copy with fallback | Generic (tools limited to `chatgpt`/`codex`) |
| `CopyButton` | `components/CopyButton.tsx:16` | Clipboard copy with "Copied"/fallback states | Generic |
| `TextField`, `TextArea`, `ChoiceGroup` | `components/FormField.tsx:45, 90, 138` | Labelled, accessible inputs; `dir="auto"` for student text; `ltr` option; char counter; radio cards with optional description and grid columns | Generic |
| `InfoCard`, `HowTo` | `components/InfoCard.tsx:5, 31` | White/sage/orange info cards; numbered instructions with `Rich` markup | Generic |
| `Checklist` | `components/Checklist.tsx:16` | Accessible checklist with "done X of Y" | Generic (items `{id,label}`) |
| `StatusBadge` | `components/StatusBadge.tsx:25` | Icon + text + colour status chip | Generic |
| `ProgressBar` | `components/ProgressBar.tsx:3` | Accessible progress bar (light/dark) | Generic |
| `Rich` | `components/Rich.tsx:10` | Renders `**bold**`, `` `code` `` (LTR), `[link](url)` in messages | Generic |
| `ui.ts` (`btn.primary/secondary/ghost/ghostDark/purple`, `card`, `input`) | `components/ui.ts` | Brand-styled class strings | Generic |
| `icons.tsx` | `components/icons.tsx` | 20 inline SVG icons (Check, Lock, Copy, External, Arrows, Wand, Chat, Code, Plus, Trash, Download, …) | Generic (no image/upload/palette icons) |
| `AppShell` | `components/AppShell.tsx:10` | Navy header with official logo, course title, language switch, logout, footer | Course title text from `m.brand` (QIIB) |
| `LanguageSwitcher`, `I18nProvider` | `components/LanguageSwitcher.tsx`, `I18nProvider.tsx` | Locale switch; `useI18n()` → `{m, locale, dir, prompts}` | `prompts` is the QIIB `PromptSet` |
| `StepShell` + `StepContext` (`useStep`) | `components/steps/StepShell.tsx:43`, `StepContext.tsx` | Step frame, autosave, save status, Save & Continue with confirm, beforeunload, context `{values, data, text, list, set, setMany, extras, completed, saveNow}` | **Coupled**: imports `saveStepAction`, `StepBody` registry, `/session/` links, `"s4-submit"` |
| `StepRail`, `SessionCard` | `components/StepRail.tsx:8`, `SessionCard.tsx:10` | Step pills and session cards from progress objects | Use `stepHref`/`m.course.sessions` |
| `ProjectSummaryCard` | `components/ProjectSummaryCard.tsx:11` | Read-only idea summary | Banking fields |
| `Rubric` | `components/Rubric.tsx:7` | Competition rubric table | QIIB rubric |
| Plan form pieces (`ListField`, `Group`, `Item`, `AddButton`, `MethodSelect`) | `components/steps/ProjectPlanStep.tsx:260-436` | Dynamic list/array editing UI | Not exported; generic logic |

**Design system:** tokens in `app/globals.css` `@theme` (`navy`, `orange`, `orange-deep`, `sage`, `cream`, `blue`, `purple`, `green`, `lime`, soft tints, `danger`, radii `card`/`control`, `shadow-card`), gradients `.bg-gradient-navy` / `.bg-gradient-orange`, Arabic font switch on `html[lang="ar"]`. Slide colours mirror these in `lib/presentation/theme.ts` (`BRAND`, `THEMES`). Brand mascots available in `public/brand/` (`mascot-flag/laptop/think/wave.png`). `CLAUDE.md` forbids new hex values outside the token list.

---

## 11. Existing Features vs. Planned Girls App Builder Capabilities

| # | Planned capability | Status | Evidence | Reusable pieces | Missing |
|---|---|---|---|---|---|
| 1 | Choose a personal app idea, problem and target audience | **Partially supported** | Steps 1.1–1.3 (§7.1) | Preset-card + "Other" pattern (`ChoiceGroup`), discuss → structure prompts, `PromptCard`, `StepShell` autosave | Non-banking presets and prompt text; field names not banking-specific; preferably a strict-JSON idea import instead of `parseIdea` regex |
| 2 | Plan up to three pages with ChatGPT | **Partially supported** | `ProjectPlan.pages` (3–4 pages, `PLAN_LIMITS.minPages = 3`) inside a plan that also contains DB/API | Strict-JSON import pipeline design, `ListField`/`Item`/`AddButton` patterns, `renderPlan` approach | A pages-only schema allowing 1–3 pages; no coupling to DB/API sections |
| 3 | Select UI layouts and components | **Not supported** | Only style/theme/card-style radios exist (`lib/course.ts:33-35`) | `ChoiceGroup` (single choice), `Checklist` (multi-select of ids, but list items capped at 60 chars) | Layout/component catalogue, per-page selection model, visual thumbnails/illustrations, multi-select with descriptions |
| 4 | Customize colours, typography and design preferences | **Partially supported** | `designColors` free text (≤200), `designStyle`, `designTheme`, `designCardStyle` | `ChoiceGroup`, `TextField`; live prompt preview pattern | Typography choice, colour picker/palette swatches with validation, structured preference object |
| 5 | Generate structured ChatGPT prompts for visual UI designs | **Partially supported** | S1-E/S1-F produce a **text** UI specification, not image-generation prompts | Prompt module pattern (`lib/prompts/{en,ar}`), `PromptSet`, `PromptCard`, `planText`-style rendering of saved structures | Per-page image-generation prompt templates (EN + AR), possibly a third tool type/chip |
| 6 | Upload and approve final UI design images | **Not supported** | No `<input type="file">`, no upload handling, no storage, no image display of student content anywhere | `saveStepAction` pattern for metadata; PPTX route as an authenticated binary-response example | Storage backend, upload endpoint, size/type validation, image serving with per-user authorization, approval state, possibly instructor review |
| 7 | Save project decisions for subsequent workshops | **Supported (mechanism)** | `project_data` JSONB + `completed_steps`, top-level merge, re-openable steps | `FIELD_SPECS`/`sanitizePatch`, `saveProject`, `getProject`, `computeProgress` | A separate course/project scope so Girls data does not mix with the banking project (see §12) |
| 8 | Export structured project information for future Codex implementation | **Partially supported** | Codex prompts assembled from saved data (S1-G, S2-C, …), copy-only | `PromptCard` (Codex chip), render-structure-to-Markdown pattern (`renderPlan`), file-download pattern from `/api/presentation` | A canonical "blueprint" export (JSON/Markdown download or Codex prompt) for the Girls course; image references in exports |
| — | Multiple courses on one site | **Not supported** | §6.3 | All generic components and infrastructure | Course dimension in routes, step definitions, progress, persistence, messages and prompts |
| — | Instructor/admin view (e.g. to approve designs) | **Not supported** | No roles; instructor uses SQL in Neon (README §2) | — | *Cannot be determined* whether Girls App Builder needs one |

---

## 12. Recommended Integration Points

### 12.1 Existing extension mechanisms (how the code is designed to be extended today)

To add a **step to the current QIIB course**, the codebase already expects these edits (confirmed by structure and `CLAUDE.md`):

1. Add keys to `FIELD_SPECS` (`lib/project-data.ts:19-77`).
2. Add a `StepDef` to `STEPS` with `fields` and optional `check` (`lib/course.ts:92-283`).
3. Add `course.steps["<id>"] = {title, summary, output}` and step texts to **both** `messages/en.ts` and `messages/ar.ts` (TypeScript enforces parity: `ar: Messages`).
4. Write a client component that uses `useStep()` + `useI18n()` and register it in `components/steps/registry.tsx`.
5. Add prompt functions to `lib/prompts/en/*` and `lib/prompts/ar/*` and expose them in `PromptSet` (`lib/prompts/index.ts`).
6. For pasted structured answers, create a canonical schema module like `lib/project-plan.ts` and a spec type for it in `project-data.ts`.
7. Add tests to `tests/` and update `PROGRESS.md`.

New columns go into `scripts/schema.sql` as `ADD COLUMN IF NOT EXISTS`; new tables as `CREATE TABLE IF NOT EXISTS`.

**Warning (confirmed behaviour):** adding steps to the existing `STEPS` array changes every existing student's progress: `percent` = done / total, the "current step" becomes the first new incomplete step, and in `sequential` mode later uncompleted steps lock behind it. Completed steps remain accessible. This mechanism is therefore suitable for extending the QIIB course, **not** for adding a separate course.

### 12.2 Suggested places to integrate a separate Girls App Builder *(suggestions, not existing code)*

| Concern | Lowest-risk option *(suggestion)* | Reuse | Why |
|---|---|---|---|
| **Course registration** | A separate course definition module (e.g. `lib/girls/course.ts`) with its own step list, mirroring `StepDef`; optionally later generalize `lib/course.ts` into a course registry | `StepDef` shape, `StepCheck`, `requireFields` logic | Avoids changing QIIB's 22-step progress maths |
| **Routing** | A separate route group/path (e.g. `app/(girls)/…` or `/girls/session/[n]/[step]`) under an auth-guarded layout | `requireUser()`, `AppShell` (title text would need a course-aware variant) | Current routes have no course segment |
| **Workshop steps & progress** | Generalize `computeProgress(steps, completed, mode)` to accept a step list, or a sibling progress module for the new course | `lib/progress.ts` algorithm | Today it reads the global `STEPS` |
| **Step shell & saving** | Parameterize `StepShell` (save action, registry, base href, no-continue ids) or create a course-specific wrapper; add a course-specific save action following `saveStepAction` | `StepShell` autosave logic, `StepContext`, `SaveResult` type | `StepShell` imports QIIB-specific `saveStepAction`/registry |
| **Persistence** | Either a new table such as `course_projects (user_id, course_id, project_data, completed_steps, …, UNIQUE(user_id, course_id))`, or a new table just for Girls projects. Keep `student_projects` untouched. | `saveProject` SQL pattern (`project_data || patch`), `sanitizePatch`, `FIELD_SPECS` style | `student_projects.user_id` is `UNIQUE`; changing that constraint touches the live course |
| **Builders (idea, pages, design)** | New canonical schema module(s) following `lib/project-plan.ts`: one `*_JSON_TEMPLATE` embedded in EN + AR prompts → atomic import → coerce → issues → editable form → render for later prompts | Pipeline design, `PromptCard`, `FormField`, `ChoiceGroup`, `Checklist`, `ListField/Item/AddButton` patterns | Mandated by `CLAUDE.md` "Structured AI imports" |
| **Prompt generation** | New prompt modules under `lib/prompts/en/*` and `lib/prompts/ar/*` (or a parallel `PromptSet` for the new course) | `tidy`, `MISSING` convention, `getPrompts` pattern, `PromptCard` | `CLAUDE.md`: prompt templates live only in `lib/prompts/{en,ar}` |
| **Image uploads** | Store images outside JSONB; keep only metadata (id, page, status, timestamps, approved flag) in project data. Options to evaluate: Neon Object Storage (the repo is already linked to a Neon project and has `.claude/skills/neon-object-storage` installed, but the app does not use it), Vercel Blob (new dependency), or a Postgres `bytea` table (no dependency; size/egress cost). Upload via a route handler (server actions default to a **1 MB** body limit — `node_modules/next/dist/docs/01-app/02-guides/server-actions.md:83`); serve images only through an authenticated, user-scoped handler. | Auth pattern of `/api/presentation`, `server-only` modules | No storage exists; `CLAUDE.md` requires per-user scoping and no new deps without need |
| **Shared Project Blueprint** | A canonical blueprint type assembled from the Girls course's saved sections (idea, pages, design decisions, approved image references), rendered by a `renderBlueprint(labels)` function for prompts and optionally downloadable via a route handler like `/api/presentation` | `renderPlan` + `PlanLabels` approach, PPTX download pattern | Mirrors how `planText(d)` feeds downstream prompts |
| **Keeping Girls App Builder separate from DB/API planning and Codex export while sharing data** | Separate keys/modules per concern within the same course project (e.g. `idea`, `pages`, `design`, `designImages` sections), each with its own schema module; later workshops (DB, API, Codex export) read them through getter functions (like `getPlan`) rather than owning them | `getPlan`/`hasProjectPlan` reader pattern; top-level merge semantics (each section saved independently) | Today's `ProjectPlan` mixes pages + DB + API in one object, which is the coupling to avoid |

---

## 13. Dependencies, Constraints, and Risks

### 13.1 Architectural limitations

- **Single-course design** throughout (§6.3).
- **One project per user** (`UNIQUE(user_id)`).
- **Top-level JSONB merge**: nested objects are replaced wholesale; concurrent edits of the same nested object from two tabs = last write wins *(inference from SQL)*.
- `list` field type truncates items to 60 chars and 50 items (`project-data.ts:92, 115`) — fine for ids, not for prose.
- `json` field type is hard-wired to `PresentationContent` and its sanitizer; a new structured type needs a new spec kind (as was done for `plan`).
- No file storage, no background jobs, no AI API calls, no admin UI, no roles.
- Server actions body limit 1 MB by default; Vercel serverless functions (inference: also relevant for upload size and duration).
- `StepShell` autosaves every 1.2 s; large payloads (e.g. images as data URLs) would be re-sent on each save — do not put binary data in step values *(inference)*.

### 13.2 Feature dependencies (what breaks if changed)

```
idea fields (1.3) ──► S1-C, S1-E, S1-G, S2-A..D, S3-A/B, S4-A, ProjectSummaryCard, dashboard, presentation, judge questions
structuredPlan (2.2) ──► S1-E, S1-G, S2-A, S2-C (planText); Session 2 review; presentation pages/tables/APIs; tests
uiSpec (2.3) ──► S1-G; BuildFrontend indicator
backendPlan (S2.2) ──► S2-C; presentation tables/APIs (preferred over plan)
firstFeature (S2.4) ──► S2-D (featureSplit), session-2 checklist labels
vercelUrl (S3.5) ──► final_project_url, presentation QR/demo, ProjectSummaryCard
pres* (S4) ──► PPTX route, practice, submit
```

`CLAUDE.md` requires that any change to an import schema be validated against `npm test` and every downstream reader (S1-E, S1-G, S2-A, S2-C, Session 2 review, presentation).

### 13.3 Areas where changes may affect the live QIIB course

| Change | Risk |
|---|---|
| Editing `STEPS`, `SESSION_NUMBERS`, `computeProgress` | Alters progress %, current step, locks and session unlocks for every enrolled student. |
| Editing `FIELD_SPECS` caps or types | Can silently drop or truncate existing saved values on next save (sanitizer drops wrong types). |
| Editing `student_projects` constraints/columns | Live table in production; schema script must stay additive. |
| Editing `StepShell`, `saveStepAction`, `PromptCard`, `FormField` | Shared by all 22 steps. |
| Editing `messages/en.ts`/`ar.ts` structure | Type errors across the app if keys diverge (good safety net). |
| Editing `lib/project-plan.ts` | Many downstream consumers + 27 tests. |
| Changing cookie names | Logs everyone out / resets language. |

### 13.4 Data migration considerations

- Existing production data: one `student_projects` row per user with banking keys. Any Girls data should **not** reuse banking keys (`bankingProblem`, `projectName`, `structuredPlan`, `design*`, `uiSpec`) unless the same project is intended *(open question)*.
- The existing pattern for evolving data is "keep old keys readable, add new keys" (e.g. legacy `projectPlan` still read alongside `structuredPlan`).
- `db:init` re-runs the full schema file; new DDL must be idempotent.
- `db:seed` upserts users and never touches projects; reusing existing accounts for a new course is possible if both courses share `users` *(inference)*.

### 13.5 Tests and verification commands

| Command | What it does | Current result (2026-10-23) |
|---|---|---|
| `npm test` | `tsx --test tests/*.test.ts` — `tests/project-plan.test.ts`: suites "importProjectPlan — ChatGPT-like answers", "persistence", "downstream consumers"; fixtures `tests/fixtures/plan-{en,ar}.json` | **27 pass, 0 fail** |
| `npm run typecheck` | `tsc --noEmit` | **passes** |
| `npm run lint` | ESLint | not re-run for this report (recorded as passing in `PROGRESS.md`) |
| `npm run build` | `next build` | not re-run (would rewrite `.next`); recorded as passing in `PROGRESS.md` |
| `npm run db:init` / `db:seed` | schema / accounts against `DATABASE_URL` | not run (would touch the database) |

There are no committed component, E2E or API tests. `PROGRESS.md` records ad-hoc Playwright E2E runs (55/55, 91/91, 73/73 checks), axe accessibility scans and PowerPoint rendering checks, but those scripts are not in the repository.

### 13.6 Project-specific development instructions (must be followed)

From `CLAUDE.md` / `AGENTS.md` (summarized):

- Read `CLAUDE.md`, `PROJECT_PLAN.md`, `PROGRESS.md` before changes; read the bundled Next.js 16 docs in `node_modules/next/dist/docs/` before writing Next code.
- **Brand:** use only tokens in `app/globals.css` / `lib/presentation/theme.ts`; Roboto (EN), Montserrat-Arabic (AR), Baloo Bhaijaan 2 (numerals only); logos from `public/brand/` unmodified, ≥60 px wide; navy text on orange; never communicate status by colour alone; keep prompt cards visually distinct; do not modify `New - Brand Guideline CamelCode/`.
- **Engineering:** one Next.js app; plain SQL via `postgres`; no Prisma/Supabase/Redis/ORMs/state libraries/microservices; no new dependencies without clear need; DB/auth code is server-only; every action/route calls `requireUser()`/`getCurrentUser()` and scopes queries by `user_id`; friendly errors to students, details via `console.error`.
- **Prompts** live only in `lib/prompts/en/*` and `lib/prompts/ar/*`; components never contain prompt text.
- **Course structure** only in `lib/course.ts`; **lock logic** only in `lib/progress.ts`.
- **Structured AI imports:** strict JSON, fixed English keys in every language, one canonical schema per import, atomic import with specific errors that keep the pasted text.
- **Bilingual:** every string in both `messages/en.ts` and `messages/ar.ts`; no `locale === "ar" ? … : …` for text; logical RTL utilities only; `dir="auto"` for student text; LTR for code/URLs; new PPTX elements use `X()`, `sys()`, `own()` helpers.
- **UX:** each step has a clear purpose, action and saved output; never ask students to re-type saved info; say where to paste each prompt; completed steps re-openable; sessions unlock sequentially.
- **Process:** update `PROGRESS.md` after milestones (tick only verified items); keep `PROJECT_PLAN.md` accurate; run lint, typecheck, test and build before finishing.

### 13.7 Deployment (confirmed from `PROGRESS.md`, `README.md`, `.vercel/`, `.neon`)

- Vercel project **`develop-as-pro`**, connected to GitHub repo `Iabdulrahim/DevelopAsPro`; pushes to `main` deploy to production. Live at `https://develop-as-pro.vercel.app`.
- `DATABASE_URL` is set for the **Production environment only** — preview deployments have **no database access** (relevant for testing a feature branch on Vercel).
- Neon project `plain-star-18785774`, branch `production` (linked via git-ignored `.neon`). `neon env pull` refreshes `.env.local`.
- `next.config.ts` ships `assets/ppt/**` with the `/api/presentation` function (`outputFileTracingIncludes`).
- `.vercelignore` excludes `.env*`, `data/students.json`, `.neon`, `.vercel`, the brand folder, `.claude/`, `tests/`.
- Open item in `PROGRESS.md`: live PPTX download not yet verified on Vercel.

---

## 14. Files Most Relevant for Future Implementation

| Priority | File | Why it matters |
|---|---|---|
| ★★★ | `lib/project-plan.ts` | Reference implementation of the strict-JSON builder pipeline (schema, template, import, coerce, issues, render). |
| ★★★ | `components/steps/ProjectPlanStep.tsx` | Reference UI for paste → Auto-Fill → editable dynamic form, error handling and replace confirmation. |
| ★★★ | `components/steps/session1.tsx` | Idea builder (1.1–1.3) and Design step (2.3) — the closest analogs. |
| ★★★ | `lib/course.ts`, `lib/progress.ts` | Course/step model and locking; what must be generalized or mirrored for a second course. |
| ★★★ | `lib/project-data.ts`, `lib/project.ts`, `scripts/schema.sql` | Data contract, sanitizer, persistence SQL, schema conventions. |
| ★★★ | `components/steps/StepShell.tsx`, `StepContext.tsx`, `registry.tsx`, `app/(course)/actions.ts` | Autosave/save/complete loop and its course-specific coupling points. |
| ★★ | `lib/prompts/index.ts`, `lib/prompts/{en,ar}/common.ts`, `session1.ts` | Prompt architecture, helpers, S1-A…S1-G templates (incl. the JSON contract wording in AR). |
| ★★ | `components/PromptCard.tsx`, `FormField.tsx`, `InfoCard.tsx`, `Checklist.tsx`, `CopyButton.tsx`, `ui.ts`, `icons.tsx` | Reusable UI building blocks. |
| ★★ | `messages/en.ts` (`course` `:260`, `s1` `:527`), `messages/ar.ts` | Where all step text and option labels live; type parity. |
| ★★ | `app/(course)/session/[session]/[step]/page.tsx`, `session/[session]/page.tsx`, `dashboard/page.tsx`, `layout.tsx` | Routing, lock screen, overview and dashboard patterns. |
| ★★ | `app/api/presentation/route.ts`, `components/steps/session4.tsx:281-316` | Authenticated file-response + client download pattern (for exports). |
| ★ | `lib/auth.ts`, `lib/db.ts`, `lib/course-state.ts`, `lib/i18n/*`, `components/I18nProvider.tsx` | Infrastructure to reuse unchanged. |
| ★ | `app/globals.css`, `lib/presentation/theme.ts`, `public/brand/*` | Brand tokens and assets. |
| ★ | `tests/project-plan.test.ts` | Test style for import/persistence/downstream checks. |
| ★ | `CLAUDE.md`, `AGENTS.md`, `PROJECT_PLAN.md`, `PROGRESS.md`, `README.md`, `HOW_TO_RUN.md` | Rules, architecture, verification history, ops. |
| ★ | `next.config.ts`, `node_modules/next/dist/docs/01-app/…/serverActions.md` | Server-action limits and bundling config relevant to uploads. |

---

## 15. Missing Information and Open Technical Questions

These cannot be answered from the code and should be decided before implementation planning:

**Course & accounts**
1. Will Girls App Builder students be **new accounts**, or the same `users` taking a second course? (Decides whether `UNIQUE(user_id)` must be relaxed or a new table is enough.)
2. Should Girls App Studio be a **separate site/deployment**, or a second course inside this app with shared login? (`CLAUDE.md` currently frames the repo as one QIIB companion.)
3. How many workshops/sessions does Girls App Builder have, and does it need the same sequential locking? Will later workshops (database planning, API planning, Codex export) be part of the same course?
4. Is the target audience younger/beginner (affects tone, presets, required fields, validation strictness)? Is the course bilingual EN/AR like the current one?
5. Branding: should Girls App Studio use CamelCode branding only, or a sub-brand? (No Girls App Studio assets exist in the repo or brand folder.)

**Builders**
6. "Up to three pages" — is the minimum 1? (Existing plan schema requires 3–4.)
7. What is the catalogue of **layouts and components** students choose from, per page or globally, and is it fixed (option ids in code + labels in messages) or AI-suggested?
8. Typography/colour customization: free choice, or a curated palette/font list? Must chosen colours/fonts be valid CSS values for the later Codex export?
9. Which tool generates the visual UI designs (ChatGPT image generation, another tool)? This affects prompt wording, the `PromptCard` tool chip, and whether the "Open ChatGPT" link applies.

**Images**
10. Storage choice and budget (Neon Object Storage vs. Vercel Blob vs. Postgres), max file size/count per student, accepted formats.
11. Who **approves** a design — the student (self-approval toggle) or an instructor? If an instructor, an admin/instructor role and review UI are needed (none exist).
12. Retention/privacy: may images be visible to instructors, peers, or only the student? Any content moderation requirement?
13. Should approved images appear in a later presentation or export (e.g. embedded in PPTX or referenced by URL in a Codex prompt)?

**Blueprint & export**
14. Format of the "export for Codex": a copyable prompt (existing pattern), a downloadable JSON/Markdown file, or both? Should it include image files or links?
15. Should the shared Project Blueprint be readable by future courses (e.g. QIIB Advanced) — i.e. a cross-course schema?

**Operational**
16. Preview deployments have no `DATABASE_URL`; how should the new feature be tested before production (Neon branch for previews, local only)?
17. Should `lint`/`build` be part of CI? (No CI configuration exists in the repository.)

*Not determinable from code:* exact instructor workflows outside the app, the real student roster (`data/students.json` is git-ignored and was not read for this report), and whether any production data exists for keys other than those in `FIELD_SPECS`.
