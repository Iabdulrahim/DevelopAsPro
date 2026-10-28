# PROJECT PLAN — App Studio by CamelCode

**App Studio** is one Next.js application that hosts several guided courses. It currently has
two courses:

| Course id | Name (subtitle) | Units | Steps | Project storage |
|---|---|---|---|---|
| `qiib` | **QIIB Advanced** (Banking Challenge) — the original course | 4 sessions | 22 | `student_projects` (unchanged) |
| `abp` | **ABP** (Build Your Own App) — includes the **App Builder** in Workshop 1 | 5 workshops | 27 | `course_projects` |

Both courses share authentication, the app shell, localization, the step frame (autosave, Save,
Save & Continue, locking), prompt cards, checklists, forms and the PPTX deck helpers. Each course
has its own steps, data model, prompts, validation, progress and presentation. Part A below
describes the platform; sections 1–17 describe the QIIB course (unchanged behaviour); sections
18–21 describe ABP, the admin system and image storage.

## 0. App Studio platform

- **Course registry** — `lib/courses.ts` (`COURSES`, `findStep`, `stepHref`, `unitText`, …).
  Shared step types in `lib/steps.ts`. QIIB steps: `lib/course.ts`; ABP steps: `lib/abp/course.ts`.
  Step ids are unique across courses (`s1-…`/`s4-…` for QIIB, `abp-…` for ABP).
- **Roles** — `users.role` is `student` or `admin` (same login page). `users.active=false` blocks login.
- **Enrollments** — `course_enrollments (user_id, course_id, active)`. A student can open a course
  only with an *active* enrollment (`lib/access.ts → courseAccess`, enforced in
  `lib/course-state.ts`, every server action and route handler). Removing an enrollment sets
  `active=false`; project data is never deleted.
- **Landing** — after login: admin → `/admin`; one course → `/courses/<id>`; several or none →
  `/courses` (My Courses, with a friendly "no course yet" message).
- **Per-course progress** — `computeProgress(courseId, completed, mode)`; courses never affect each other.
- **Persistence** — `lib/course-projects.ts` dispatches by course: QIIB → `student_projects`
  (the original one-row-per-student table, untouched), other courses → `course_projects`
  `UNIQUE (user_id, course_id)`.
- **Old links** — `/session/:n` and `/session/:n/:step` redirect (307) to `/courses/qiib/...`
  (`next.config.ts`).

## 1. Product goal (QIIB Advanced course)

A production-ready course companion used by every student during the 4-session QIIB Coding
Club Advanced Level course. It takes each student from a banking problem to a deployed
full-stack application and a final presentation:

```
BANKING PROBLEM → DISCUSSION → SOLUTION → PROJECT PLAN → UI PLAN → FRONTEND → BACKEND
→ TESTING → IMPROVEMENT → DEPLOYMENT → PRESENTATION → FINAL PROJECT
```

The app is a **prompt-workflow tool**, not an AI client. It:

1. asks simple questions and stores the answers;
2. generates structured prompts from everything already saved;
3. lets students copy each prompt and tells them exactly where to paste it
   (the same ChatGPT conversation, or Codex);
4. brings them back to paste/store the structured conclusions;
5. feeds saved information into every later prompt, the final PowerPoint and the submission;
6. tracks course progress and unlocks sessions in order.

Learning flow: **THINK → DEFINE → ASK AI → DECIDE → BUILD → TEST → IMPROVE → PRESENT**.

## 2. Student journey

1. Instructor seeds accounts → student logs in with username/password (no registration).
2. Dashboard: welcome, overall progress %, four session cards (status: Completed / In
   progress / Not started / Locked), "Continue where you left off".
3. Student works through each step page. Every step shows session name, step number, title,
   explanation, inputs, prompt cards (with Copy + "Open ChatGPT" / "Copy to Codex"), where to
   paste, Save, Save & Continue, and Back.
4. Autosave (debounced) + explicit Save; "Save & Continue" validates and marks the step complete.
5. Completing all steps of a session unlocks the next session.
6. Session 4 turns saved data into presentation content, a downloadable branded `.pptx`
   (with QR code to the live app), a personalised practice guide and judge questions, and a
   final submission.
7. Logging out/in (any device) restores everything from the database.

## 3. The four sessions and all steps

Step definitions (id, route slug, label, title, saved fields, completion rule) are in
`lib/course.ts`. Prompt generators are in `lib/prompts/`.

### Session 1 — Think, Plan & Build the UI  (`/courses/qiib/session/1/...`)
| Label | Slug | Step | Saves | Prompt |
|---|---|---|---|---|
| 1.1 | `choose-problem` | Choose Your Banking Problem (8 options + Other) | `problemChoice`, `customProblem` | — |
| 1.2 | `discuss-problem` | Discuss the Problem | (completion) | **S1-A** (ChatGPT, new chat) |
| 1.3 | `final-idea` | Structure the Final Idea | `bankingProblem`, `targetUser`, `solution`, `feature1-3`, `whyUseful`, `projectName` | **S1-B** (same chat) + "paste whole answer → auto-fill" |
| 2.1 | `discuss-plan` | Discuss the Project Plan | (completion) | **S1-C** (same chat) |
| 2.2 | `project-plan` | Final Project Plan: paste ChatGPT's JSON answer once → **Auto-Fill Project Plan** → editable plan form | `structuredPlan` (canonical object, see §10b); older students: `projectPlan` text | **S1-D** (strict JSON) |
| 2.3 | `design` | Design Your Application | `designStyle(+Custom)`, `designTheme`, `designColors`, `designCardStyle`, `designDashboardPriority`, `designSpecialRequest`, `uiSpec` | **S1-E**, then **S1-F** ("Structure Final UI Specification") |
| 3 | `build-frontend` | Build the Frontend | `frontendChecklist` (5 items) | **S1-G** (Codex) |

### Session 2 — Make It Full-Stack  (`/courses/qiib/session/2/...`)
| Label | Slug | Step | Saves | Prompt |
|---|---|---|---|---|
| 1 | `review-plan` | Review the Technical Plan (shows saved data/DB/API plan) | `backendNotes` (optional) | **S2-A** (ChatGPT) |
| 2 | `backend-plan` | Structure Final Backend Plan | `backendPlan` | **S2-B** |
| 3 | `implement-backend` | Implement Database + APIs | `backendBuildChecklist` | **S2-C** (Codex) |
| 4 | `first-feature` | First Complete Feature | `firstFeature`, `firstFeatureChecklist` (6 items) | — |
| 5 | `remaining-features` | Complete Remaining Features | `session2Checklist` (7 items) | **S2-D** (Codex) |

### Session 3 — Test, Improve & Launch  (`/courses/qiib/session/3/...`)  BREAK IT → FIX IT → IMPROVE IT → DEPLOY IT
| Label | Slug | Step | Saves | Prompt |
|---|---|---|---|---|
| 1 | `self-test` | Self Testing (12-item checklist + notes) | `selfTest`, `selfTestNotes` | — |
| 2 | `peer-test` | Peer Testing (Bug / Confusing / Improvement, ≤300 chars) | `peerBug`, `peerConfusing`, `peerImprovement` | — |
| 3 | `fix` | Generate Fix Prompt | `fixChecklist` | **S3-A** (Codex) |
| 4 | `final-improvement` | Final Improvement (optional, can skip) | `finalImprovement`, `finalImprovementStatus` | **S3-B** (Codex) |
| 5 | `launch` | Launch: GitHub → Vercel → Live URL | `deployChecklist`, `vercelUrl` (validated, also stored in `final_project_url`), `launchChecklist` | — |

### Session 4 — Present & Compete  (`/courses/qiib/session/4/...`)
| Label | Slug | Step | Saves |
|---|---|---|---|
| 1 | `presentation-preferences` | Presentation Preferences (pre-filled) | `presStudentName`, `presProjectName`, `presTagline`, `presStyle`, `presHighlight`, `presTechLevel` |
| 2 | `presentation-content` | Presentation Content (auto-generated, editable, reset-able) | `presContent` (JSON) |
| 3 | `generate-pptx` | Generate the PowerPoint (.pptx download) | `presentationGeneratedAt` |
| 4 | `practice` | Presentation Practice (guide + 6 project-specific judge questions + optional **S4-A** ChatGPT "judge" rehearsal prompt) | `practiceChecklist` |
| 5 | `submit` | Final Submission (summary card, rubric, Submit) | `submitted_at` column |

The competition rubric (Idea & Banking Solution 10 · Implementation & Quality 10 ·
Presentation & Explanation 10 · Total 30) is shown on the Session 4 overview and submit step.

## 4. Application architecture

```
Browser (React client components: step forms, App Builder, admin forms)
   │  Server Actions (save step, submit, approve design, admin actions, login, logout)
   │  Route Handlers (/api/presentation, /api/abp/presentation, /api/abp/designs/:page, /api/abp/export)
   ▼
Next.js server — lib/auth (roles), lib/access, lib/course-state (enrollment + progress),
                 lib/course-projects (per-course storage), lib/admin/queries, lib/abp/designs-db
   │  plain parameterised SQL via `postgres`
   ▼
Neon PostgreSQL (users, auth_sessions, student_projects, course_enrollments, course_projects, abp_design_images)
```

### Folder structure
```
app/
  layout.tsx, globals.css (brand tokens), icon.png, fonts/
  page.tsx                        → /dashboard or /login
  login/                          page + client form + server action (role-aware redirect)
  (course)/layout.tsx             auth guard + AppShell
  (course)/actions.ts             saveStepAction(courseId…), submitProjectAction(courseId), logoutAction
  (course)/abp-actions.ts         setDesignApprovalAction (ABP)
  (course)/dashboard/page.tsx     landing redirect
  (course)/courses/page.tsx       My Courses
  (course)/courses/[course]/page.tsx                       course dashboard
  (course)/courses/[course]/session/[session]/page.tsx     session / workshop overview
  (course)/courses/[course]/session/[session]/[step]/page.tsx   step page → StepShell
  (course)/courses/[course]/blueprint/page.tsx             ABP Project Blueprint
  admin/                          layout (requireAdmin), overview, courses/[course] (+content), students, students/[id], actions.ts
  api/presentation/route.ts       QIIB .pptx
  api/abp/presentation/route.ts   ABP .pptx (with approved designs)
  api/abp/designs/[pageId]/route.ts   private design image GET / upload POST
  api/abp/export/route.ts         blueprint .md / .json / Codex package .zip
components/                       AppShell, PromptCard, StepShell, SessionCard, StepRail, FormBlocks, …
components/steps/                 QIIB step components + registry (all courses)
components/abp/                   ABP step components (w1…w5), previews, SchemaDiagram, DesignUploader, …
components/admin/controls.tsx     bulk student form, enrol, reset password, activate, confirm button
lib/
  steps.ts, courses.ts, access.ts, progress.ts, course-state.ts, course-projects.ts, enrollments.ts
  course.ts, project.ts, project-data.ts, project-plan.ts, parsers.ts      (QIIB)
  abp/ options, data, idea, pages, theme, database, api-plan, designs, images, routes, blueprint, course, designs-db
  admin/ accounts.ts (validation, pure), queries.ts (server-only SQL)
  json-import.ts                  shared tolerant JSON extraction (QIIB plan + ABP imports)
  zip.ts                          minimal STORE zip writer (Codex package)
  prompts/{en,ar}/…               QIIB session1..4 + ABP abp-common, abp1..abp5; index.ts, abp.ts
  presentation/                   QIIB content/pptx/practice, ABP abp-types/abp-content/abp-pptx, theme
messages/{en,ar}.ts + admin.{en,ar}.ts + abp.{en,ar}.ts   all interface text (typed parity)
scripts/ schema.sql, init-db.ts, seed-students.ts, create-admin.ts
tests/   project-plan, platform, abp (+ tests/server/presentation with a server-only stub)
```

## 5. Routes

| Route | Purpose |
|---|---|
| `/login` | One sign-in page for students and admins. No sign-up. |
| `/dashboard` | Landing redirect (admin / one course / My Courses). |
| `/courses` | My Courses (or "no course assigned yet"); `?denied=` notice. |
| `/courses/[course]` | Course dashboard: progress, continue, sessions/workshops, project summary. |
| `/courses/[course]/session/[n]` | Session/workshop overview. |
| `/courses/[course]/session/[n]/[slug]` | A step page; locked steps show a lock screen. |
| `/courses/abp/blueprint` | ABP Project Blueprint (copy, .md, .json, .zip, design images). |
| `/admin`, `/admin/courses/[course]`, `/admin/courses/[course]/content`, `/admin/students`, `/admin/students/[id]` | Admin. |
| `/session/...` | Old QIIB links → 307 redirect to `/courses/qiib/session/...`. |

Protection: `(course)/layout.tsx` requires a signed-in user; `admin/layout.tsx` requires an admin;
every page/action/route re-checks role, enrollment and step locking on the server.

## 6. Database design

```sql
users              (id, username UNIQUE, password_hash, display_name, created_at,
                    role text DEFAULT 'student' CHECK (role IN ('student','admin')), active boolean DEFAULT true)
auth_sessions      (id = sha256(token), user_id → users, expires_at, created_at)
student_projects   -- QIIB, unchanged: one row per student (user_id UNIQUE), project_data, completed_steps, …
course_enrollments (user_id → users, course_id text, active boolean, enrolled_at, updated_at, PK (user_id, course_id))
course_projects    (id, user_id → users, course_id, current_session, current_step, project_data jsonb,
                    completed_steps jsonb, final_project_url, completed, submitted_at, created_at, updated_at,
                    UNIQUE (user_id, course_id))
abp_design_images  (user_id → users, page_id, mime CHECK png/jpeg/webp, bytes bytea, byte_size ≤ 3 MB,
                    width, height, sha256, created_at, updated_at, PK (user_id, page_id))
```

- `scripts/schema.sql` is additive and idempotent (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT
  EXISTS`, guarded constraint). It never drops anything and never rewrites QIIB projects.
- **Backfill**: student accounts with *no* enrollment rows (= accounts created before enrollments
  existed) are enrolled in `qiib`. Accounts created by the admin dashboard or `db:seed` always get
  an enrollment row, and removed enrollments keep their inactive row, so re-running never re-adds anyone.
- Saves use `project_data = project_data || $patch` (top-level merge) in both project tables, so a
  step only writes its own keys. Each course sanitises with its own field specs
  (`lib/project-data.ts` for QIIB, `lib/abp/data.ts` for ABP).

## 7. Authentication approach

- Students: created by the admin dashboard (bulk form) or `npm run db:seed` (`data/students.json`,
  optional `"courses"` per entry). Admin: `npm run db:admin` with the password in a temporary
  `ADMIN_PASSWORD` environment variable (never in source code; never resets an existing password
  unless `--reset-password` is passed).
- Passwords are hashed with Node's built-in `crypto.scrypt`; plaintext is never stored or shown.
  Admin password resets set a new password and sign the student out everywhere.
- Login creates a random 32-byte token; its SHA-256 is stored in `auth_sessions`, the raw token is
  set as an `httpOnly`, `sameSite=lax`, `secure` (in production) cookie (`qiib_session`, name kept
  so existing sessions stay valid) for 30 days. Deactivated accounts cannot log in and lose sessions.
- `getCurrentUser()` joins cookie → session → active user (with role). `requireAdmin()` guards admin
  pages; `getAdminUser()` guards every admin server action.

## 8. Data persistence

- All answers live in PostgreSQL; nothing critical is in `localStorage`.
- Step forms autosave ~1.2 s after typing stops, plus an explicit **Save** button and
  **Save & Continue** (validates the step's required fields and marks it complete).
- A visible status shows *Saving… / All changes saved / Save failed — retry*.
- Leaving a page with unsaved changes triggers a browser warning.

## 9. Progress & locking (`lib/progress.ts`)

- Computed **per course** from that course's `completed_steps` (QIIB 22 steps, ABP 27).
  Progress % = completed / total of that course.
- Current step = first incomplete step of the course.
- A step is accessible when it is completed or every earlier step of the same course is completed
  (sequential mode). A session/workshop unlocks exactly when the previous one is complete.
- Completed steps are always re-openable and editable.
- `LOCK_MODE` (`"sequential"` default, `"session"`, `"open"`; env override `COURSE_LOCK_MODE`)
  applies to every course.

## 10. Prompt-generation architecture (`lib/prompts/`)

- Two parallel template sets: `en/` and `ar/` (natural Arabic, not literal translation) with the
  same purpose and output structure; `index.ts` exposes `getPrompts(locale)`.
- `*/common.ts` — shared helpers: resolved banking problem, project-context block, feature list,
  "(not saved yet)" fallbacks (`MISSING`, used by the prompt card to warn about missing context).
- `*/session1.ts` … `*/session4.ts` — one pure function per prompt (`promptS1A(data)` …
  `promptS3B(data)`, plus the optional `promptS4A` judge-rehearsal prompt), each receiving
  `ProjectData` and returning the full prompt text exactly following the course templates.
- Arabic structured prompts S1-B and S2-B ask for Arabic headings that match the Arabic field
  labels (e.g. «المشكلة البنكية»); `lib/parsers.ts` reads both languages, and `Method:`/`Route:`
  stay in English as technical terms. S1-D uses strict JSON instead (§10b).
- Completion checks are either **blocking** (required fields) or **warnings** (unticked checklist
  items → "Continue anyway?"), so students are never trapped by an unfinished checklist.
- Functions are pure, so step components call them on the client for live previews (e.g. design
  preferences update prompt S1-E instantly) and the same functions can run server-side.
- Prompt cards show title, explanation, destination ("Paste into the same ChatGPT chat" /
  "Paste into Codex"), the prompt, and a Copy button with "Copied" confirmation and clipboard
  fallback (select-all + manual copy message).

## 10b. Final Project Plan import (step 2.2)

```
S1-D prompt (embeds PLAN_JSON_TEMPLATE) → ChatGPT returns ONE strict JSON object
→ student pastes the whole answer once → Auto-Fill Project Plan
→ extract (tolerates ```json fences / short text around it) → parse (safe repairs: raw line breaks,
  trailing commas) → validate → normalise → map → form state (`structuredPlan`) → autosave → PostgreSQL
```

- **One canonical schema** in `lib/project-plan.ts`: `project{name,purpose,targetUser}`,
  `mainFeatures[3]`, `pages[3–4]{name,purpose,features[],importantInformation[]}`, `dataNeeded[]`,
  `databasePlan[]{tableName,purpose,importantFields[]}`, `apiPlan[]{method,route,purpose,input,output}`,
  `developmentPlan[]`, `scopeRules{mustComplete[],optional[],doNotAddUnlessExtraTime[]}`.
  The same object is the prompt schema, the parser target, the form state and the saved JSONB value.
- **Keys are language-neutral English machine keys**; values may be Arabic or English. The Arabic S1-D
  tells ChatGPT to keep the keys (and method/route/table/field names) in English.
- **Atomic import:** the form changes only after parsing and validation both succeed; errors are
  specific (not found / cut off / older format / list of missing fields) and keep the pasted text.
  Importing over an existing plan asks for confirmation.
- Every field stays editable (pages 3↔4, add/remove tables and APIs). Saves are sanitised by
  `coercePlan`; "Save & Continue" requires `planIssues(plan)` to be empty.
- Downstream: prompts call `planText(d)` (renders the plan in the prompt's language, or falls back to
  the older `projectPlan` text); Session 2 review and presentation use `getPlan(d)`.
- **Older data:** students who saved the pre-JSON Markdown plan keep it (`projectPlan`, editable in a
  "older text format" panel) and every later step still reads it. Pasting Markdown into the importer
  is recognised and answered with "copy the prompt again" — it is not parsed into the form.

## 11. Presentation-generation architecture (`lib/presentation/`)

- `content.ts` — `buildPresentationContent(data)` derives the 7 slides from saved data
  (feature name/description split, pages/tables/APIs from the structured plan — or, for older
  data, extracted from the saved text via `lib/parsers.ts` — demo steps, AI-process bullets, tech-detail level, highlighted feature).
  Students can edit it in step 4.2; the edited version is stored in `presContent` and a
  "Reset to generated" button restores defaults.
- `pptx.ts` — server-side `pptxgenjs` builds a 16:9 deck using the CamelCode palette, Roboto,
  the official logo/wordmark, brand chevrons and navy gradient; slide numbers; text lengths are
  bounded and font sizes chosen by length to avoid overflow; a QR code (`qrcode`) links to the
  live Vercel URL. Five brand-safe styles (Professional, Modern, Minimal, Technology, Banking).
- `practice.ts` — personalised practice guide and 4–6 project-specific judge questions.
- `GET /api/presentation` → auth → load project → build → return
  `QIIB_AI_Banking_<Project>_<Student>.pptx` (sanitised filename) and record
  `presentationGeneratedAt`.
- PPT images are read from `assets/ppt/` (included in the serverless bundle through
  `outputFileTracingIncludes`).

### 11b. Bilingual PPTX

- The deck follows the language active when the student presses Generate.
- System text (slide titles, labels, generated descriptions/demo steps/AI bullets, practice guide
  and judge questions) comes from `messages/*.ts → presentation`.
- Arabic decks: every x-position is mirrored through `X()`, text is right-aligned with `rtlMode`,
  the brand Arabic font Montserrat-Arabic is used, chevrons are flipped (the logo never is), the
  Frontend → API → Database flow reads right-to-left, URLs/QR stay LTR.
- Student text is never translated; each paragraph's direction follows its first strong
  character (Arabic → RTL, English → LTR), like the browser's `dir="auto"`.
- Edited slide content is saved with `presContentLang`; if it was written in the other language the
  content step shows a notice with "Reset to generated content".

## 12. Localization architecture

- **Messages:** `messages/en.ts` (source) and `messages/ar.ts` (typed as `Messages`, so a missing
  key is a compile error). Values are strings, arrays or small functions for interpolation; rich
  strings use `**bold**`, backtick code and `[link](url)`, rendered by `components/Rich.tsx`.
- **Helpers:** `getI18n()` for server components/actions/route handlers; `useI18n()` (from
  `I18nProvider` in the root layout) for client components — returns `m`, `locale`, `prompts`.
- **Persistence:** cookie `qiib_lang` (1 year, set by the `setLocaleAction` server action). It is
  independent of the login session, so it survives refreshes and logout/login. No database change;
  the student's project is one record regardless of language.
- **Switcher:** `LanguageSwitcher` in the app header and on the login page shows the *other*
  language ("العربية" / "English").
- **RTL:** the root layout sets `<html lang dir>`; layout uses Tailwind logical utilities, arrow
  icons mirror with `rtl:-scale-x-100`, code/URLs/env names are forced LTR, student text uses
  `dir="auto"`, and Arabic switches `--font-sans` to Montserrat-Arabic.
- **Course content** (session/step titles, options, checklists, rubric, validation messages) is in
  the message files keyed by the ids in `lib/course.ts`; stored option values stay language-neutral.

## 13. Design-system usage

Extracted from `New - Brand Guideline CamelCode/` (brand book 2025, colour swatches, fonts,
logos, mascots, lesson PPT template):

- Tokens in `app/globals.css` `@theme`: `navy`, `navy-2` (blue), `orange`, `orange-deep`,
  `purple`, `green`, `lime`, `sage`, `cream`.
- Cream page background, white cards with subtle sage borders, slightly rounded corners
  (brand examples use small radii), navy header with the full colour logo, orange primary
  buttons with navy text, navy secondary buttons, brand chevron shapes as decoration.
- Prompt cards: navy panel with a coloured tool chip (orange = ChatGPT, purple = Codex) so they
  are clearly distinct from information cards.
- Status badges combine icon + text + colour (green = completed, orange = in progress,
  sage = not started, grey = locked).
- Robot mascot used sparingly (login, dashboard, completion).

## 14. Error handling

| Case | Behaviour |
|---|---|
| Incorrect login | "Incorrect username or password." |
| Missing/unreachable DB | Friendly message ("can't reach the course database, tell your instructor"), details logged |
| Failed save | Inline "Save failed" with retry; data kept in the form |
| Failed project load | Route `error.tsx` with retry |
| Invalid URL | Field-level validation (must be http(s) with a host) |
| PPTX failure | Error message on the generate step, logged server-side |
| Clipboard failure | Prompt text auto-selected + "Press Ctrl+C / ⌘C to copy" |
| Stale session | Redirect to `/login?expired=1`; actions return an "expired" error with login link |

## 15. Deployment approach

- Vercel (Next.js preset) + Neon PostgreSQL. Env var: `DATABASE_URL` (optional `COURSE_LOCK_MODE`).
- Before deploying this version: `npm run db:init` (adds the App Studio tables/columns and enrols
  existing students in QIIB), then `ADMIN_PASSWORD=… npm run db:admin` once, against the production
  `DATABASE_URL`. Details in `README.md` → "Upgrading production to App Studio".

## 16. Implementation phases

1. Repository analysis & brand extraction → docs (CLAUDE.md, PROJECT_PLAN.md, PROGRESS.md).
2. Foundation: Next.js setup, brand tokens/fonts, DB module, schema, init/seed scripts, auth,
   app shell, dashboard, project persistence, progress/locking.
3. Session 1: all steps and prompts S1-A…S1-G.
4. Session 2: all steps and prompts S2-A…S2-D.
5. Session 3: checklists, peer feedback, S3-A/S3-B, launch + URL validation.
6. Session 4: preferences, content, PPTX + QR, practice guide, submission, rubric.
7. Polish: responsive checks, brand compliance, loading/error states, copy, locking, resume.
8. Production validation: lint, typecheck, build, full two-student QA, deployment docs.

## 17. Validation checklist (all verified — see PROGRESS.md)

- [x] Login / wrong password / logout / stale session
- [x] Student A and B isolated; B starts blank; progress independent
- [x] Every Session 1–4 step saves and reloads its data
- [x] Each prompt contains the real saved data (S1-A…S3-B)
- [x] Copy buttons work (and fallback)
- [x] Session N+1 unlocks only after Session N is complete; completed steps re-openable
- [x] Progress % derived from stored completion
- [x] Vercel URL validation; URL stored and shown
- [x] PPTX downloads, opens in PowerPoint, uses saved data, QR code, no overflow
- [x] Submission persists; "Updated after submission" shown after later edits
- [x] Responsive at ~1366px, ~820px, ~390px (no horizontal overflow)
- [x] axe-core WCAG 2 A/AA scan: 0 violations on key pages (English and Arabic)
- [x] English ⇄ Arabic switch keeps project, progress and step; RTL layout; Arabic prompts
- [x] Language persists across refresh and logout/login (cookie)
- [x] Arabic PPTX rendered in PowerPoint (RTL, fonts, no overflow, URL/QR placement)
- [x] Step 2.2 JSON Auto-Fill (EN + AR), atomic failures, persistence and downstream prompts/PPTX
- [x] `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` pass


## 18. ABP — Build Your Own App

Five 2-hour workshops (`lib/abp/course.ts`); philosophy THINK → PLAN → DESIGN → BUILD → CONNECT → TEST → LAUNCH.

| Workshop | Steps (id) | Saved output |
|---|---|---|
| 1 From Idea to App Design (**App Builder**) | 1.1 `abp-idea-choose` · 1.2 `abp-idea-refine` · 1.3 `abp-pages` · 1.4 `abp-layouts` · 1.5 `abp-theme` · 1.6 `abp-design-prompts` · 1.7 `abp-design-upload` | category/idea/users, `idea` (strict JSON), `pagePlan` 1–3 pages (strict JSON), `pageLayouts`, `appTheme`, design images + approvals |
| 2 Build Your App Interface | 2.1 review · 2.2 prepare · 2.3 Codex prompt + package · 2.4 checklist · 2.5 improve | checklists, differences, notes |
| 3 Design and Connect Your Database | 3.1 data · 3.2 schema builder · 3.3 relationships + diagram · 3.4 SQL + Codex · 3.5 checklist | `dbSchema` (tables, fields, one-to-many relations) |
| 4 Make Your App Work | 4.1 data flow + ABP-4P (ChatGPT shows route cards) · 4.2 API planner (card: method GET/POST/PUT/DELETE · route · table · purpose · inputs · outputs) · 4.3 backend prompts · 4.4 main feature · 4.5 verify | `apiPlan`, core feature, feature status, remaining issues |
| 5 Finish and Launch Your App | 5.1 self-test · 5.2 test & improve · 5.3 deploy · 5.4 presentation · 5.5 submit | test notes, `liveUrl`, ABP `.pptx`, submission |

- **Data model**: `lib/abp/data.ts` (`ABP_FIELD_SPECS`, `AbpData`, `sanitizeAbpPatch`). Structured
  sections each have one canonical coercer + validator: `idea.ts`, `pages.ts` (stable page ids),
  `theme.ts`, `database.ts` (validation, reserved words, SQL text, diagram layout), `api-plan.ts`.
  Server-only keys (`designs`, `presentationGeneratedAt`) cannot be written by step forms.
- **Strict JSON imports** (ABP-1B idea, ABP-1D pages) reuse `lib/json-import.ts`: extract → parse →
  validate → normalise → only then fill the form; failures are specific and change nothing.
- **Prompts**: `lib/prompts/{en,ar}/abp1…abp5.ts` (`getAbpPrompts`, `useI18n().abp`): ABP-1A…1E
  (1E = one UI-image prompt per page; later pages reference the approved page-1 image),
  2A/2B, 3A/3B, 4A/4B/4C, 5A/5B/5C.
- **Design approval**: approving stores a fingerprint of the page's design inputs (page, layout,
  components, theme). If they change later the design shows *Needs review* (a warning, not a block).
- **Project Blueprint** (`lib/abp/blueprint.ts`): one typed object assembled from saved data
  (14 sections), rendered to Markdown in the interface language; JSON keeps English keys.
  Exports (`/api/abp/export`): `.md`, `.json`, and the **Codex package** `.zip` (README, blueprint
  md/json, workshop prompts, `schema.sql`, approved design images only).
- **Presentation**: `lib/presentation/abp-content.ts` + `abp-pptx.ts` (7 slides, CamelCode themes,
  no QIIB/banking branding, approved designs on the pages slide, QR code) reusing the deck helpers
  exported from `pptx.ts`.
- Student app databases are separate from App Studio: SQL is only text in prompts/exports and is
  never executed by App Studio; no connection strings are ever requested.

## 19. Admin system

- `/admin`: totals (accounts, active, enrolled, submitted) and a card per course (enrolled,
  started, submitted, average progress).
- `/admin/courses/[course]`: **Add Students** bulk form (rows: username, password, optional name;
  add/remove rows; empty rows ignored; per-row errors; all-or-nothing transaction; existing
  usernames rejected), **Add an existing student** (enrol by username), roster with progress,
  current step, last saved, status; removed students listed separately. `/content`: read-only
  course structure.
- `/admin/students` (search) and `/admin/students/[id]`: enrollments per course (remove needs
  confirmation and keeps data; enrol again), per-course progress, ABP design thumbnails (admin
  read-only access to images), password reset (new password only), activate/deactivate (confirmation).
- Validation is pure (`lib/admin/accounts.ts`, unit-tested); SQL in `lib/admin/queries.ts`.

## 20. Design image storage

- Bytes in `abp_design_images` (bytea), one current image per student page (max 3 pages);
  metadata in `project_data.designs[pageId]` written only by the server.
- Upload: the browser scales large images to ≤ 1600 px and re-encodes them as JPEG (also removes
  metadata); the server accepts ≤ 3 MB and decides the type from magic bytes (PNG/JPEG/WebP; SVG,
  HTML, GIF… rejected), checks dimensions, and serves images with `nosniff`, a sandbox CSP and
  `private` caching. Only the owner (or an admin) can read an image. Images of deleted pages are removed.
- Trade-off: for ~3 images × ≤ 3 MB per student, PostgreSQL keeps the stack to one service and
  backups/branching include the images. For much larger classes or images, move bytes to object
  storage and keep the same metadata contract.

## 21. Validation (App Studio) — see PROGRESS.md

- [x] `npm run lint`, `npm run typecheck`, `npm test` (83 tests), `npm run build`
- [x] Migration rehearsed on a Neon branch copy: QIIB project data hash identical, sessions kept,
      existing students enrolled in QIIB, re-run idempotent
- [x] Browser end-to-end (57 checks): admin, ABP full journey, two courses, authorization, legacy
      QIIB student, Arabic/RTL; no horizontal overflow at 390 px on key pages
