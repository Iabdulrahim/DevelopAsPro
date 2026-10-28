/**
 * ABP Workshop 4 · Step 2 — the student's API plan (structured, editable). Stored under `apiPlan`.
 * The ABP-4P ChatGPT prompt shows suggested routes as cards with the same fields (typed in by the student).
 * Emergency help (small "Need help?" link in Step 4.2): the ABP-4J prompt returns the same routes as strict JSON
 * (API_JSON_TEMPLATE, fixed English keys) → importApiPlan → the route cards.
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { extractJsonObject, isObject, normaliseAiText, str, unwrapSingle } from "../json-import";
import type { AbpSchema, AbpTable } from "./database";
import { newId } from "./database";
import type { ImportResult } from "./idea";
import { isOneOf } from "./options";

/** PATCH is not offered (beginners use PUT to change an item); a saved PATCH is read as PUT. */
export const API_METHODS = ["GET", "POST", "PUT", "DELETE"] as const;
export type ApiMethod = (typeof API_METHODS)[number];

/** Coloured circle per method in ChatGPT's route cards — the same colours as the method buttons in Step 4.2. */
export const METHOD_EMOJI: Record<ApiMethod, string> = { GET: "🟢", POST: "🟠", PUT: "🔵", DELETE: "🔴" };

export type AbpEndpoint = {
  id: string;
  method: ApiMethod;
  route: string;
  purpose: string;
  inputs: string;
  outputs: string;
  /** Related table id from dbSchema ("" = none). */
  tableId: string;
};

export type AbpApiPlan = { endpoints: AbpEndpoint[] };

/** `soft` = more than this many endpoints shows a "keep it small" hint. */
export const API_LIMITS = { max: 12, soft: 8, route: 120, text: 500 } as const;

export const ROUTE = /^\/api(\/[A-Za-z0-9_\-[\]:.]+)+$/;

export const newEndpoint = (): AbpEndpoint => ({ id: newId("ep"), method: "GET", route: "/api/", purpose: "", inputs: "", outputs: "", tableId: "" });

/** Methods that work on ONE item, so their route usually ends with /[id]. */
export const ITEM_METHODS: readonly ApiMethod[] = ["PUT", "DELETE"];

/** Suggested route for a table: /api/<table> (or /api/<table>/[id] for one item). */
export function routeForTable(tableName: string, method: ApiMethod): string {
  const base = `/api/${(tableName || "items").replace(/_/g, "-")}`;
  return ITEM_METHODS.includes(method) ? `${base}/[id]` : base;
}

/** The exact JSON embedded in the English AND Arabic ABP-4J prompts (keys never translated). */
export const API_JSON_TEMPLATE = JSON.stringify(
  { endpoints: [{ method: "GET", route: "/api/...", table: "", purpose: "", inputs: "", outputs: "" }] },
  null,
  2,
);

export function coerceApiPlan(value: unknown): AbpApiPlan | null {
  if (!isObject(value)) return null;
  const used = new Set<string>();
  const endpoints = (Array.isArray(value.endpoints) ? value.endpoints.filter(isObject) : []).slice(0, API_LIMITS.max).map((e, i) => {
    let id = typeof e.id === "string" && /^[a-z0-9][a-z0-9_-]{0,23}$/.test(e.id) ? e.id : `ep-${i + 1}`;
    while (used.has(id)) id = `${id}x`;
    used.add(id);
    const raw = typeof e.method === "string" ? e.method.toUpperCase() : "";
    const method = raw === "PATCH" ? "PUT" : raw;
    return {
      id,
      method: isOneOf(API_METHODS, method) ? method : "GET",
      route: str(e.route, API_LIMITS.route).replace(/\s+/g, ""),
      purpose: str(e.purpose, API_LIMITS.text),
      inputs: str(e.inputs, API_LIMITS.text),
      outputs: str(e.outputs, API_LIMITS.text),
      tableId: typeof e.tableId === "string" ? e.tableId.slice(0, 24) : "",
    };
  });
  return { endpoints };
}

export type ApiIssue =
  | { code: "none" }
  | { code: "route"; index: number; problem: "missing" | "invalid" | "duplicate" }
  | { code: "purpose"; index: number }
  | { code: "table"; index: number };

export function apiPlanIssues(plan: AbpApiPlan, schema: AbpSchema | null): ApiIssue[] {
  const issues: ApiIssue[] = [];
  if (!plan.endpoints.length) issues.push({ code: "none" });
  const seen = new Set<string>();
  plan.endpoints.forEach((e, index) => {
    if (!e.route || e.route === "/api/") issues.push({ code: "route", index, problem: "missing" });
    else if (!ROUTE.test(e.route)) issues.push({ code: "route", index, problem: "invalid" });
    else {
      const key = `${e.method} ${e.route.toLowerCase()}`;
      if (seen.has(key)) issues.push({ code: "route", index, problem: "duplicate" });
      seen.add(key);
    }
    if (!e.purpose) issues.push({ code: "purpose", index });
    if (e.tableId && !schema?.tables.some((t) => t.id === e.tableId)) issues.push({ code: "table", index });
  });
  return issues;
}

export function describeApiIssue(issue: ApiIssue, m: Messages): string {
  const t = m.abp.api.issues;
  if (issue.code === "none") return t.none;
  if (issue.code === "purpose") return t.purpose(issue.index + 1);
  if (issue.code === "table") return t.table(issue.index + 1);
  return t.route[issue.problem](issue.index + 1);
}

export type CrudLabels = Messages["abp"]["api"]["crud"];

/** Beginner-friendly starting endpoints for one table (the student keeps only what they need). */
export function crudSuggestions(table: AbpTable, l: CrudLabels): AbpEndpoint[] {
  const name = table.name || "items";
  const base = routeForTable(name, "GET");
  const make = (method: ApiMethod, route: string, purpose: string, inputs: string, outputs: string): AbpEndpoint => ({
    id: newId("ep"),
    method,
    route,
    purpose,
    inputs,
    outputs,
    tableId: table.id,
  });
  const fields = table.fields.filter((f) => !f.primaryKey && f.name !== "created_at").map((f) => f.name);
  const body = fields.length ? `{ ${fields.join(", ")} }` : "{ … }";
  return [
    make("GET", base, l.list(name), "—", `${name}[]`),
    make("POST", base, l.create(name), body, l.newRow(name)),
    make("PUT", `${base}/[id]`, l.update(name), body, l.updatedRow(name)),
    make("DELETE", `${base}/[id]`, l.remove(name), l.idInUrl, "{ ok: true }"),
  ];
}

// ---------------------------------------------------------------------------
// Emergency help: ABP-4J JSON → the route cards
// ---------------------------------------------------------------------------

export type ApiImportIssue = ApiIssue | { code: "count"; found: number };

/** "GET /api/tasks" written as the route → split; {id} or :id → [id] (the form the app uses). */
function cleanRoute(raw: string): { method?: string; route: string } {
  let route = raw.replace(/\s+/g, " ").trim();
  let method: string | undefined;
  const combined = route.match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\S.*)$/i);
  if (combined) [, method, route] = combined;
  route = route
    .replace(/\s+/g, "")
    .replace(/\{([A-Za-z0-9_]+)\}/g, "[$1]")
    .replace(/\/:([A-Za-z0-9_]+)/g, "/[$1]");
  if (route.startsWith("api/")) route = `/${route}`;
  return { method, route };
}

/**
 * PARSE → VALIDATE → NORMALISE (atomic). Table NAMES from ChatGPT are matched to the student's
 * tables (case-insensitive); an unknown or empty table becomes "No table".
 */
export function importApiPlan(raw: string, schema: AbpSchema | null): ImportResult<AbpApiPlan, ApiImportIssue> {
  const text = normaliseAiText(raw);
  if (!text) return { ok: false, stage: "empty", issues: [] };
  const { found, value } = extractJsonObject(text, (v) => Array.isArray(v.endpoints) || Object.values(v).some((x) => isObject(x) && Array.isArray(x.endpoints)));
  if (!value) return { ok: false, stage: found ? "parse" : "extract", issues: [] };
  const list = (unwrapSingle(value, "endpoints").endpoints as unknown[]).filter(isObject);
  if (!list.length || list.length > API_LIMITS.max) return { ok: false, stage: "validate", issues: [list.length ? { code: "count", found: list.length } : { code: "none" }] };
  const tables = schema?.tables ?? [];
  const endpoints = list.map((e) => {
    const { method, route } = cleanRoute(typeof e.route === "string" ? e.route : "");
    const tableName = str(e.table, 60).toLowerCase();
    return {
      method: typeof e.method === "string" && e.method.trim() ? e.method.trim() : (method ?? ""),
      route,
      purpose: e.purpose,
      inputs: e.inputs,
      outputs: e.outputs,
      tableId: tables.find((t) => t.name.toLowerCase() === tableName)?.id ?? "",
    };
  });
  const plan = coerceApiPlan({ endpoints }) as AbpApiPlan;
  plan.endpoints = plan.endpoints.map((e) => ({ ...e, id: newId("ep") }));
  const issues = apiPlanIssues(plan, schema);
  if (issues.length) return { ok: false, stage: "validate", issues };
  return { ok: true, value: plan };
}

export function describeApiImportIssue(issue: ApiImportIssue, m: Messages): string {
  return issue.code === "count" ? m.abp.api.issues.count(issue.found, API_LIMITS.max) : describeApiIssue(issue, m);
}
