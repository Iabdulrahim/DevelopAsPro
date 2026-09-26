# QIIB AI Banking Challenge Companion

**نادي الدولي الإسلامي للبرمجة – المستوى المتقدم** · built by CamelCode

A course companion for the 4-session QIIB Coding Club **Advanced Level**. It guides each student
from a banking problem to a deployed full-stack app and a final presentation:

| Session | Title | What the student produces |
|---|---|---|
| 1 | Think, Plan & Build the UI | Final idea, project plan, UI specification, frontend (via Codex) |
| 2 | Make It Full-Stack | Backend plan, database + APIs, all 3 features working |
| 3 | Test, Improve & Launch | Self/peer test results, fixes, final improvement, live Vercel URL |
| 4 | Present & Compete | Branded `.pptx` with QR code, practice guide, final submission |

The app does not call any AI. It stores each student's decisions, generates structured prompts
from them (to paste into ChatGPT or Codex), and reuses everything already saved — students never
retype their project.

**Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Neon PostgreSQL via `postgres` ·
`pptxgenjs` + `qrcode` for the presentation. One deployable app, no other services.

See [PROJECT_PLAN.md](PROJECT_PLAN.md) for the architecture and [PROGRESS.md](PROGRESS.md) for status.

---

## 1. Run locally

> Detailed beginner-friendly walkthrough with troubleshooting: **[HOW_TO_RUN.md](HOW_TO_RUN.md)**.

Requirements: Node.js 20.9+ and a PostgreSQL database (a free Neon database is easiest).

```bash
npm install
cp .env.example .env.local        # then put your DATABASE_URL in .env.local
npm run db:init                   # creates the tables (safe to re-run)
npm run db:seed                   # creates accounts from data/students.json (or the example file)
npm run dev                       # http://localhost:3000
```

Development accounts from `data/students.example.json`: **student01 / student01** and
**student02 / student02**. These are only created when you run `db:seed` without a
`data/students.json` file.

## 2. Student accounts (instructor)

There is no sign-up page. Accounts come from a JSON file that **you** keep:

1. Copy `data/students.example.json` to `data/students.json` (this file is git-ignored — never
   commit real passwords).
2. Add one entry per student:
   ```json
   [
     { "username": "ahmed.k", "password": "choose-a-password", "displayName": "Ahmed K." },
     { "username": "sara.m",  "password": "another-password",  "displayName": "Sara M." }
   ]
   ```
   Usernames: 3–40 characters, lowercase letters, digits, `.`, `_`, `-`. Passwords: at least 4 characters.
3. Run `npm run db:seed` (or `npm run db:seed -- path/to/other-file.json`).

- **Add students:** add entries and run `npm run db:seed` again.
- **Change a password or display name:** edit the entry and run `npm run db:seed` again.
- **Re-seeding is safe:** existing students are updated, new ones created, nothing is deleted, and
  **student projects are never touched**.
- Passwords are stored hashed (scrypt), so keep your JSON file as the reference list.

### Seeding the production (Neon) database

Run the commands from your computer with the production connection string:

```bash
# macOS / Linux / Git Bash
DATABASE_URL="postgresql://…neon.tech/neondb?sslmode=require" npm run db:init
DATABASE_URL="postgresql://…neon.tech/neondb?sslmode=require" npm run db:seed
```

```powershell
# Windows PowerShell
$env:DATABASE_URL="postgresql://…neon.tech/neondb?sslmode=require"; npm run db:init; npm run db:seed
```

(Or temporarily put the production URL in `.env.local`.) The scripts print which database host they use.

### Useful SQL for the instructor (Neon → SQL Editor)

```sql
-- Everyone's progress
SELECT u.username, u.display_name, p.current_session, p.current_step,   -- current_step = first unfinished step
       jsonb_object_keys_count.done AS steps_done, p.final_project_url, p.submitted_at, p.updated_at
FROM users u
LEFT JOIN student_projects p ON p.user_id = u.id
LEFT JOIN LATERAL (SELECT count(*) AS done FROM jsonb_object_keys(p.completed_steps)) jsonb_object_keys_count ON true
ORDER BY u.username;

-- Let a student redo one step (e.g. Session 3 Launch) — their answers are kept
UPDATE student_projects SET completed_steps = completed_steps - 's3-launch'
WHERE user_id = (SELECT id FROM users WHERE username = 'ahmed.k');

-- Remove a student completely (account + project)
DELETE FROM users WHERE username = 'ahmed.k';
```

Step ids are listed in `lib/course.ts`.

## 3. Deploy (Vercel + Neon)

1. **Create the database:** in [Neon](https://console.neon.tech) create a project → *Connect* →
   copy the **pooled** connection string (host contains `-pooler`).
2. **Set `DATABASE_URL`** locally (see above) for the next two steps.
3. **Initialise the tables:** `npm run db:init`.
4. **Seed the student accounts:** `npm run db:seed` (with your real `data/students.json`).
5. **Deploy:** push this repository to GitHub, then on [vercel.com/new](https://vercel.com/new)
   import it (framework preset: Next.js, no build settings to change).
6. **Add environment variables** in Vercel → Project → Settings → Environment Variables:
   - `DATABASE_URL` = the Neon pooled connection string (required)
   - `COURSE_LOCK_MODE` = `sequential` (optional, see below)

   Then redeploy.
7. **Test login** on the live URL with one student account.
8. **Verify persistence:** complete step 1.1, log out, log back in — the choice must still be there.
9. **Verify PPTX generation:** with a test account that reaches Session 4, press
   *Generate & Download PowerPoint* and open the file.

No other secrets are needed: sessions are random tokens stored in the database (httpOnly cookie).

## 4. Configuration

| Variable | Required | Meaning |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string (Neon pooled URL recommended) |
| `COURSE_LOCK_MODE` | no | `sequential` (default): steps open in order, so Session N+1 unlocks when Session N is complete. `session`: steps are free inside an unlocked session. `open`: everything is open. |

Completed steps are always re-openable in every mode.

## 5. The presentation file

`GET /api/presentation` builds a 16:9 deck (7 slides) from the student's saved project using the
CamelCode palette, official logo/wordmark and brand chevrons (images in `assets/ppt/`), with a QR code
to the live URL. Files are named `QIIB_AI_Banking_<Project>_<Student>.pptx`.

Slides use the brand font **Roboto**. If a computer doesn't have Roboto installed, PowerPoint
substitutes a similar font; install Roboto from `New - Brand Guideline CamelCode/fonts/english/` on
the presentation laptop for exact brand typography.

## 6. Languages (English / العربية)

Students switch the whole interface with the **العربية / English** button in the header (also on the
login page). The choice is stored in a cookie, so it survives refreshes and logout/login. Arabic uses a
right-to-left layout, Arabic prompts, and generates an Arabic (RTL) PowerPoint. The student's project is
the same in both languages — their own text is never translated.

To change any wording, edit `messages/en.ts` and `messages/ar.ts` (both must have the same keys —
`npm run typecheck` reports any missing Arabic text).

## 7. Checks

```bash
npm run lint
npm run typecheck
npm run build
```

## 8. Project structure

```
app/                     routes (login, dashboard, session overview, step pages, /api/presentation)
components/              UI (AppShell, PromptCard, Checklist, StatusBadge, …) and components/steps/*
lib/course.ts            sessions, steps, checklists, completion rules
lib/progress.ts          progress % and locking rules
lib/prompts/{en,ar}/     all prompt templates (session1–4) in English and Arabic
messages/{en,ar}.ts      all interface text in English and Arabic
lib/presentation/        slide content, practice guide, PPTX generator, brand theme
lib/auth.ts, lib/db.ts, lib/project.ts   server-only auth and persistence
scripts/                 schema.sql, db:init, db:seed
data/students.example.json
New - Brand Guideline CamelCode/   brand source of truth (do not modify)
```
