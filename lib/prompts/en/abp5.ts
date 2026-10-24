/**
 * ABP Workshop 5 — Finish and Launch Your App. Prompts ABP-5A (fix & improve), ABP-5B (deploy),
 * ABP-5C (presentation practice), plus the README of the Codex project package.
 */
import { abpText, appFeatures, getFeatureStatus, getIdea, getPages, getSchema, type AbpData } from "@/lib/abp/data";
import { ABP_CHECKLISTS } from "@/lib/abp/course";
import { abp as t } from "@/messages/abp.en";
import { appName, ideaContext, STUDENT_NOTE, tidy } from "./abp-common";

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => `- ${l.replace(/^[-*•]\s*/, "")}`)
    .join("\n") || "- (nothing written)";

/** ABP-5A — Codex: fix bugs and improve from the student's test notes. */
export function promptA5A(d: AbpData): string {
  const failed = ABP_CHECKLISTS.selfTest.filter((id) => !(d.selfTest ?? []).includes(id)).map((id) => t.checklists.selfTest[id]);
  return tidy(`I tested my app "${appName(d)}". Please help me fix and improve it.

THE APP
${ideaContext(d)}

SELF-TEST CHECKS THAT DID NOT PASS
${failed.length ? failed.map((f) => `- ${f}`).join("\n") : "- (all checks passed)"}
${abpText(d, "selfTestNotes") ? `Notes: ${abpText(d, "selfTestNotes")}` : ""}

BUGS (things that break)
${lines(abpText(d, "testBugs"))}

CONFUSING PARTS
${lines(abpText(d, "testConfusing"))}

MISSING FUNCTIONALITY
${lines(abpText(d, "testMissing"))}

IMPROVEMENTS
${lines(abpText(d, "testImprovements"))}

${abpText(d, "remainingIssues") ? `KNOWN REMAINING ISSUES\n${lines(abpText(d, "remainingIssues"))}` : ""}

RULES
- Work in this order: 1) bugs, 2) confusing parts, 3) missing pieces that are small, 4) small improvements.
- If something is too big for the time left, say so and suggest a smaller version.
- Do not redesign the app and do not add new pages.
- After each fix, run the app and check that the main features still work.
- At the end, give me a short list of what you changed and how to test it.`);
}

/** ABP-5B — Codex: prepare the project for Vercel. */
export function promptA5B(d: AbpData): string {
  return tidy(`I want to deploy my app "${appName(d)}" on Vercel. Please prepare the project:

1. Run npm run build and fix every error and warning that would break the deployment.
2. Make sure no secret is in the code or in git: DATABASE_URL must only come from process.env. Check .gitignore includes .env*; keep a .env.example with placeholders only.
3. Make sure the database connection works on Vercel (Neon connection string with sslmode=require).
4. Check the package.json scripts (build, start) are standard for Next.js.
5. Tell me exactly which Environment Variables I must add in Vercel (names only — never the values).
6. Explain the steps to push to GitHub and import the project in Vercel, in simple words.`);
}

/** ABP-5C — ChatGPT: rehearse the final presentation. */
export function promptA5C(d: AbpData): string {
  const pages = getPages(d);
  const schema = getSchema(d);
  const status = getFeatureStatus(d);
  return tidy(`${STUDENT_NOTE}

I am going to present my app in the final ABP session. Please act as a friendly judge and help me practise.

MY APP
${ideaContext(d)}

Pages: ${pages.map((p) => p.name).join(", ") || "(none)"}
Database tables: ${schema?.tables.map((tb) => tb.name).join(", ") || "(none)"}
Feature status: ${appFeatures(d).map((f, i) => `${f} (${status[String(i + 1)] ?? "?"})`).join("; ") || "(none)"}
Live app: ${abpText(d, "liveUrl") || "(not deployed yet)"}

Please:
1. Ask me 6 questions, ONE at a time, like a judge would (problem, users, design decisions, how the data flows, what was hard, what I would add next).
2. After each answer, give me one short tip to make my answer clearer.
3. At the end, help me write a 60-second pitch for ${getIdea(d)?.appName || "my app"}.`);
}

/** README.md inside the Codex project package (ZIP). */
export function packageReadme(d: AbpData, files: { designs: string[] }): string {
  return tidy(`# ${appName(d)} — Codex project package

Created by App Studio (ABP — Build Your Own App) from your saved decisions.

## What is inside
- design/PROJECT_BLUEPRINT.md — everything you decided (idea, pages, layouts, colours, database, API, status).
- design/project-blueprint.json — the same blueprint as structured data.
- design/prompts/ — the Codex prompts for each workshop (copy them into Codex in order).
- design/schema.sql — the suggested SQL for your own Neon database.
${files.designs.length ? files.designs.map((f) => `- ${f} — an approved UI design`).join("\n") : "- (no approved design images yet)"}

## How to use it
1. Unzip this package into the root folder of YOUR app project (so you get a design/ folder).
2. Open the project in VS Code and open Codex.
3. Paste the prompt for the workshop you are in (start with design/prompts/01-frontend.md).
4. Never put passwords or connection strings in this folder — they belong only in .env.local and in Vercel.`);
}
