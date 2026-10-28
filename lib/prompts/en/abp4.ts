/**
 * ABP Workshop 4 — Make Your App Work. Prompts ABP-4P (plan the API routes, ChatGPT), ABP-4J (the same as JSON,
 * emergency help in Step 4.2), ABP-4A (API routes),
 * ABP-4B (connect pages), ABP-4C (main feature).
 */
import { API_JSON_TEMPLATE, API_LIMITS, API_METHODS, METHOD_EMOJI, type ApiMethod } from "@/lib/abp/api-plan";
import { abpText, appFeatures, getSchema, type AbpData } from "@/lib/abp/data";
import { apiContext, appName, ideaContext, pageRoutes, pagesContext, schemaContext, STUDENT_NOTE, tidy } from "./abp-common";
import { abp as t } from "@/messages/abp.en";

/** The main feature chosen in Step 4.4 (or a placeholder). */
export function coreFeatureName(d: AbpData): string {
  const n = Number(abpText(d, "coreFeature"));
  return appFeatures(d)[n - 1] ?? "(choose your main feature in Step 4.4)";
}

/** Shared start of ABP-4P and ABP-4J: the app, its pages and its database, and the task. */
function routesContext(d: AbpData): string {
  return `${STUDENT_NOTE}

I am planning the API routes of my app "${appName(d)}". The app is built with Next.js and a PostgreSQL database.

MY APP
${ideaContext(d)}

PAGES
${pagesContext(d)}

MY DATABASE (already planned)
${schemaContext(d)}

YOUR TASK
Suggest the SMALLEST set of API routes my main features need (usually 3 to 8). Each route does one job.`;
}

/** ABP-4J — ChatGPT (emergency help in Step 4.2): the same routes as strict JSON, imported into the route cards. */
export function promptA4J(d: AbpData): string {
  const tables = (getSchema(d)?.tables ?? []).map((x) => x.name).filter(Boolean);
  return tidy(`${routesContext(d)}

Answer with ONLY one JSON object.
Put the JSON inside ONE code block that starts with \`\`\`json and ends with \`\`\`, so I can press the code block's "Copy code" button and copy only the JSON.
Write nothing outside the code block — no text before or after it.
Inside the code block: plain JSON only — no Markdown, straight double quotes (") only (no “ ” or « »), no comments and no trailing commas.
Use EXACTLY these keys (keep the keys in English). Put one object per route in "endpoints":

${API_JSON_TEMPLATE}

Rules:
- "method": exactly one of ${API_METHODS.join(", ")}. GET reads data, POST creates, PUT changes one item, DELETE removes one item.
- "route": starts with /api/, lowercase, no spaces. For ONE item use [id], e.g. /api/tasks/[id]. Do not put the method inside the route.
- "table": the exact name of the table this route works with — one of: ${tables.length ? tables.join(", ") : "(my tables)"}. Use "" if it uses no table.
- "purpose": what the route does, in one short sentence.
- "inputs": what the page sends, e.g. { title, due_date } or "id (in the route)". Use "—" when it sends nothing.
- "outputs": what comes back, e.g. tasks[] or "the new task".
- The same method + route must not appear twice. At most ${API_LIMITS.max} routes.
- Use plain text values (no Markdown). Do not add any other keys.`);
}

/** ABP-4P — ChatGPT: suggest the app's API routes as route cards (the same fields as the cards in Step 4.2). */
export function promptA4P(d: AbpData): string {
  const tables = (getSchema(d)?.tables ?? []).map((x) => x.name).filter(Boolean);
  const l = t.api;
  const example = tables[0] || "tasks";
  return tidy(`${routesContext(d)}

Show EVERY route as its own card: a small two-column Markdown table, exactly like this example (same labels, same order):

${routeCard(1, "GET", `/api/${example}`, example, l)}

Rules:
- Method: exactly one of ${API_METHODS.map((m) => `${METHOD_EMOJI[m]} ${m}`).join(", ")}. GET reads data, POST creates, PUT changes one item, DELETE removes one item. Put the coloured circle before the method, in the card title and in the "${l.method}" row.
- ${l.route}: starts with /api/, lowercase, no spaces. For ONE item use [id], e.g. /api/${example}/[id]. Write it as code (between backticks).
- ${l.table}: the exact name of the table the route works with — one of: ${tables.length ? tables.join(", ") : "(my tables)"}. Write "—" if it uses no table.
- ${l.purpose}: one short sentence.
- ${l.inputs}: e.g. { title, due_date } or "id (in the route)". Write "—" when the page sends nothing.
- ${l.outputs}: e.g. ${example}[] or "the new item".
- Number the cards (${l.endpointN(1)}, ${l.endpointN(2)}, …). The same method + route must not appear twice. At most ${API_LIMITS.max} routes.
- Never use the "|" character inside a cell.
- Before the cards write ONE short sentence. After the cards write nothing else.
- If I ask for changes, show ALL the cards again in the same format.`);
}

/** One route card as a two-column Markdown table (title row = route number, method and route). */
function routeCard(n: number, method: ApiMethod, route: string, table: string, l: typeof t.api): string {
  const e = METHOD_EMOJI[method];
  return `| ${l.endpointN(n)} | ${e} \`${method}\` \`${route}\` |
|---|---|
| **${l.method}** | ${e} ${method} |
| **${l.route}** | \`${route}\` |
| **${l.table}** | ${table} |
| **${l.purpose}** | (one short sentence) |
| **${l.inputs}** | — |
| **${l.outputs}** | ${table}[] |`;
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
- Validate the input of every POST / PUT request (required fields, types, length). Return 400 with a short, friendly message when it is wrong.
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
