# How to Run App Studio

Step-by-step guide to run the **QIIB AI Banking Challenge Companion** on your own computer.
It takes about 10 minutes the first time.

---

## 1. What you need

| Requirement | How to check | Where to get it |
|---|---|---|
| **Node.js 20.9 or newer** | `node -v` | [nodejs.org](https://nodejs.org) (LTS version) |
| **A PostgreSQL database** | — | A free [Neon](https://console.neon.tech) database (recommended) |
| A terminal | — | Windows: PowerShell or Git Bash · macOS/Linux: Terminal |

Any PostgreSQL database works. Neon is recommended because it is the one used in production.

---

## 2. Get a database connection string (Neon)

1. Sign in at [console.neon.tech](https://console.neon.tech) and create a project.
2. Click **Connect**.
3. Copy the connection string. It looks like:
   ```
   postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
   ```
   Keep it private — it works like a password.

---

## 3. Install and configure

Open a terminal **in the project folder**, then:

```bash
npm install
```

Create your environment file from the template:

```bash
# macOS / Linux / Git Bash
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

Open `.env.local` in an editor and paste your connection string:

```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require"
```

`.env.local` is ignored by git, so your connection string is never committed.

---

## 4. Create the tables

```bash
npm run db:init
```

Expected output:

```
→ Using database ep-xxxx-pooler.REGION.aws.neon.tech/neondb
✔ Database ready. 0 user account(s) currently exist.
```

Safe to run again at any time — it never deletes data.

---

## 4b. Create the admin account

Run this once. The password is only read from the environment for this one command — do not save
it in any file:

```bash
# macOS / Linux / Git Bash
ADMIN_PASSWORD='choose-a-strong-password' npm run db:admin
```

```powershell
# Windows PowerShell
$env:ADMIN_PASSWORD='choose-a-strong-password'; npm run db:admin; Remove-Item Env:ADMIN_PASSWORD
```

Log in as `admin` at http://localhost:3000/login — you land on **/admin**, where **Add Students**
creates accounts for QIIB Advanced or ABP (no file needed). Running the command again never changes
the existing admin password (add `-- --reset-password` only when you really want a new one).

## 5. Create student accounts

**For a quick test**, just run:

```bash
npm run db:seed
```

This creates the two development accounts from `data/students.example.json`:

| Username | Password |
|---|---|
| `student01` | `student01` |
| `student02` | `student02` |

**For the real class**, create `data/students.json` (copy the example file) with one entry per student, then run `npm run db:seed` again:

```json
[
  { "username": "ahmed.k", "password": "choose-a-password", "displayName": "Ahmed K." },
  { "username": "sara.m",  "password": "another-password",  "displayName": "Sara M." }
]
```

- Usernames: 3–40 characters, lowercase letters, digits, `.` `_` `-`
- Passwords: at least 4 characters
- Re-running the seed updates passwords and names and adds new students. It never deletes anyone and never touches student work.
- `data/students.json` is git-ignored — never commit real passwords.

---

## 6. Start the app

```bash
npm run dev
```

Open **http://localhost:3000** and log in with one of the accounts from step 5.

Stop the app with **Ctrl + C** in the terminal.

---

## 7. Run the production version locally (optional)

To test exactly what will run on Vercel:

```bash
npm run build
npm run start
```

Then open **http://localhost:3000**.

---

## 8. Check the code before deploying

```bash
npm run lint        # code style
npm run typecheck   # TypeScript errors
npm run build       # production build
```

All three should finish without errors.

---

## Quick reference

| Command | What it does |
|---|---|
| `npm install` | Installs dependencies (first time, or after pulling changes) |
| `npm run db:init` | Creates/updates database tables (safe to repeat) |
| `npm run db:seed` | Creates/updates student accounts |
| `npm run db:seed -- path/to/file.json` | Seeds accounts from a different file |
| `npm run dev` | Starts the app for development at http://localhost:3000 |
| `npm run build` then `npm run start` | Builds and runs the production version |

### Optional setting

Add to `.env.local` to change how steps unlock:

```env
COURSE_LOCK_MODE=sequential   # default — steps open in order
# COURSE_LOCK_MODE=session    # all steps open inside an unlocked session
# COURSE_LOCK_MODE=open       # everything open
```

Restart `npm run dev` after changing `.env.local`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `✖ DATABASE_URL is not set` when running `db:init` / `db:seed` | `.env.local` is missing or the line is misspelled. Check step 3. |
| Login page says **"We can't reach the course database"** | The connection string is wrong or the database is paused/offline. Check it in the Neon dashboard, update `.env.local`, restart `npm run dev`. |
| Login says **"Incorrect username or password"** | Run `npm run db:seed` and use an account from your JSON file. Usernames are lowercase. |
| `relation "users" does not exist` | Run `npm run db:init` first. |
| **Port 3000 is already in use** | Run on another port: `npm run dev -- -p 3001` and open http://localhost:3001 |
| `node` is not recognised / version too old | Install Node.js 20.9+ (LTS) from nodejs.org and open a new terminal. |
| The PowerPoint uses a different font | Install **Roboto** from `New - Brand Guideline CamelCode/fonts/english/` on the computer that opens the slides. |

---

To put the app online for students (Vercel + Neon), see **section 3 of [README.md](README.md)**.
