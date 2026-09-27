# PROJECT PLAN — QIIB AI Banking Challenge Companion

**نادي الدولي الإسلامي للبرمجة – المستوى المتقدم** · built by CamelCode

## 1. Product goal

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

### Session 1 — Think, Plan & Build the UI  (`/session/1/...`)
| Label | Slug | Step | Saves | Prompt |
|---|---|---|---|---|
| 1.1 | `choose-problem` | Choose Your Banking Problem (8 options + Other) | `problemChoice`, `customProblem` | — |
| 1.2 | `discuss-problem` | Discuss the Problem | (completion) | **S1-A** (ChatGPT, new chat) |
| 1.3 | `final-idea` | Structure the Final Idea | `bankingProblem`, `targetUser`, `solution`, `feature1-3`, `whyUseful`, `projectName` | **S1-B** (same chat) + "paste whole answer → auto-fill" |
| 2.1 | `discuss-plan` | Discuss the Project Plan | (completion) | **S1-C** (same chat) |
| 2.2 | `project-plan` | Final Project Plan: paste ChatGPT's JSON answer once → **Auto-Fill Project Plan** → editable plan form | `structuredPlan` (canonical object, see §10b); older students: `projectPlan` text | **S1-D** (strict JSON) |
| 2.3 | `design` | Design Your Application | `designStyle(+Custom)`, `designTheme`, `designColors`, `designCardStyle`, `designDashboardPriority`, `designSpecialRequest`, `uiSpec` | **S1-E**, then **S1-F** ("Structure Final UI Specification") |
| 3 | `build-frontend` | Build the Frontend | `frontendChecklist` (5 items) | **S1-G** (Codex) |

### Session 2 — Make It Full-Stack  (`/session/2/...`)
| Label | Slug | Step | Saves | Prompt |
|---|---|---|---|---|
| 1 | `review-plan` | Review the Technical Plan (shows saved data/DB/API plan) | `backendNotes` (optional) | **S2-A** (ChatGPT) |
| 2 | `backend-plan` | Structure Final Backend Plan | `backendPlan` | **S2-B** |
| 3 | `implement-backend` | Implement Database + APIs | `backendBuildChecklist` | **S2-C** (Codex) |
| 4 | `first-feature` | First Complete Feature | `firstFeature`, `firstFeatureChecklist` (6 items) | — |
| 5 | `remaining-features` | Complete Remaining Features | `session2Checklist` (7 items) | **S2-D** (Codex) |

### Session 3 — Test, Improve & Launch  (`/session/3/...`)  BREAK IT → FIX IT → IMPROVE IT → DEPLOY IT
| Label | Slug | Step | Saves | Prompt |
|---|---|---|---|---|
| 1 | `self-test` | Self Testing (12-item checklist + notes) | `selfTest`, `selfTestNotes` | — |
| 2 | `peer-test` | Peer Testing (Bug / Confusing / Improvement, ≤300 chars) | `peerBug`, `peerConfusing`, `peerImprovement` | — |
| 3 | `fix` | Generate Fix Prompt | `fixChecklist` | **S3-A** (Codex) |
| 4 | `final-improvement` | Final Improvement (optional, can skip) | `finalImprovement`, `finalImprovementStatus` | **S3-B** (Codex) |
| 5 | `launch` | Launch: GitHub → Vercel → Live URL | `deployChecklist`, `vercelUrl` (validated, also stored in `final_project_url`), `launchChecklist` | — |

### Session 4 — Present & Compete  (`/session/4/...`)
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

One deployable Next.js 16 application (App Router, TypeScript, React 19, Tailwind CSS v4).

```
Browser (React client components: forms, autosave, copy buttons)
   │  Server Actions (save step, submit, login, logout)   │  GET /api/presentation (pptx)
   ▼                                                      ▼
Next.js server (server components, actions, route handler) — lib/auth, lib/project
   │  plain parameterised SQL via `postgres`
   ▼
Neon PostgreSQL (users, auth_sessions, student_projects)
```

### Folder structure
```
app/
  layout.tsx, globals.css (brand tokens), icon.png, fonts/
  page.tsx                      → redirects to /dashboard or /login
  login/                        page + client form + server action
  (course)/layout.tsx           auth guard + AppShell (header, user, logout)
  (course)/actions.ts           saveStepAction, submitProjectAction, logoutAction
  (course)/dashboard/page.tsx
  (course)/session/[session]/page.tsx          session overview
  (course)/session/[session]/[step]/page.tsx   step page → step component
  (course)/error.tsx, loading.tsx; app/error.tsx, global-error.tsx, not-found.tsx
  locale-actions.ts             setLocaleAction (language cookie)
  api/presentation/route.ts     generates & downloads the .pptx
components/                     AppShell, ProgressBar, SessionCard, StatusBadge, PromptCard,
                                CopyButton, Checklist, FormField, StepShell (step frame + save bar),
                                ProjectSummaryCard, Rubric, I18nProvider, LanguageSwitcher, Rich, icons …
components/steps/               one client component per step
lib/
  db.ts                         postgres client (server-only)
  auth.ts                       login, sessions, requireUser (server-only)
  password.ts                   scrypt hash/verify (node:crypto)
  project.ts                    load/save project, complete steps (server-only)
  project-data.ts               ProjectData type + field specs + sanitising
  course.ts                     sessions/steps/fields/validation (pure)
  course-state.ts               loads user + project + progress for server pages
  progress.ts                   lock rules, progress %, current step (pure)
  validation.ts                 live-URL validation/normalisation
  project-plan.ts               canonical Final Project Plan schema: JSON template for S1-D, importer
                                (extract/parse/validate/normalise), save sanitiser, renderer for prompts
  parsers.ts                    heading parsers for pasted answers (S1-B idea, S2-B backend plan, legacy plan text)
  i18n/{config,messages,server}.ts  locale config, message lookup, cookie reader
  prompts/{en,ar}/{common,session1..4}.ts + prompts/index.ts (getPrompts)
  presentation/{content,practice,pptx,theme}.ts
scripts/ schema.sql, init-db.ts, seed-students.ts
tests/   project-plan.test.ts (+ fixtures/) — `npm test` (node:test via tsx, no extra dependencies)
data/students.example.json
messages/{en,ar}.ts             ALL interface text, course content, validation and PPTX labels
assets/ppt/                     brand images used inside generated slides
public/brand/                   logos, mascot, chevrons for the web UI
```

## 5. Routes

| Route | Purpose |
|---|---|
| `/login` | Username/password sign-in. No sign-up/forgot-password. |
| `/dashboard` | Welcome, overall progress, current step, session cards. |
| `/session/[1-4]` | Session overview: goal, step list with status, lock notice. |
| `/session/[n]/[slug]` | A step page. Locked steps show a friendly lock screen. |
| `/api/presentation` | `GET` → generates the signed-in student's `.pptx`. |

Protected pages: `(course)/layout.tsx` redirects unauthenticated users to `/login`; every
server action and the route handler re-check the session independently.

## 6. Database design

```sql
users            (id serial PK, username text UNIQUE, password_hash text, display_name text,
                  created_at timestamptz)
auth_sessions    (id text PK  -- sha256 of the cookie token, user_id → users ON DELETE CASCADE,
                  expires_at timestamptz, created_at timestamptz)
student_projects (id serial PK, user_id int UNIQUE → users ON DELETE CASCADE,
                  current_session int, current_step text,   -- first unfinished step ("done" when all complete)
                  project_data jsonb DEFAULT '{}',      -- all answers (top-level keys, see lib/project-data.ts;
                                                        -- `structuredPlan` is a nested object, see §10b)
                  completed_steps jsonb DEFAULT '{}',   -- { stepId: ISO timestamp }
                  final_project_url text, completed boolean, submitted_at timestamptz,
                  created_at timestamptz, updated_at timestamptz)
```

- Saves use `project_data = project_data || $patch` (top-level merge) so each step only writes
  its own keys and never overwrites other steps.
- Each step can only write the keys it declares in `lib/course.ts`; values are type-checked and
  length-capped in `lib/project-data.ts`.
- `scripts/schema.sql` is idempotent (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`);
  re-running `db:init` never deletes data. The seed script upserts users only and never touches
  projects.

## 7. Authentication approach

- Accounts come from the instructor (`data/students.json`, format in
  `data/students.example.json`) via `npm run db:seed`.
- Passwords are hashed with Node's built-in `crypto.scrypt` (zero dependencies).
- Login creates a random 32-byte token; its SHA-256 is stored in `auth_sessions`, the raw token is
  set as an `httpOnly`, `sameSite=lax`, `secure` (in production) cookie for 30 days.
- `getCurrentUser()` joins cookie → session → user; expired/unknown sessions redirect to
  `/login?expired=1` (stale session message). Logout deletes the session row and cookie.
- No `SESSION_SECRET` is needed because sessions are opaque random tokens looked up server-side.

## 8. Data persistence

- All answers live in PostgreSQL; nothing critical is in `localStorage`.
- Step forms autosave ~1.2 s after typing stops, plus an explicit **Save** button and
  **Save & Continue** (validates the step's required fields and marks it complete).
- A visible status shows *Saving… / All changes saved / Save failed — retry*.
- Leaving a page with unsaved changes triggers a browser warning.

## 9. Progress & locking (`lib/progress.ts`)

- Steps are ordered globally (22 steps). Progress % = completed steps / total steps.
- Current step = first incomplete step.
- A step is accessible when it is completed or every earlier step is completed
  (sequential mode). A session is unlocked when its first step is accessible, so Session 2
  unlocks exactly when Session 1 is complete, and so on.
- Completed steps are always re-openable and editable.
- Change behaviour in one place: `LOCK_MODE` (`"sequential"` default, `"session"` = steps free
  inside unlocked sessions, `"open"` = everything open; env override `COURSE_LOCK_MODE`).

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

- Vercel (Next.js preset) + Neon PostgreSQL. Only env var: `DATABASE_URL`
  (optional `COURSE_LOCK_MODE`).
- `npm run db:init` then `npm run db:seed` against the production `DATABASE_URL`.
- Full instructions in `README.md`.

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
