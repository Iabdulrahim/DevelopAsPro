/**
 * ABP Workshop 1 · Step 2 — the refined app idea. ONE canonical schema shared by the
 * ABP-1B prompt (IDEA_JSON_TEMPLATE) → importIdea → ideaIssues → the editable form →
 * persistence (coerceIdea, key `idea`) → every later prompt, the blueprint and the presentation.
 *
 * Keys are fixed English machine keys in every language; only the VALUES may be Arabic.
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { extractJsonObject, isObject, normaliseAiText, str, strList, unwrapSingle } from "../json-import";

export type AbpIdea = {
  appName: string;
  problem: string;
  targetUsers: string;
  solution: string;
  mainFeatures: string[];
  whyUseful: string;
};

export const IDEA_LIMITS = { name: 60, text: 1200, feature: 300, minFeatures: 1, maxFeatures: 3 } as const;

export const IDEA_KEYS = ["appName", "problem", "targetUsers", "solution", "mainFeatures", "whyUseful"] as const;
export type IdeaKey = (typeof IDEA_KEYS)[number];

export const emptyIdea = (): AbpIdea => ({ appName: "", problem: "", targetUsers: "", solution: "", mainFeatures: ["", "", ""], whyUseful: "" });

/** The exact JSON embedded in the English AND Arabic ABP-1B prompts (keys never translated). */
export const IDEA_JSON_TEMPLATE = JSON.stringify(
  { appName: "", problem: "", targetUsers: "", solution: "", mainFeatures: ["", "", ""], whyUseful: "" },
  null,
  2,
);

/** Any value → a well-formed idea (missing parts empty), or null when it is not an object. */
export function coerceIdea(value: unknown): AbpIdea | null {
  if (!isObject(value)) return null;
  const features = strList(value.mainFeatures, { max: IDEA_LIMITS.feature, maxItems: IDEA_LIMITS.maxFeatures, keepEmpty: true });
  return {
    appName: str(value.appName, IDEA_LIMITS.name),
    problem: str(value.problem, IDEA_LIMITS.text),
    targetUsers: str(value.targetUsers, IDEA_LIMITS.text),
    solution: str(value.solution, IDEA_LIMITS.text),
    mainFeatures: features,
    whyUseful: str(value.whyUseful, IDEA_LIMITS.text),
  };
}

export type IdeaIssue = { code: "missing"; field: IdeaKey } | { code: "features"; found: number };

export function ideaIssues(idea: AbpIdea): IdeaIssue[] {
  const issues: IdeaIssue[] = [];
  for (const field of ["appName", "problem", "targetUsers", "solution", "whyUseful"] as const)
    if (!idea[field]) issues.push({ code: "missing", field });
  const features = idea.mainFeatures.filter(Boolean).length;
  if (features < IDEA_LIMITS.minFeatures) issues.push({ code: "features", found: features });
  return issues;
}

export type ImportStage = "empty" | "extract" | "parse" | "validate";
export type ImportResult<T, I> = { ok: true; value: T } | { ok: false; stage: ImportStage; issues: I[] };

/** PARSE → VALIDATE → NORMALISE. Returns an idea only when everything succeeded (atomic). */
export function importIdea(raw: string): ImportResult<AbpIdea, IdeaIssue> {
  const text = normaliseAiText(raw);
  if (!text) return { ok: false, stage: "empty", issues: [] };
  const { found, value } = extractJsonObject(text, (v) => IDEA_KEYS.some((k) => k in v) || Object.values(v).some((x) => isObject(x) && "appName" in x));
  if (!value) return { ok: false, stage: found ? "parse" : "extract", issues: [] };
  const root = unwrapSingle(value, "appName");
  // Keys must be present so a cut-off answer is never imported.
  const absent: IdeaIssue[] = IDEA_KEYS.filter((k) => !(k in root)).map((field) => ({ code: "missing", field }));
  const idea = coerceIdea(root) as AbpIdea;
  const issues = [...absent, ...ideaIssues(idea).filter((i) => !(i.code === "missing" && absent.some((a) => a.code === "missing" && a.field === i.field)))];
  if (issues.length) return { ok: false, stage: "validate", issues };
  return { ok: true, value: { ...idea, mainFeatures: idea.mainFeatures.filter(Boolean) } };
}

export function describeIdeaIssue(issue: IdeaIssue, m: Messages): string {
  const t = m.abp.idea;
  if (issue.code === "features") return t.issueFeatures(issue.found);
  return t.issueMissing(t.fields[issue.field]);
}
