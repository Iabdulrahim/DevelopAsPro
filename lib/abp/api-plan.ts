/**
 * ABP Workshop 4 · Step 2 — the student's API plan (structured, editable). Stored under `apiPlan`.
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { isObject, str } from "../json-import";
import type { AbpSchema, AbpTable } from "./database";
import { newId } from "./database";
import { isOneOf } from "./options";

export const API_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export type ApiMethod = (typeof API_METHODS)[number];

export type AbpEndpoint = {
  id: string;
  feature: string;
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

export const newEndpoint = (): AbpEndpoint => ({ id: newId("ep"), feature: "", method: "GET", route: "/api/", purpose: "", inputs: "", outputs: "", tableId: "" });

export function coerceApiPlan(value: unknown): AbpApiPlan | null {
  if (!isObject(value)) return null;
  const used = new Set<string>();
  const endpoints = (Array.isArray(value.endpoints) ? value.endpoints.filter(isObject) : []).slice(0, API_LIMITS.max).map((e, i) => {
    let id = typeof e.id === "string" && /^[a-z0-9][a-z0-9_-]{0,23}$/.test(e.id) ? e.id : `ep-${i + 1}`;
    while (used.has(id)) id = `${id}x`;
    used.add(id);
    const method = typeof e.method === "string" ? e.method.toUpperCase() : "";
    return {
      id,
      feature: str(e.feature, 200),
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
  const base = `/api/${name.replace(/_/g, "-")}`;
  const make = (method: ApiMethod, route: string, purpose: string, inputs: string, outputs: string): AbpEndpoint => ({
    id: newId("ep"),
    feature: "",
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
    make("PATCH", `${base}/[id]`, l.update(name), body, l.updatedRow(name)),
    make("DELETE", `${base}/[id]`, l.remove(name), l.idInUrl, "{ ok: true }"),
  ];
}
