/**
 * Session 2 — Make It Full-Stack.
 * Prompts S2-A … S2-D.
 */
import { val, type ProjectData } from "@/lib/project-data";
import { bankingProblem, features, numberedFeatures, projectContext, projectName, tidy, v } from "./common";

/** S2-A — Review the database/API parts of the plan (new ChatGPT conversation). */
export function promptS2A(d: ProjectData): string {
  return tidy(`We are now beginning the backend/full-stack stage of my QIIB AI Banking Challenge project.

Here is the final project context:

Project:
${projectName(d)}

Problem:
${bankingProblem(d)}

Solution:
${v(d, "solution")}

Features:
${numberedFeatures(d)}

PROJECT PLAN:
${v(d, "projectPlan")}

The frontend has already been built.

Review ONLY the database and API parts of this plan.

The course technical approach is intentionally simple:

Frontend:
React / Next.js

Backend/API:
Next.js Route Handlers

Database:
Neon PostgreSQL

The goal is NOT to introduce advanced backend architecture.

Help me verify:

1. Which database tables are actually necessary.
2. Important fields for each table.
3. Which API endpoints are actually necessary.
4. How each of my three main features uses the APIs/database.
5. Whether anything in the original backend plan can be simplified.

Do not add Prisma.
Do not add Supabase.
Do not add FastAPI.
Do not add unnecessary authentication.
Do not introduce extra technologies.

Discuss possible changes with me before finalizing them.`);
}

/** S2-B — Final backend plan (same conversation). */
export function promptS2B(): string {
  return `Based on the backend plan we finalized, output the final structure.

Use EXACTLY:

# FINAL BACKEND PLAN

## Database

### Table 1
Name:
Purpose:
Fields:

Repeat as necessary.

## APIs

For each API:

Method:
Route:
Purpose:
Input:
Output:
Database Table Used:

## Feature Data Flows

### Feature 1
Feature:
Frontend Action:
API:
Database Action:
Returned Result:
What User Sees:

### Feature 2
Feature:
Frontend Action:
API:
Database Action:
Returned Result:
What User Sees:

### Feature 3
Feature:
Frontend Action:
API:
Database Action:
Returned Result:
What User Sees:

## Implementation Order
1.
2.
3.
...

Keep everything as simple as possible.

Use:
Next.js Route Handlers
Neon PostgreSQL

Do not write code yet.`;
}

/** S2-C — Codex: implement database + APIs. */
export function promptS2C(d: ProjectData): string {
  return tidy(`You are implementing the backend/full-stack functionality of my existing banking application.

FIRST:
- inspect the repository;
- read AGENTS.md if it exists;
- read PROGRESS.md if it exists;
- inspect the current working frontend;
- preserve the existing UI.

PROJECT CONTEXT

${projectContext(d)}

FINAL PROJECT PLAN

${v(d, "projectPlan")}

FINAL BACKEND PLAN

${v(d, "backendPlan")}

TECHNICAL RULES

Use:
- existing Next.js project
- React frontend
- Next.js Route Handlers
- Neon PostgreSQL
- DATABASE_URL from environment variables

Do NOT add:
- Prisma
- Supabase
- FastAPI
- a second backend
- unnecessary packages

Create or reuse a simple database connection module such as:

lib/db.ts

Use the simplest correct SQL/database implementation.

YOUR TASK

1. Connect the application to Neon PostgreSQL.
2. Create the required database structure.
3. Implement the required API routes.
4. Connect the existing frontend to the APIs.
5. Replace mock persistence with real persistence where appropriate.
6. Do not redesign the UI.
7. Preserve the project's existing functionality.
8. Handle basic expected errors gracefully.
9. Update PROGRESS.md.

IMPORTANT:
FIRST make ONE feature work completely from end to end before attempting every remaining feature.

Target data flow:

Frontend
→ API
→ Database
→ API response
→ Frontend display

Run and test the application.

Do not claim completion until a complete end-to-end data flow works.`);
}

/** Returns the completed feature and the remaining ones, based on step S2.4. */
export function featureSplit(d: ProjectData): { completed: string; remaining: string[] } {
  const all = features(d);
  const idx = Number(val(d, "firstFeature")) - 1;
  if (idx < 0 || idx > 2) return { completed: "(choose your first completed feature in Step 4)", remaining: all };
  return { completed: all[idx], remaining: all.filter((_, i) => i !== idx) };
}

/** S2-D — Codex: complete the remaining core features. */
export function promptS2D(d: ProjectData): string {
  const { completed, remaining } = featureSplit(d);
  return tidy(`The first complete data flow in my application is now working.

Project:
${projectName(d)}

Completed feature:
${completed}

Remaining core features:
${remaining.map((f) => `- ${f}`).join("\n")}

Review the existing implementation before modifying anything.

Implement the remaining CORE features using the existing architecture.

Rules:

- preserve the working feature;
- preserve the existing UI;
- reuse the existing database connection;
- reuse the API patterns already established;
- do not redesign unrelated pages;
- do not add additional product features;
- test each feature after implementation;
- verify data persists;
- fix runtime/type errors;
- update PROGRESS.md.

After implementation, verify all three main features.`);
}
