/**
 * ABP Workshop 1 · Steps 3–4 — the page plan (1 to 3 pages) and each page's layout.
 * Smaller sibling of the QIIB Final Project Plan: pages only, no database or API sections
 * (those are planned in Workshops 3 and 4).
 *
 * Every page has a stable `id` so uploaded design images, layouts and approvals stay attached
 * to the right page when pages are renamed or re-imported.
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { extractJsonObject, isObject, normaliseAiText, str, strList } from "../json-import";
import type { ImportResult } from "./idea";
import { isOneOf, LAYOUTS, UI_COMPONENTS, type LayoutId, type UiComponentId } from "./options";

export type AbpPage = {
  id: string;
  name: string;
  purpose: string;
  importantContent: string[];
  features: string[];
  userActions: string[];
};

export type AbpPagePlan = { pages: AbpPage[] };

export const PAGE_LIMITS = { min: 1, max: 3, name: 60, text: 800, item: 200, maxItems: 12 } as const;

export const PAGE_ID = /^[a-z0-9][a-z0-9_-]{0,23}$/;

/** The exact JSON embedded in the English AND Arabic ABP-1D prompts (keys never translated). */
export const PAGES_JSON_TEMPLATE = JSON.stringify(
  { pages: [{ name: "", purpose: "", importantContent: [""], features: [""], userActions: [""] }] },
  null,
  2,
);

export function newPageId(existing: string[] = []): string {
  for (;;) {
    const id = `pg-${Math.random().toString(36).slice(2, 8)}`;
    if (!existing.includes(id)) return id;
  }
}

export const emptyPage = (id: string): AbpPage => ({ id, name: "", purpose: "", importantContent: [], features: [], userActions: [] });

const list = (v: unknown) => strList(v, { max: PAGE_LIMITS.item, maxItems: PAGE_LIMITS.maxItems });

/** Any value → a well-formed page plan, or null. Ids are validated and made unique (deterministically). */
export function coercePagePlan(value: unknown): AbpPagePlan | null {
  if (!isObject(value)) return null;
  const raw = Array.isArray(value.pages) ? value.pages.filter(isObject).slice(0, PAGE_LIMITS.max) : [];
  const used = new Set<string>();
  const pages = raw.map((o, i) => {
    let id = typeof o.id === "string" && PAGE_ID.test(o.id) ? o.id : `page-${i + 1}`;
    for (let n = 2; used.has(id); n++) id = `page-${i + 1}-${n}`;
    used.add(id);
    return {
      id,
      name: str(o.name, PAGE_LIMITS.name),
      purpose: str(o.purpose, PAGE_LIMITS.text),
      importantContent: list(o.importantContent),
      features: list(o.features),
      userActions: list(o.userActions),
    };
  });
  return { pages };
}

export type PageIssue =
  | { code: "count"; found: number }
  | { code: "missing"; index: number; field: "name" | "purpose" }
  | { code: "duplicate"; index: number };

export function pageIssues(plan: AbpPagePlan): PageIssue[] {
  const issues: PageIssue[] = [];
  if (plan.pages.length < PAGE_LIMITS.min || plan.pages.length > PAGE_LIMITS.max) issues.push({ code: "count", found: plan.pages.length });
  const seen = new Set<string>();
  plan.pages.forEach((p, index) => {
    if (!p.name) issues.push({ code: "missing", index, field: "name" });
    if (!p.purpose) issues.push({ code: "missing", index, field: "purpose" });
    const key = p.name.toLowerCase();
    if (key && seen.has(key)) issues.push({ code: "duplicate", index });
    seen.add(key);
  });
  return issues;
}

/**
 * PARSE → VALIDATE → NORMALISE (atomic). Page ids of `existing` are reused by position so a
 * re-import keeps designs attached; changed pages are later flagged for design review.
 */
export function importPages(raw: string, existing: AbpPage[] = []): ImportResult<AbpPagePlan, PageIssue> {
  const text = normaliseAiText(raw);
  if (!text) return { ok: false, stage: "empty", issues: [] };
  const { found, value } = extractJsonObject(text, (v) => Array.isArray(v.pages));
  if (!value) return { ok: false, stage: found ? "parse" : "extract", issues: [] };
  const pages = (value.pages as unknown[]).map((p, i) => (isObject(p) ? { ...p, id: existing[i]?.id } : p));
  if ((value.pages as unknown[]).length > PAGE_LIMITS.max)
    return { ok: false, stage: "validate", issues: [{ code: "count", found: (value.pages as unknown[]).length }] };
  const plan = coercePagePlan({ pages }) as AbpPagePlan;
  const issues = pageIssues(plan);
  if (issues.length) return { ok: false, stage: "validate", issues };
  return { ok: true, value: plan };
}

export function describePageIssue(issue: PageIssue, m: Messages): string {
  const t = m.abp.pages;
  if (issue.code === "count") return t.issueCount(issue.found);
  if (issue.code === "duplicate") return t.issueDuplicate(issue.index + 1);
  return t.issueMissing(issue.index + 1, issue.field === "name" ? t.pageName : t.purpose);
}

// ---------------------------------------------------------------------------
// Step 4 — layout + components per page (keyed by page id)
// ---------------------------------------------------------------------------

export type AbpPageLayout = { layout: LayoutId | ""; components: UiComponentId[]; notes: string };
export type AbpPageLayouts = Record<string, AbpPageLayout>;

export function coercePageLayouts(value: unknown): AbpPageLayouts | null {
  if (!isObject(value)) return null;
  const out: AbpPageLayouts = {};
  for (const [id, raw] of Object.entries(value).slice(0, 10)) {
    if (!PAGE_ID.test(id) || !isObject(raw)) continue;
    const components = Array.isArray(raw.components) ? raw.components.filter((c): c is UiComponentId => isOneOf(UI_COMPONENTS, c)) : [];
    out[id] = {
      layout: isOneOf(LAYOUTS, raw.layout) ? raw.layout : "",
      components: [...new Set(components)],
      notes: str(raw.notes, 400),
    };
  }
  return out;
}

export type LayoutIssue = { code: "layout" | "components"; index: number };

export function layoutIssues(pages: AbpPage[], layouts: AbpPageLayouts): LayoutIssue[] {
  const issues: LayoutIssue[] = [];
  pages.forEach((p, index) => {
    const l = layouts[p.id];
    if (!l?.layout) issues.push({ code: "layout", index });
    else if (!l.components.length) issues.push({ code: "components", index });
  });
  return issues;
}
