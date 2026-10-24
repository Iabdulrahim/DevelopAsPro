/**
 * ABP Workshop 3 — Design and Connect Your Database. Prompts ABP-3A (ChatGPT) and ABP-3B (Codex).
 */
import { abpText, getPages, type AbpData } from "@/lib/abp/data";
import { appName, ideaContext, schemaContext, schemaSql, STUDENT_NOTE, tidy } from "./abp-common";

/** ABP-3A — ChatGPT: identify the data the app must remember. */
export function promptA3A(d: AbpData): string {
  const pages = getPages(d);
  return tidy(`${STUDENT_NOTE}

I am planning the DATABASE for my app. Help me find out what data it needs — without making it complicated.

MY APP
${ideaContext(d)}

PAGES
${pages.length ? pages.map((p, i) => `${i + 1}. ${p.name} — ${p.purpose}`).join("\n") : "(not planned yet)"}

MY FIRST THOUGHTS
- Information the app should remember: ${abpText(d, "dataRemember") || "(not sure yet)"}
- Records users create: ${abpText(d, "dataRecords") || "(not sure yet)"}
- Must still be there after a refresh: ${abpText(d, "dataPersist") || "(not sure yet)"}

Please:
1. Explain in 2–3 simple sentences what a table, a field and a primary key are, using my app as the example.
2. Suggest the SMALLEST set of tables my app needs (usually 1–3), each with its fields and a simple type (text, whole number, decimal, yes/no, date & time, ID).
3. Mark the primary key of each table (usually "id") and any one-to-many relationship between tables (e.g. one list has many tasks → tasks.list_id).
4. Use lowercase_snake_case English names for tables and fields (e.g. tasks, due_date), even if we talk in another language.
5. Tell me what NOT to store yet (things that make the project too big).

Do not write code. I will build the tables myself in App Studio.`);
}

/** ABP-3B — Codex: create the tables in Neon PostgreSQL and connect the app. */
export function promptA3B(d: AbpData): string {
  return tidy(`You are helping a student connect their app "${appName(d)}" to a Neon PostgreSQL database for the ABP course.
Work in THIS repository — the student's own Next.js app. Inspect it first and keep the existing frontend working.

THE APP
${ideaContext(d)}

DATABASE PLAN (designed by the student)
${schemaContext(d)}

SUGGESTED SQL
\`\`\`sql
${schemaSql(d)}
\`\`\`

YOUR TASK
1. The student has created a Neon project and put its connection string in .env.local as DATABASE_URL. Never print, log or commit it. Make sure .env* files are in .gitignore and add a .env.example with a placeholder.
2. Add ONE small database helper (for example lib/db.ts) using a simple PostgreSQL client for Neon (such as the "postgres" package or "@neondatabase/serverless"). Use parameterised queries only — never build SQL from user input with string concatenation.
3. Save the SQL above as db/schema.sql (fix any obvious problems and explain them) and add a script (for example "npm run db:setup") that runs it against DATABASE_URL. Make it safe to run again (CREATE TABLE IF NOT EXISTS).
4. Run the script so the tables exist, then insert ONE sample row and read it back to prove the connection works. Show me how to check the tables in the Neon console.
5. Do NOT change the pages yet and do NOT build API routes yet — that is Workshop 4.

RULES
- Keep the plan: same tables and fields. If something must change, explain why in simple words.
- No ORM (no Prisma), no Supabase, no extra backend server.
- Explain what you did in short steps a beginner can follow.`);
}
