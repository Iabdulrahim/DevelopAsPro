/**
 * ABP Workshop 4 — Make Your App Work. Prompts ABP-4A (API routes), ABP-4B (connect pages), ABP-4C (main feature).
 */
import { abpText, appFeatures, type AbpData } from "@/lib/abp/data";
import { apiContext, appName, ideaContext, pageRoutes, pagesContext, schemaContext, tidy } from "./abp-common";

/** The main feature chosen in Step 4.4 (or a placeholder). */
export function coreFeatureName(d: AbpData): string {
  const n = Number(abpText(d, "coreFeature"));
  return appFeatures(d)[n - 1] ?? "(choose your main feature in Step 4.4)";
}

/** ABP-4A — Codex: Next.js Route Handlers + database queries for the API plan. */
export function promptA4A(d: AbpData): string {
  return tidy(`You are helping a student build the BACKEND of their app "${appName(d)}" for the ABP course.
Work in THIS repository. Inspect it first: the frontend already exists and lib/db.ts (or similar) already connects to Neon PostgreSQL.

THE APP
${ideaContext(d)}

DATABASE (already created)
${schemaContext(d)}

API PLAN (designed by the student)
${apiContext(d)}

YOUR TASK
Implement every route in the API plan as Next.js Route Handlers (app/api/.../route.ts):
- Use the existing database helper and parameterised SQL queries only.
- Validate the input of every POST / PUT / PATCH request (required fields, types, length). Return 400 with a short, friendly message when it is wrong.
- Return 404 when an item does not exist, and 500 with a friendly message if something unexpected fails (log the real error on the server only).
- Return JSON. Keep each route small and readable.
- Do not add authentication, an ORM or another backend. Do not change the pages yet.

WHEN YOU FINISH
- Test every route (for example with the browser for GET and a small fetch or curl for the others) and show me the results.
- Explain in simple words what each route does.`);
}

/** ABP-4B — Codex: connect the pages to the API instead of sample data. */
export function promptA4B(d: AbpData): string {
  return tidy(`Now connect the pages of my app "${appName(d)}" to the API routes, so the app uses the real database instead of sample data.

PAGES
${pagesContext(d, { routes: true })}

API ROUTES
${apiContext(d)}

YOUR TASK
- Replace the sample data with requests to the API routes (fetch). Load data when a page opens and refresh the list after adding, changing or deleting.
- Show a loading state while data loads, and a clear friendly message when a request fails.
- Disable a button while its request is running so it cannot be sent twice.
- Keep the design exactly the same. Remove the sample-data file only when nothing uses it anymore.
- Routes in the app: ${pageRoutes(d).join(", ") || "/"}.

WHEN YOU FINISH
- Run the app, create an item, refresh the page and check it is still there.
- Tell me which features now use real data and what is still missing.`);
}

/** ABP-4C — Codex: finish the main feature end-to-end first. */
export function promptA4C(d: AbpData): string {
  return tidy(`Let's make ONE feature of my app "${appName(d)}" work completely before anything else.

MAIN FEATURE
${coreFeatureName(d)}

THE APP
${ideaContext(d)}

RELATED API ROUTES
${apiContext(d)}

DATABASE
${schemaContext(d)}

Make this feature work end-to-end:
user action on the page → API route → database → API response → the page shows the result → the data is still there after a refresh.

Rules:
- Focus only on this feature. Do not start other features.
- Fix whatever is missing on the page, in the API route or in the query.
- Handle empty input and errors with friendly messages.
- Test it step by step and tell me exactly how to test it myself.`);
}
