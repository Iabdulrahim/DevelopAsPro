/**
 * The course structure: sessions, steps, options, checklists and completion rules.
 * This is the ONLY place that defines steps. Pure module — safe for client and server.
 */
import { listVal, val, type FieldKey, type ProjectData } from "./project-data";
import { isValidProjectUrl } from "./validation";

export type SessionNumber = 1 | 2 | 3 | 4;

export type SessionDef = {
  number: SessionNumber;
  title: string;
  shortTitle: string;
  goal: string;
  flow: string[];
  outcomes: string[];
};

export const SESSIONS: SessionDef[] = [
  {
    number: 1,
    title: "Think, Plan & Build the UI",
    shortTitle: "Think & Design",
    goal: "Turn a banking problem into a clear idea, a small project plan, a UI design and a working frontend (no backend yet).",
    flow: ["Problem", "Discuss", "Idea", "Plan", "UI design", "Frontend"],
    outcomes: [
      "Final banking problem, target user and solution",
      "3 main features and why the solution is useful",
      "A project plan with 3–4 pages, data, database and API plan",
      "A complete UI design specification",
      "A frontend built with Codex using mock data",
    ],
  },
  {
    number: 2,
    title: "Make It Full-Stack",
    shortTitle: "Build Full-Stack",
    goal: "Connect your frontend to real, persistent data: PAGE → API → DATABASE.",
    flow: ["Review plan", "Backend plan", "Database + APIs", "First feature", "All features"],
    outcomes: [
      "Neon PostgreSQL database connected",
      "Working API routes",
      "Frontend using real data",
      "All three core features working end-to-end",
    ],
  },
  {
    number: 3,
    title: "Test, Improve & Launch",
    shortTitle: "Test & Launch",
    goal: "BREAK IT → FIX IT → IMPROVE IT → DEPLOY IT.",
    flow: ["Self test", "Peer test", "Fix", "Improve", "Launch"],
    outcomes: [
      "Self-test and peer-test results",
      "Bugs fixed and UX improved",
      "One final improvement (optional)",
      "A live Vercel URL",
    ],
  },
  {
    number: 4,
    title: "Present & Compete",
    shortTitle: "Present & Compete",
    goal: "Turn everything you saved into a clear final presentation and submit your project.",
    flow: ["Preferences", "Content", "PowerPoint", "Practice", "Submit"],
    outcomes: [
      "A branded PowerPoint generated from your saved project",
      "A personalised practice guide and judge questions",
      "Your final project submission",
    ],
  },
];

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export const BANKING_PROBLEMS = [
  { id: "student-expense-manager", title: "Student Expense Manager", description: "Help students track what they spend and where their money goes." },
  { id: "saving-for-a-goal", title: "Saving for a Goal", description: "Help users plan and track saving towards something they want." },
  { id: "spending-tracker", title: "Spending & Transaction Tracker", description: "Show users their transactions clearly and help them understand spending." },
  { id: "family-card-management", title: "Family Card Management", description: "Help parents manage and monitor cards used by family members." },
  { id: "customer-rewards", title: "Customer Rewards System", description: "Reward customers for good banking habits or purchases." },
  { id: "unusual-transaction-alert", title: "Unusual Transaction Alert", description: "Warn users about transactions that look unusual or risky." },
  { id: "monthly-budget-planner", title: "Monthly Budget Planner", description: "Help users set a monthly budget and stay within it." },
  { id: "student-allowance-manager", title: "Student Allowance Manager", description: "Help parents and students manage a regular allowance." },
  { id: "other", title: "Other", description: "Write your own banking problem." },
] as const;

export const DESIGN_STYLES = ["Modern Banking", "Minimal", "Youthful", "Professional", "Dark", "Custom"] as const;
export const DESIGN_THEMES = ["Light", "Dark", "Let AI suggest"] as const;
export const CARD_STYLES = ["Rounded", "Slightly rounded", "Square", "Let AI suggest"] as const;

export type ChecklistItem = { id: string; label: string };

export const CHECKLISTS = {
  frontend: [
    { id: "pages", label: "Pages built" },
    { id: "navigation", label: "Navigation works" },
    { id: "ui", label: "UI complete" },
    { id: "mock", label: "Mock data visible" },
    { id: "nobackend", label: "No backend connected yet" },
  ],
  backendBuild: [
    { id: "codex", label: "I gave prompt S2-C to Codex" },
    { id: "db", label: "Codex connected the app to Neon PostgreSQL (DATABASE_URL)" },
    { id: "runs", label: "The app still runs after the backend changes" },
  ],
  firstFeature: [
    { id: "action", label: "User performs action" },
    { id: "api", label: "API receives request" },
    { id: "db", label: "Database changes/reads data" },
    { id: "result", label: "API returns result" },
    { id: "ui", label: "UI displays result" },
    { id: "refresh", label: "Data remains after refresh" },
  ],
  session2: [
    { id: "db", label: "Database works" },
    { id: "apis", label: "APIs work" },
    { id: "real", label: "Frontend uses real data" },
    { id: "f1", label: "Feature 1 works" },
    { id: "f2", label: "Feature 2 works" },
    { id: "f3", label: "Feature 3 works" },
    { id: "persist", label: "Data persists" },
  ],
  selfTest: [
    { id: "pages", label: "Every planned page opens." },
    { id: "nav", label: "Navigation works." },
    { id: "f1", label: "Main feature 1 works." },
    { id: "f2", label: "Main feature 2 works." },
    { id: "f3", label: "Main feature 3 works." },
    { id: "create", label: "Data can be created when required." },
    { id: "refresh", label: "Saved data remains after refresh." },
    { id: "correct", label: "Displayed data is correct." },
    { id: "forms", label: "Forms behave correctly." },
    { id: "empty", label: "Empty/error states do not break the application." },
    { id: "errors", label: "No obvious runtime error appears." },
    { id: "layout", label: "Layout remains usable on normal laptop/mobile widths." },
  ],
  fix: [
    { id: "codex", label: "I gave prompt S3-A to Codex" },
    { id: "bug", label: "The bug is fixed (or no bug was found)" },
    { id: "ux", label: "The confusing part is clearer" },
    { id: "improvement", label: "The suggested improvement was added or consciously skipped" },
    { id: "retest", label: "I re-tested the changed flows" },
  ],
  deploy: [
    { id: "github", label: "Code pushed to a GitHub repository" },
    { id: "import", label: "Repository imported into Vercel (vercel.com → Add New → Project)" },
    { id: "env", label: "DATABASE_URL added in Vercel → Settings → Environment Variables" },
    { id: "deploy", label: "Deployment finished without errors" },
  ],
  launch: [
    { id: "deployed", label: "Application deployed" },
    { id: "opens", label: "URL opens" },
    { id: "tested", label: "Application tested from deployed URL" },
    { id: "online", label: "Core features still work online" },
  ],
  practice: [
    { id: "runthrough", label: "I practised the whole presentation out loud at least once" },
    { id: "demo", label: "My live demo works from the Vercel URL" },
    { id: "questions", label: "I prepared answers to the judge questions" },
    { id: "timing", label: "I kept my presentation within the time limit" },
  ],
} satisfies Record<string, ChecklistItem[]>;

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
  title: string;
  summary: string;
  output: string;
  fields: readonly FieldKey[];
  check?: (d: ProjectData) => StepCheck;
};

function requireFields(d: ProjectData, fields: [FieldKey, string][]): StepCheck {
  const missing = fields.filter(([k]) => !val(d, k)).map(([, label]) => label);
  return missing.length ? { blocking: `Please fill in: ${missing.join(", ")}.` } : null;
}

function checklistWarning(d: ProjectData, key: FieldKey, items: ChecklistItem[], extra = ""): StepCheck {
  const done = listVal(d, key);
  const missing = items.filter((i) => !done.includes(i.id));
  if (!missing.length) return null;
  return {
    warning: `${missing.length} checklist item${missing.length > 1 ? "s are" : " is"} not ticked yet (${missing
      .map((m) => m.label)
      .join("; ")}). ${extra}Continue anyway?`,
  };
}

export const STEPS: StepDef[] = [
  // ---------------- Session 1 ----------------
  {
    id: "s1-choose-problem",
    session: 1,
    slug: "choose-problem",
    label: "1.1",
    title: "Choose Your Banking Problem",
    summary: "Pick the banking problem your project will solve. You will improve it with ChatGPT in the next step.",
    output: "Your selected banking problem",
    fields: ["problemChoice", "customProblem"],
    check: (d) => {
      if (!val(d, "problemChoice")) return { blocking: "Please choose a banking problem." };
      if (val(d, "problemChoice") === "other" && val(d, "customProblem").length < 10)
        return { blocking: "Please describe your own banking problem (at least a short sentence)." };
      return null;
    },
  },
  {
    id: "s1-discuss-problem",
    session: 1,
    slug: "discuss-problem",
    label: "1.2",
    title: "Discuss the Problem",
    summary: "Use ChatGPT as a thinking partner to improve your idea. Discuss until you agree on the problem, user, solution and 3 features.",
    output: "A ChatGPT conversation where your idea has been discussed and improved",
    fields: [],
  },
  {
    id: "s1-final-idea",
    session: 1,
    slug: "final-idea",
    label: "1.3",
    title: "Structure the Final Idea",
    summary: "Ask ChatGPT to structure the decisions you made, then save your final idea here.",
    output: "Final problem, target user, solution, 3 features, why it is useful and a project name",
    fields: ["bankingProblem", "targetUser", "solution", "feature1", "feature2", "feature3", "whyUseful", "projectName"],
    check: (d) =>
      requireFields(d, [
        ["bankingProblem", "Banking Problem"],
        ["targetUser", "Target User"],
        ["solution", "Proposed Solution"],
        ["feature1", "Feature 1"],
        ["feature2", "Feature 2"],
        ["feature3", "Feature 3"],
        ["whyUseful", "Why Is It Useful?"],
        ["projectName", "Project Name"],
      ]),
  },
  {
    id: "s1-discuss-plan",
    session: 1,
    slug: "discuss-plan",
    label: "2.1",
    title: "Discuss the Project Plan",
    summary: "Plan a small full-stack MVP with ChatGPT: 3–4 pages, data, database tables, APIs and a build order.",
    output: "An agreed plan for your pages, data, database and APIs",
    fields: [],
  },
  {
    id: "s1-project-plan",
    session: 1,
    slug: "project-plan",
    label: "2.2",
    title: "Generate Your Final Project Plan",
    summary: "Ask ChatGPT for the final structured plan and save it. Every later prompt will reuse it.",
    output: "Your saved FINAL PROJECT PLAN",
    fields: ["projectPlan", "planPages", "planData", "planTables", "planApis"],
    check: (d) =>
      val(d, "projectPlan").length < 80
        ? { blocking: "Please paste your full final project plan from ChatGPT." }
        : null,
  },
  {
    id: "s1-design",
    session: 1,
    slug: "design",
    label: "2.3",
    title: "Design Your Application",
    summary: "Choose your design preferences, plan the UI with ChatGPT, then save the final UI design specification.",
    output: "Your saved FINAL UI DESIGN SPECIFICATION",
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
    check: (d) => {
      const req = requireFields(d, [
        ["designStyle", "Application appearance"],
        ["designTheme", "Theme"],
        ["designCardStyle", "Card style"],
      ]);
      if (req) return req;
      if (val(d, "uiSpec").length < 80)
        return { blocking: "Please paste your final UI design specification from ChatGPT." };
      return null;
    },
  },
  {
    id: "s1-build-frontend",
    session: 1,
    slug: "build-frontend",
    label: "3",
    title: "Build the Frontend",
    summary: "Give Codex one complete prompt with your idea, plan and UI specification to build every page with mock data.",
    output: "A working frontend with all planned pages (no backend yet)",
    fields: ["frontendChecklist"],
    check: (d) => checklistWarning(d, "frontendChecklist", CHECKLISTS.frontend),
  },

  // ---------------- Session 2 ----------------
  {
    id: "s2-review-plan",
    session: 2,
    slug: "review-plan",
    label: "1",
    title: "Review the Technical Plan",
    summary: "Check your saved data, database and API plan with ChatGPT and simplify it before building.",
    output: "An agreed, simplified backend plan",
    fields: ["backendNotes"],
  },
  {
    id: "s2-backend-plan",
    session: 2,
    slug: "backend-plan",
    label: "2",
    title: "Structure Final Backend Plan",
    summary: "Ask ChatGPT for the final backend plan (tables, APIs, feature data flows) and save it.",
    output: "Your saved FINAL BACKEND PLAN",
    fields: ["backendPlan"],
    check: (d) =>
      val(d, "backendPlan").length < 80 ? { blocking: "Please paste your final backend plan from ChatGPT." } : null,
  },
  {
    id: "s2-implement-backend",
    session: 2,
    slug: "implement-backend",
    label: "3",
    title: "Implement Database + APIs",
    summary: "Give Codex your plans so it connects Neon PostgreSQL, creates API routes and makes ONE feature work end-to-end first.",
    output: "Database connected and the first API routes created",
    fields: ["backendBuildChecklist"],
    check: (d) => checklistWarning(d, "backendBuildChecklist", CHECKLISTS.backendBuild),
  },
  {
    id: "s2-first-feature",
    session: 2,
    slug: "first-feature",
    label: "4",
    title: "First Complete Feature",
    summary: "Confirm that one feature works through the whole flow: Frontend → API → Database → API → Frontend.",
    output: "One feature working end-to-end",
    fields: ["firstFeature", "firstFeatureChecklist"],
    check: (d) => {
      if (!["1", "2", "3"].includes(val(d, "firstFeature")))
        return { blocking: "Please choose which feature you completed first." };
      return checklistWarning(d, "firstFeatureChecklist", CHECKLISTS.firstFeature);
    },
  },
  {
    id: "s2-remaining-features",
    session: 2,
    slug: "remaining-features",
    label: "5",
    title: "Complete Remaining Features",
    summary: "Use the working feature as the pattern and ask Codex to finish the remaining core features.",
    output: "All three core features working with real data",
    fields: ["session2Checklist"],
    check: (d) =>
      checklistWarning(d, "session2Checklist", CHECKLISTS.session2, "You can keep fixing things during Session 3. "),
  },

  // ---------------- Session 3 ----------------
  {
    id: "s3-self-test",
    session: 3,
    slug: "self-test",
    label: "1",
    title: "Self Testing",
    summary: "Try to break your own app. Tick every check that passes and note what failed.",
    output: "Your self-test results",
    fields: ["selfTest", "selfTestNotes"],
    check: (d) => {
      const passed = listVal(d, "selfTest").length;
      if (passed < CHECKLISTS.selfTest.length && !val(d, "selfTestNotes"))
        return { blocking: "Some checks did not pass. Please write a short note about what failed." };
      return null;
    },
  },
  {
    id: "s3-peer-test",
    session: 3,
    slug: "peer-test",
    label: "2",
    title: "Peer Testing",
    summary: "Swap apps with a classmate. Record their feedback in three short answers.",
    output: "One bug, one confusing point and one improvement",
    fields: ["peerBug", "peerConfusing", "peerImprovement"],
    check: (d) =>
      requireFields(d, [
        ["peerBug", "Bug"],
        ["peerConfusing", "Confusing"],
        ["peerImprovement", "Improvement"],
      ]),
  },
  {
    id: "s3-fix",
    session: 3,
    slug: "fix",
    label: "3",
    title: "Generate Fix Prompt",
    summary: "Give Codex your peer feedback in priority order: fix the bug, clarify the UX, then maybe improve.",
    output: "Bug fixed and UX improved",
    fields: ["fixChecklist"],
    check: (d) => checklistWarning(d, "fixChecklist", CHECKLISTS.fix),
  },
  {
    id: "s3-final-improvement",
    session: 3,
    slug: "final-improvement",
    label: "4",
    title: "Final Improvement",
    summary: "Optionally describe ONE small final improvement before launch — or skip this step.",
    output: "One safe final improvement (optional)",
    fields: ["finalImprovement", "finalImprovementStatus"],
    check: (d) => {
      const status = val(d, "finalImprovementStatus");
      if (status === "skipped") return null;
      if (!val(d, "finalImprovement"))
        return { blocking: "Describe your final improvement, or choose “Skip this step”." };
      if (status !== "done")
        return { warning: "You haven't marked the improvement as done yet. Continue anyway?" };
      return null;
    },
  },
  {
    id: "s3-launch",
    session: 3,
    slug: "launch",
    label: "5",
    title: "Launch",
    summary: "Deploy through GitHub → Vercel → Live URL, then test your app online.",
    output: "Your live Vercel URL",
    fields: ["deployChecklist", "vercelUrl", "launchChecklist"],
    check: (d) => {
      if (!isValidProjectUrl(val(d, "vercelUrl")))
        return { blocking: "Please enter your live project URL, starting with https:// (for example https://my-app.vercel.app)." };
      return checklistWarning(d, "launchChecklist", CHECKLISTS.launch);
    },
  },

  // ---------------- Session 4 ----------------
  {
    id: "s4-presentation-preferences",
    session: 4,
    slug: "presentation-preferences",
    label: "1",
    title: "Presentation Preferences",
    summary: "Confirm your names and choose how your presentation should look. Everything else is already known.",
    output: "Your presentation settings",
    fields: ["presStudentName", "presProjectName", "presTagline", "presStyle", "presHighlight", "presTechLevel"],
    check: (d) =>
      requireFields(d, [
        ["presProjectName", "Project Name"],
        ["presStudentName", "Student Name"],
        ["presStyle", "Presentation Style"],
        ["presHighlight", "Feature to Highlight"],
        ["presTechLevel", "Technical Detail"],
      ]),
  },
  {
    id: "s4-presentation-content",
    session: 4,
    slug: "presentation-content",
    label: "2",
    title: "Presentation Content",
    summary: "Your slides are written automatically from your saved project. Review them and shorten anything too long.",
    output: "Reviewed slide content",
    fields: ["presContent"],
  },
  {
    id: "s4-generate-pptx",
    session: 4,
    slug: "generate-pptx",
    label: "3",
    title: "Generate Your PowerPoint",
    summary: "Download a branded .pptx built from your content, with a QR code to your live project.",
    output: "Your presentation file (.pptx)",
    fields: [],
    check: (d) =>
      val(d, "presentationGeneratedAt") ? null : { blocking: "Please generate and download your PowerPoint first." },
  },
  {
    id: "s4-practice",
    session: 4,
    slug: "practice",
    label: "4",
    title: "Presentation Practice",
    summary: "Follow your personal practice guide and prepare for the judges' questions.",
    output: "A practised presentation",
    fields: ["practiceChecklist"],
    check: (d) => checklistWarning(d, "practiceChecklist", CHECKLISTS.practice),
  },
  {
    id: "s4-submit",
    session: 4,
    slug: "submit",
    label: "5",
    title: "Final Submission",
    summary: "Check your final summary and submit your project.",
    output: "Your submitted project",
    fields: [],
  },
];

export const RUBRIC = [
  { criterion: "Project Idea & Banking Solution", points: 10 },
  { criterion: "Application Implementation & Quality", points: 10 },
  { criterion: "Presentation & Explanation", points: 10 },
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getSession(n: number): SessionDef | undefined {
  return SESSIONS.find((s) => s.number === n);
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

/** The banking problem as chosen in step 1.1 (preset title or custom text). */
export function chosenProblemText(d: ProjectData): string {
  const choice = val(d, "problemChoice");
  if (choice === "other") return val(d, "customProblem");
  const preset = BANKING_PROBLEMS.find((p) => p.id === choice);
  return preset ? `${preset.title} — ${preset.description}` : "";
}
