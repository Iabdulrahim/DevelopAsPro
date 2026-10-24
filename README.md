# App Studio by CamelCode

One web app that hosts CamelCode's guided coding courses. Each course takes students from an idea
to a designed, built, deployed web app and a final presentation, with ChatGPT and Codex as
assistants. App Studio never calls an AI API: it stores each student's decisions, generates
structured prompts from them, and reuses everything already saved — students never retype their project.

| Course | Units | What the student produces |
|---|---|---|
| **QIIB Advanced** · Banking Challenge (`qiib`) | 4 sessions, 22 steps | Banking idea, project plan, UI spec, full-stack app, live Vercel URL, competition `.pptx` |
| **ABP** · Build Your Own App (`abp`) | 5 workshops, 27 steps | Own app idea, 1–3 pages designed with the **App Builder** (layouts, components, colours, AI-generated UI designs), frontend, database (schema builder + diagram), API plan, backend, live app, `.pptx`, Project Blueprint + Codex package |

Students log in with accounts created by the admin. A student can be in one or both courses with
the same login; progress and data are completely separate per course.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Neon PostgreSQL via `postgres` ·
`pptxgenjs` + `qrcode`. One deployable app, no other services.

See [PROJECT_PLAN.md](PROJECT_PLAN.md) for the architecture and [PROGRESS.md](PROGRESS.md) for status.

---

## 1. Run locally

> Beginner-friendly walkthrough with troubleshooting: **[HOW_TO_RUN.md](HOW_TO_RUN.md)**.

Requirements: Node.js 20.9+ (22.15+ for `npm test`'s server tests) and a PostgreSQL database
(a free Neon database or a Neon **branch** is easiest — never test against production).

```bash
npm install
cp .env.example .env.local        # then put your DATABASE_URL in .env.local
npm run db:init                   # creates/upgrades the tables (safe to re-run)
ADMIN_PASSWORD='choose-a-strong-password' npm run db:admin   # creates the admin account once
npm run db:seed                   # optional: student accounts from data/students.json (or the example file)
npm run dev                       # http://localhost:3000
```

PowerShell: `$env:ADMIN_PASSWORD='…'; npm run db:admin; Remove-Item Env:ADMIN_PASSWORD`.

Log in as `admin` → you land on **/admin**. Students land on their course (or on *My Courses*
when they have several).

## 2. Accounts

### Admin

`npm run db:admin` creates the admin account (default username `admin`, override with
`ADMIN_USERNAME`; optional `ADMIN_DISPLAY_NAME`). The password is read only from the temporary
`ADMIN_PASSWORD` environment variable (at least 8 characters) and stored as a scrypt hash — never
put it in a file in the repository. Running the script again does **not** change an existing
admin's password; to set a new one deliberately: `ADMIN_PASSWORD='…' npm run db:admin -- --reset-password`.

### Students — admin dashboard (recommended)

`/admin` → choose a course → **Add Students**: type usernames and passwords (and optional names) in
the rows, add or remove rows, press **Create Accounts**. Empty rows are ignored; mistakes are shown
on the row and nothing is created until every row is valid (all-or-nothing). If a username already
exists, use **Add an existing student** to enrol that account in another course instead.

The student page (`/admin/students` → *Manage*) shows per-course progress and lets you add/remove
course enrollments (removing keeps the student's project), set a new password (old passwords are
never shown) and deactivate/activate the account.

Usernames: 3–40 characters (`a–z`, `0–9`, `.`, `_`, `-`). Passwords: at least 6 characters.

### Students — from a file

`npm run db:seed` reads `data/students.json` (git-ignored; format in `data/students.example.json`):

```json
[
  { "username": "ahmed.k", "password": "choose-a-password", "displayName": "Ahmed K.", "courses": ["qiib"] },
  { "username": "sara.m",  "password": "another-password",  "displayName": "Sara M.",  "courses": ["abp", "qiib"] }
]
```

`courses` defaults to `["qiib"]` (older files keep working). Re-seeding updates passwords and names,
(re)activates the listed enrollments, never deletes anything, never touches projects and never
changes admin accounts.

### Useful SQL for the instructor (Neon → SQL Editor)

```sql
-- Who is in which course
SELECT u.username, u.role, u.active, e.course_id, e.active AS enrolled
FROM users u LEFT JOIN course_enrollments e ON e.user_id = u.id ORDER BY u.username;

-- Let a QIIB student redo one step (answers are kept)
UPDATE student_projects SET completed_steps = completed_steps - 's3-launch'
WHERE user_id = (SELECT id FROM users WHERE username = 'ahmed.k');

-- Let an ABP student redo one step
UPDATE course_projects SET completed_steps = completed_steps - 'abp-deploy'
WHERE course_id = 'abp' AND user_id = (SELECT id FROM users WHERE username = 'sara.m');
```

Step ids: `lib/course.ts` (QIIB) and `lib/abp/course.ts` (ABP).

## 3. Deploy (Vercel + Neon)

### Upgrading the existing production database to App Studio

The live site deploys automatically from GitHub `main`. This version needs new database tables and
columns, so **upgrade the database first, then deploy**:

1. In Neon, create a backup branch of `production` (Branches → Create branch) — a free safety net.
2. With the production `DATABASE_URL` (the scripts print the host they connect to):
   ```bash
   DATABASE_URL="postgresql://…-pooler…neon.tech/neondb?sslmode=require" npm run db:init
   DATABASE_URL="…" ADMIN_PASSWORD='…' npm run db:admin
   ```
   `db:init` is additive and safe to re-run: it adds `users.role`/`users.active`,
   `course_enrollments`, `course_projects`, `abp_design_images`, and enrols every existing student in
   QIIB. Existing QIIB projects, progress and login sessions are not changed.
3. Merge/push to `main` (or redeploy in Vercel).
4. Smoke-test: admin login → `/admin`; an existing QIIB student still sees their progress; an old
   link like `/session/1/choose-problem` redirects; create a test ABP student and open Workshop 1.

### New installation

1. Create a Neon project → *Connect* → copy the **pooled** connection string.
2. `npm run db:init`, then `ADMIN_PASSWORD='…' npm run db:admin` with that `DATABASE_URL`.
3. Import the repository in Vercel (Next.js preset) and add `DATABASE_URL` (and optionally
   `COURSE_LOCK_MODE`) under Settings → Environment Variables. Deploy.

No other secrets are needed: sessions are random tokens stored in the database (httpOnly cookie).

## 4. Configuration

| Variable | Required | Meaning |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string (Neon pooled URL recommended) |
| `COURSE_LOCK_MODE` | no | `sequential` (default): steps open in order per course. `session`: steps are free inside an unlocked session/workshop. `open`: everything is open. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_DISPLAY_NAME` | only for `npm run db:admin` | Set them in the terminal for that one command; never commit them. |

## 5. Presentations, exports and images

- **QIIB:** `GET /api/presentation` → `QIIB_AI_Banking_<Project>_<Student>.pptx` (unchanged).
- **ABP:** `GET /api/abp/presentation` → `ABP_<App>_<Student>.pptx` (7 slides, CamelCode themes, the
  student's approved UI designs, QR code; no QIIB branding).
- **ABP Project Blueprint:** `/courses/abp/blueprint`, and `GET /api/abp/export?format=md|json|zip`.
  The ZIP (Codex package) holds the blueprint, the Codex prompts, the suggested SQL and only the
  approved design images.
- **ABP design images** are stored in PostgreSQL (`abp_design_images`, ≤ 3 MB each, one per page,
  at most 3 pages per student). Only PNG, JPEG and WebP are accepted (checked from the file bytes);
  only the student (and admins) can view them.

Slides use the brand fonts **Roboto** / **Montserrat-Arabic**; install them from
`New - Brand Guideline CamelCode/fonts/` on the presentation laptop for exact typography.

## 6. Languages (English / العربية)

Everyone can switch the whole interface (student and admin) with the **العربية / English** button.
The choice is a cookie and never changes saved data; student text is never translated. Arabic uses a
right-to-left layout, Arabic prompts and Arabic PowerPoints.

Text lives in `messages/en.ts` + `messages/ar.ts`, `messages/admin.{en,ar}.ts` and
`messages/abp.{en,ar}.ts` (same keys enforced by TypeScript and by `npm test`). Prompt templates live
in `lib/prompts/{en,ar}/`.

## 7. Checks

```bash
npm run lint
npm run typecheck
npm test          # unit tests + server PPTX tests
npm run build
```

## 8. Project structure

```
app/(course)/            student pages: /dashboard, /courses, /courses/[course]/…, blueprint
app/admin/               admin pages + admin server actions
app/api/                 presentation (QIIB), abp/presentation, abp/designs/[pageId], abp/export
components/              shared UI; components/steps (QIIB + registry); components/abp; components/admin
lib/courses.ts           course registry (+ lib/steps.ts types)
lib/course.ts            QIIB steps          lib/abp/*            ABP steps, data model, builders, blueprint
lib/progress.ts          per-course progress and locking
lib/access.ts            landing + course access rules
lib/auth.ts, lib/db.ts, lib/course-projects.ts, lib/enrollments.ts, lib/admin/*   server-only
lib/prompts/{en,ar}/     all prompt templates (QIIB sessions + ABP workshops)
lib/presentation/        QIIB + ABP slide content and PPTX generators
messages/                all interface text (English + Arabic)
scripts/                 schema.sql, db:init, db:seed, db:admin
tests/                   node:test suites (npm test)
New - Brand Guideline CamelCode/   brand source of truth (do not modify)
```
