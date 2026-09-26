/**
 * Helpers that read the structured answers students paste from ChatGPT
 * (the formats are dictated by prompts S1-B, S1-D and S2-B), so students don't retype anything.
 * Every pattern accepts both the English and the Arabic headings used by the localized prompts.
 * Pure functions; they never throw and return only what they can find.
 */

/** Removes markdown decoration (**bold**, leading #, bullets) from a line. */
function clean(line: string): string {
  return line
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*#+\s*/, "")
    .replace(/^\s*[-*•]\s+/, "")
    .trim();
}

const IDEA_LABELS: { key: IdeaKey; pattern: RegExp }[] = [
  { key: "bankingProblem", pattern: /^(?:banking problem|المشكلة البنكية)\s*:?/i },
  { key: "targetUser", pattern: /^(?:target user|المستخدم المستهدف)\s*:?/i },
  { key: "solution", pattern: /^(?:proposed solution|الحل المقترح)\s*:?/i },
  { key: "feature1", pattern: /^(?:main feature 1|الخاصية الرئيسية الأولى)\s*:?/i },
  { key: "feature2", pattern: /^(?:main feature 2|الخاصية الرئيسية الثانية)\s*:?/i },
  { key: "feature3", pattern: /^(?:main feature 3|الخاصية الرئيسية الثالثة)\s*:?/i },
  { key: "whyUseful", pattern: /^(?:why is it useful|لماذا هذا الحل مفيد)\s*[?؟]?\s*:?/i },
  { key: "projectName", pattern: /^(?:suggested project name|اسم المشروع المقترح)\s*:?/i },
];

export type IdeaKey =
  | "bankingProblem"
  | "targetUser"
  | "solution"
  | "feature1"
  | "feature2"
  | "feature3"
  | "whyUseful"
  | "projectName";

/** Parses the "PROJECT IDEA" / «فكرة المشروع» answer from prompt S1-B into fields. */
export function parseIdea(text: string): Partial<Record<IdeaKey, string>> {
  const result: Partial<Record<IdeaKey, string>> = {};
  let current: IdeaKey | null = null;
  let buffer: string[] = [];
  const flush = () => {
    if (current) {
      const value = buffer.join("\n").trim();
      if (value) result[current] = value;
    }
    buffer = [];
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = clean(raw);
    if (/^(?:project idea|فكرة المشروع)$/i.test(line)) continue;
    const label = IDEA_LABELS.find((l) => l.pattern.test(line));
    if (label) {
      flush();
      current = label.key;
      const rest = line.replace(label.pattern, "").trim();
      if (rest) buffer.push(rest);
    } else if (current) {
      buffer.push(line);
    }
  }
  flush();
  if (result.projectName) result.projectName = result.projectName.split("\n")[0].replace(/^["“«]|["”»]$/g, "").trim();
  return result;
}

/** Returns the text under a markdown heading ("## Data Needed") until the next heading of the same or higher level. */
export function getSection(text: string, heading: RegExp): string {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^\s*#{1,3}\s/.test(l) && heading.test(clean(l)));
  if (start === -1) return "";
  const level = lines[start].match(/^\s*(#+)/)?.[1].length ?? 2;
  const out: string[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const m = lines[i].match(/^\s*(#+)\s/);
    if (m && m[1].length <= level) break;
    out.push(lines[i]);
  }
  return out.join("\n").trim();
}

const SECTION_HEADINGS = {
  data: /^(?:data needed|البيانات المطلوبة)$/i,
  database: /^(?:database plan|خطة قاعدة البيانات)$/i,
  api: /^(?:api plan|خطة الـ ?api|خطة ال ?api)$/i,
} as const;

/** A named section of the saved PROJECT PLAN (English or Arabic headings). */
export function planSection(plan: string, section: keyof typeof SECTION_HEADINGS): string {
  return getSection(plan, SECTION_HEADINGS[section]);
}

/** "Name: Dashboard" → "Dashboard" for a given label, all occurrences. */
function labelled(text: string, label: RegExp): string[] {
  return text
    .split(/\r?\n/)
    .map(clean)
    .filter((l) => label.test(l))
    .map((l) => l.replace(label, "").trim())
    .filter(Boolean);
}

const NAME = /^(?:name|الاسم)\s*:/i;
const PURPOSE = /^(?:purpose|الغرض)\s*:/i;

export type PageSummary = { name: string; purpose: string };

export function extractPages(plan: string): PageSummary[] {
  const pages: PageSummary[] = [];
  const lines = plan.split(/\r?\n/);
  let inPage = false;
  let current: PageSummary | null = null;
  for (const raw of lines) {
    const line = clean(raw);
    if (/^\s*#{1,4}\s/.test(raw)) {
      if (current?.name) pages.push(current);
      current = null;
      inPage = /^(?:page|الصفحة)\s*\d+/i.test(line);
      if (inPage) current = { name: "", purpose: "" };
      continue;
    }
    if (!inPage || !current) continue;
    if (NAME.test(line) && !current.name) current.name = line.replace(NAME, "").trim();
    else if (PURPOSE.test(line) && !current.purpose) current.purpose = line.replace(PURPOSE, "").trim();
  }
  if (current?.name) pages.push(current);
  return pages.filter((p) => p.name && !/^(?:only include|أضف هذا القسم)/i.test(p.name));
}

export function extractTables(plan: string): string[] {
  const names = [...labelled(plan, /^(?:table name|اسم الجدول)\s*:/i)];
  // S2-B format: "### Table 1" / "### الجدول 1" followed by "Name: users" / "الاسم: users"
  const db = getSection(plan, /^(?:database|قاعدة البيانات)$/i);
  if (db) {
    const lines = db.split(/\r?\n/);
    lines.forEach((raw, i) => {
      if (/^\s*#{2,4}\s*(?:table|الجدول)(?:\s|\d|$)/i.test(raw)) {
        const nameLine = lines
          .slice(i + 1, i + 4)
          .map(clean)
          .find((l) => NAME.test(l));
        if (nameLine) names.push(nameLine.replace(NAME, "").trim());
      }
    });
  }
  return unique(names);
}

const METHOD = /^(?:method|الطريقة)\s*:/i;
const ROUTE = /^(?:route|المسار)\s*:/i;

export function extractApis(plan: string): string[] {
  const lines = plan.split(/\r?\n/).map(clean);
  const apis: string[] = [];
  lines.forEach((line, i) => {
    if (METHOD.test(line)) {
      const method = line.replace(METHOD, "").trim().toUpperCase();
      const routeLine = lines.slice(i + 1, i + 4).find((l) => ROUTE.test(l));
      const route = routeLine?.replace(ROUTE, "").trim();
      if (method && route) apis.push(`${method} ${route}`);
    }
  });
  // Also accept one-line forms like "GET /api/goals"
  if (!apis.length) {
    for (const l of lines) {
      const m = l.match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S+)/i);
      if (m) apis.push(`${m[1].toUpperCase()} ${m[2]}`);
    }
  }
  return unique(apis);
}

export function extractDataNeeded(plan: string): string {
  return planSection(plan, "data");
}

/** Optional structured fields for step 2.2, derived from the pasted plan. */
export function structurePlan(plan: string) {
  return {
    planPages: extractPages(plan)
      .map((p) => (p.purpose ? `${p.name} — ${p.purpose}` : p.name))
      .join("\n"),
    planData: extractDataNeeded(plan),
    planTables: extractTables(plan).join("\n"),
    planApis: extractApis(plan).join("\n"),
  };
}

/** "Goal Tracker – lets users…" → { name: "Goal Tracker", description: "lets users…" } */
export function splitFeature(feature: string): { name: string; description: string } {
  const text = feature.replace(/\s+/g, " ").trim();
  if (!text) return { name: "", description: "" };
  const m = text.match(/^(.{2,60}?)\s*(?:[:：]|\s[–—-]\s|\s*\(|\.\s)\s*(.+)$/);
  if (m) return { name: m[1].trim(), description: m[2].replace(/\)$/, "").trim() };
  const words = text.split(" ");
  if (words.length <= 5) return { name: text, description: "" };
  return { name: words.slice(0, 4).join(" "), description: text };
}

function unique(items: string[]): string[] {
  return [...new Set(items.map((s) => s.trim()).filter(Boolean))];
}

/** Lines of a textarea → list. */
export function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}
