/**
 * The course structure: sessions, steps, option ids, checklists and completion rules.
 * This is the ONLY place that defines steps. All display text (titles, labels, validation
 * messages) lives in messages/en.ts and messages/ar.ts, keyed by the ids below.
 * Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { listVal, val, type FieldKey, type ProjectData } from "./project-data";
import { describePlanIssue, getPlan, planIssues } from "./project-plan";
import { isValidProjectUrl } from "./validation";

export type SessionNumber = 1 | 2 | 3 | 4;

export const SESSION_NUMBERS: SessionNumber[] = [1, 2, 3, 4];

// ---------------------------------------------------------------------------
// Option ids (stored in project data; labels come from messages)
// ---------------------------------------------------------------------------

export const BANKING_PROBLEMS = [
  "student-expense-manager",
  "saving-for-a-goal",
  "spending-tracker",
  "family-card-management",
  "customer-rewards",
  "unusual-transaction-alert",
  "monthly-budget-planner",
  "student-allowance-manager",
  "other",
] as const;
export type BankingProblemId = (typeof BANKING_PROBLEMS)[number];

export const DESIGN_STYLES = ["Modern Banking", "Minimal", "Youthful", "Professional", "Dark", "Custom"] as const;
export const DESIGN_THEMES = ["Light", "Dark", "Let AI suggest"] as const;
export const CARD_STYLES = ["Rounded", "Slightly rounded", "Square", "Let AI suggest"] as const;

export const CHECKLISTS = {
  frontend: ["pages", "navigation", "ui", "mock", "nobackend"],
  backendBuild: ["codex", "db", "runs"],
  firstFeature: ["action", "api", "db", "result", "ui", "refresh"],
  session2: ["db", "apis", "real", "f1", "f2", "f3", "persist"],
  selfTest: ["pages", "nav", "f1", "f2", "f3", "create", "refresh", "correct", "forms", "empty", "errors", "layout"],
  fix: ["codex", "bug", "ux", "improvement", "retest"],
  deploy: ["github", "import", "env", "deploy"],
  launch: ["deployed", "opens", "tested", "online"],
  practice: ["runthrough", "demo", "questions", "timing"],
} as const;
export type ChecklistKey = keyof typeof CHECKLISTS;
export type ChecklistItem = { id: string; label: string };

/** Checklist items with labels in the active language. */
export function checklistItems(key: ChecklistKey, m: Messages): ChecklistItem[] {
  const labels = m.course.checklists[key] as Record<string, string>;
  return CHECKLISTS[key].map((id) => ({ id, label: labels[id] }));
}

export const RUBRIC = [
  { id: "idea", points: 10 },
  { id: "implementation", points: 10 },
  { id: "presentation", points: 10 },
] as const;

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

/** blocking = cannot complete; warning = student must confirm before continuing */
export type StepCheck = { blocking?: string; warning?: string } | null;

export type StepDef = {
  id: string;
  session: SessionNumber;
  slug: string;
  label: string;
  fields: readonly FieldKey[];
  check?: (d: ProjectData, m: Messages) => StepCheck;
};

function requireFields(d: ProjectData, m: Messages, fields: FieldKey[]): StepCheck {
  const labels = m.fields as Record<string, string>;
  const missing = fields.filter((k) => !val(d, k)).map((k) => labels[k] ?? k);
  return missing.length ? { blocking: m.validation.fillIn(missing) } : null;
}

function checklistWarning(d: ProjectData, m: Messages, field: FieldKey, key: ChecklistKey, extra = ""): StepCheck {
  const done = listVal(d, field);
  const missing = checklistItems(key, m).filter((i) => !done.includes(i.id));
  if (!missing.length) return null;
  return { warning: m.validation.checklistWarning(missing.map((i) => i.label), extra) };
}

export const STEPS: StepDef[] = [
  // ---------------- Session 1 ----------------
  {
    id: "s1-choose-problem",
    session: 1,
    slug: "choose-problem",
    label: "1.1",
    fields: ["problemChoice", "customProblem"],
    check: (d, m) => {
      if (!val(d, "problemChoice")) return { blocking: m.validation.chooseProblem };
      if (val(d, "problemChoice") === "other" && val(d, "customProblem").length < 10)
        return { blocking: m.validation.describeProblem };
      return null;
    },
  },
  { id: "s1-discuss-problem", session: 1, slug: "discuss-problem", label: "1.2", fields: [] },
  {
    id: "s1-final-idea",
    session: 1,
    slug: "final-idea",
    label: "1.3",
    fields: ["bankingProblem", "targetUser", "solution", "feature1", "feature2", "feature3", "whyUseful", "projectName"],
    check: (d, m) =>
      requireFields(d, m, ["bankingProblem", "targetUser", "solution", "feature1", "feature2", "feature3", "whyUseful", "projectName"]),
  },
  { id: "s1-discuss-plan", session: 1, slug: "discuss-plan", label: "2.1", fields: [] },
  {
    id: "s1-project-plan",
    session: 1,
    slug: "project-plan",
    label: "2.2",
    // structuredPlan is the plan; projectPlan is the older pasted text (kept editable for older students).
    fields: ["structuredPlan", "projectPlan"],
    check: (d, m) => {
      const plan = getPlan(d);
      if (plan) {
        const issue = planIssues(plan)[0];
        return issue ? { blocking: m.validation.planIncomplete(describePlanIssue(issue, m)) } : null;
      }
      return val(d, "projectPlan").length < 80 ? { blocking: m.validation.pastePlan } : null;
    },
  },
  {
    id: "s1-design",
    session: 1,
    slug: "design",
    label: "2.3",
    fields: [
      "designStyle",
      "designStyleCustom",
      "designTheme",
      "designColors",
      "designCardStyle",
      "designDashboardPriority",
      "designSpecialRequest",
      "uiSpec",
    ],
    check: (d, m) => {
      const req = requireFields(d, m, ["designStyle", "designTheme", "designCardStyle"]);
      if (req) return req;
      return val(d, "uiSpec").length < 80 ? { blocking: m.validation.pasteUiSpec } : null;
    },
  },
  {
    id: "s1-build-frontend",
    session: 1,
    slug: "build-frontend",
    label: "3",
    fields: ["frontendChecklist"],
    check: (d, m) => checklistWarning(d, m, "frontendChecklist", "frontend"),
  },

  // ---------------- Session 2 ----------------
  { id: "s2-review-plan", session: 2, slug: "review-plan", label: "1", fields: ["backendNotes"] },
  {
    id: "s2-backend-plan",
    session: 2,
    slug: "backend-plan",
    label: "2",
    fields: ["backendPlan"],
    check: (d, m) => (val(d, "backendPlan").length < 80 ? { blocking: m.validation.pasteBackendPlan } : null),
  },
  {
    id: "s2-implement-backend",
    session: 2,
    slug: "implement-backend",
    label: "3",
    fields: ["backendBuildChecklist"],
    check: (d, m) => checklistWarning(d, m, "backendBuildChecklist", "backendBuild"),
  },
  {
    id: "s2-first-feature",
    session: 2,
    slug: "first-feature",
    label: "4",
    fields: ["firstFeature", "firstFeatureChecklist"],
    check: (d, m) => {
      if (!["1", "2", "3"].includes(val(d, "firstFeature"))) return { blocking: m.validation.chooseFirstFeature };
      return checklistWarning(d, m, "firstFeatureChecklist", "firstFeature");
    },
  },
  {
    id: "s2-remaining-features",
    session: 2,
    slug: "remaining-features",
    label: "5",
    fields: ["session2Checklist"],
    check: (d, m) => checklistWarning(d, m, "session2Checklist", "session2", m.validation.keepFixing),
  },

  // ---------------- Session 3 ----------------
  {
    id: "s3-self-test",
    session: 3,
    slug: "self-test",
    label: "1",
    fields: ["selfTest", "selfTestNotes"],
    check: (d, m) =>
      listVal(d, "selfTest").length < CHECKLISTS.selfTest.length && !val(d, "selfTestNotes")
        ? { blocking: m.validation.selfTestNote }
        : null,
  },
  {
    id: "s3-peer-test",
    session: 3,
    slug: "peer-test",
    label: "2",
    fields: ["peerBug", "peerConfusing", "peerImprovement"],
    check: (d, m) => requireFields(d, m, ["peerBug", "peerConfusing", "peerImprovement"]),
  },
  {
    id: "s3-fix",
    session: 3,
    slug: "fix",
    label: "3",
    fields: ["fixChecklist"],
    check: (d, m) => checklistWarning(d, m, "fixChecklist", "fix"),
  },
  {
    id: "s3-final-improvement",
    session: 3,
    slug: "final-improvement",
    label: "4",
    fields: ["finalImprovement", "finalImprovementStatus"],
    check: (d, m) => {
      const status = val(d, "finalImprovementStatus");
      if (status === "skipped") return null;
      if (!val(d, "finalImprovement")) return { blocking: m.validation.improvementOrSkip };
      if (status !== "done") return { warning: m.validation.improvementNotDone };
      return null;
    },
  },
  {
    id: "s3-launch",
    session: 3,
    slug: "launch",
    label: "5",
    fields: ["deployChecklist", "vercelUrl", "launchChecklist"],
    check: (d, m) => {
      if (!isValidProjectUrl(val(d, "vercelUrl"))) return { blocking: m.validation.liveUrl };
      return checklistWarning(d, m, "launchChecklist", "launch");
    },
  },

  // ---------------- Session 4 ----------------
  {
    id: "s4-presentation-preferences",
    session: 4,
    slug: "presentation-preferences",
    label: "1",
    fields: ["presStudentName", "presProjectName", "presTagline", "presStyle", "presHighlight", "presTechLevel"],
    check: (d, m) => requireFields(d, m, ["presProjectName", "presStudentName", "presStyle", "presHighlight", "presTechLevel"]),
  },
  { id: "s4-presentation-content", session: 4, slug: "presentation-content", label: "2", fields: ["presContent", "presContentLang"] },
  {
    id: "s4-generate-pptx",
    session: 4,
    slug: "generate-pptx",
    label: "3",
    fields: [],
    check: (d, m) => (val(d, "presentationGeneratedAt") ? null : { blocking: m.validation.generatePptx }),
  },
  {
    id: "s4-practice",
    session: 4,
    slug: "practice",
    label: "4",
    fields: ["practiceChecklist"],
    check: (d, m) => checklistWarning(d, m, "practiceChecklist", "practice"),
  },
  { id: "s4-submit", session: 4, slug: "submit", label: "5", fields: [] },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function isSessionNumber(n: number): n is SessionNumber {
  return n === 1 || n === 2 || n === 3 || n === 4;
}

export function stepsForSession(n: number): StepDef[] {
  return STEPS.filter((s) => s.session === n);
}

export function getStepById(id: string): StepDef | undefined {
  return STEPS.find((s) => s.id === id);
}

export function getStepBySlug(session: number, slug: string): StepDef | undefined {
  return STEPS.find((s) => s.session === session && s.slug === slug);
}

export function stepHref(step: StepDef): string {
  return `/session/${step.session}/${step.slug}`;
}

export function adjacentSteps(id: string): { prev?: StepDef; next?: StepDef } {
  const i = STEPS.findIndex((s) => s.id === id);
  return { prev: i > 0 ? STEPS[i - 1] : undefined, next: i >= 0 ? STEPS[i + 1] : undefined };
}

/** Step title/summary/output in the active language. */
export function stepText(step: StepDef, m: Messages) {
  return m.course.steps[step.id as keyof Messages["course"]["steps"]];
}

/** The banking problem as chosen in step 1.1 (preset title in the active language, or the student's own text). */
export function chosenProblemText(d: ProjectData, m: Messages): string {
  const choice = val(d, "problemChoice");
  if (choice === "other") return val(d, "customProblem");
  const preset = m.course.problems[choice as Exclude<BankingProblemId, "other">];
  return preset ? `${preset.title} — ${preset.description}` : "";
}
