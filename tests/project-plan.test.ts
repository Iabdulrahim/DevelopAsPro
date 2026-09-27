/**
 * Step 2.2 Final Project Plan: import (parse → validate → normalise), persistence sanitising,
 * and every downstream consumer. Run with `npm test` (Node's built-in test runner via tsx).
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { getStepById } from "@/lib/course";
import { getMessages } from "@/lib/i18n/messages";
import { sanitizePatch, type ProjectData } from "@/lib/project-data";
import { coercePlan, describePlanIssue, getPlan, hasProjectPlan, importProjectPlan, PLAN_JSON_TEMPLATE, textToList, type ProjectPlan } from "@/lib/project-plan";
import { buildPresentationContent, projectApis, projectPages, projectTables } from "@/lib/presentation/content";
import { getPrompts } from "@/lib/prompts";

const fixture = (name: string) => readFileSync(join(__dirname, "fixtures", name), "utf8");
const EN = fixture("plan-en.json");
const AR = fixture("plan-ar.json");

function ok(text: string): ProjectPlan {
  const res = importProjectPlan(text);
  if (!res.ok) assert.fail(`import failed: ${JSON.stringify(res)}`);
  return res.plan;
}

function fail(text: string) {
  const res = importProjectPlan(text);
  assert.equal(res.ok, false);
  assert.ok(!("plan" in res), "a failed import must never return a plan");
  return res as Extract<typeof res, { ok: false }>;
}

const clone = (s: string) => JSON.parse(s) as Record<string, unknown> & { project: Record<string, unknown>; pages: unknown[]; mainFeatures: unknown[] };

describe("importProjectPlan — ChatGPT-like answers", () => {
  test("1. perfect valid JSON maps every field", () => {
    const plan = ok(EN);
    assert.equal(plan.project.name, "SmartSaver");
    assert.equal(plan.project.targetUser, "University students who receive a monthly allowance");
    assert.deepEqual(plan.mainFeatures, [
      "Savings Goals – create goals and track progress",
      "Expense Tracker – log daily spending by category",
      "Smart Tips: weekly saving tips based on spending",
    ]);
    assert.equal(plan.pages[1].name, "Goals");
    assert.deepEqual(plan.pages[0].importantInformation, ["Total saved", "Spent this week", "Next goal deadline"]);
    assert.equal(plan.dataNeeded.length, 6);
    assert.equal(plan.developmentPlan.length, 5);
    assert.deepEqual(plan.scopeRules, {
      mustComplete: ["Goals CRUD", "Expense logging", "Dashboard totals"],
      optional: ["Charts on the dashboard"],
      doNotAddUnlessExtraTime: ["User accounts", "Notifications"],
    });
  });

  test("2. JSON wrapped in ```json fences", () => {
    assert.equal(ok("```json\n" + EN + "\n```").project.name, "SmartSaver");
    assert.equal(ok("```\n" + AR + "```").project.name, "مصروفي");
  });

  test("3. extra whitespace, CRLF line endings, BOM and zero-width characters", () => {
    const messy = "\uFEFF\r\n\r\n   \u200B" + EN.replace(/\n/g, "\r\n    ") + "\r\n\r\n\t  ";
    assert.equal(ok(messy).pages.length, 3);
  });

  test("4. three pages → exactly three pages (no empty fourth page)", () => {
    const plan = ok(EN);
    assert.equal(plan.pages.length, 3);
    assert.deepEqual(
      plan.pages.map((p) => p.name),
      ["Dashboard", "Goals", "Expenses"],
    );
  });

  test("5. four pages → exactly four pages", () => {
    const plan = ok(AR);
    assert.equal(plan.pages.length, 4);
    assert.equal(plan.pages[3].name, "النصائح");
    assert.deepEqual(plan.pages[3].features, ["نصائح ذكية"]);
  });

  test("6. multiple database tables keep their own fields", () => {
    const plan = ok(AR);
    assert.deepEqual(
      plan.databasePlan.map((t) => t.tableName),
      ["goals", "expenses", "tips"],
    );
    assert.deepEqual(plan.databasePlan[1].importantFields, ["id", "amount", "category"]);
    assert.deepEqual(ok(EN).databasePlan[0].importantFields, ["id", "title", "target_amount", "saved_amount", "deadline"]);
  });

  test("7. multiple APIs: every HTTP method and routes kept exactly", () => {
    const plan = ok(EN);
    assert.deepEqual(
      plan.apiPlan.map((a) => `${a.method} ${a.route}`),
      ["GET /api/goals", "POST /api/goals", "PATCH /api/goals/[id]", "DELETE /api/goals/[id]", "GET /api/expenses", "PUT /api/transactions/[id]"],
    );
    assert.equal(plan.apiPlan[2].input, "saved_amount: number"); // colons inside values are fine
    assert.equal(plan.apiPlan[3].output, "{ ok: true }"); // braces inside strings don't confuse extraction
  });

  test("8. Arabic content with English keys", () => {
    const plan = ok(AR);
    assert.equal(plan.project.purpose, "مساعدة الطلاب على تنظيم مصروفهم");
    assert.equal(plan.project.targetUser, "طلاب المدارس");
    assert.equal(plan.apiPlan[3].purpose, "إضافة مصروف");
  });

  test("9. English content", () => {
    assert.equal(ok(EN).pages[2].purpose, "Add expenses and see them by category");
  });

  test("10. multi-line strings stay intact (escaped and raw line breaks)", () => {
    assert.equal(ok(EN).project.purpose, "Help university students build a saving habit.\nThey set goals, log spending and get simple tips.");
    const raw = EN.replace("saving habit.\\nThey", "saving habit.\nThey"); // a real line break inside the string (invalid JSON)
    assert.equal(ok(raw).project.purpose, "Help university students build a saving habit.\nThey set goals, log spending and get simple tips.");
  });

  test("11. chatty text before and after the JSON", () => {
    const plan = ok(`Sure! Here is your final plan:\n\n${EN}\n\nLet me know if you want {any} changes.`);
    assert.equal(plan.project.name, "SmartSaver");
    assert.equal(ok(`Great — هذه خطتك النهائية:\n${AR}`).pages.length, 4);
  });

  test("trailing commas and a wrapping object are tolerated", () => {
    const trailing = EN.replace('"Notifications"]', '"Notifications",],').replace(/\}\s*$/, ",}");
    assert.equal(ok(trailing).scopeRules.doNotAddUnlessExtraTime.length, 2);
    assert.equal(ok(`{ "projectPlan": ${EN} }`).project.name, "SmartSaver");
  });

  test("lists given as text and objects are normalised", () => {
    const j = clone(EN);
    j.dataNeeded = "- Goal name\n- Target amount";
    (j.databasePlan as { importantFields: unknown }[])[0].importantFields = "id, title, target_amount";
    j.mainFeatures = [{ name: "Goals", description: "track goals" }, "Tracker", "Tips"];
    const plan = ok(JSON.stringify(j));
    assert.deepEqual(plan.dataNeeded, ["Goal name", "Target amount"]);
    assert.deepEqual(plan.databasePlan[0].importantFields, ["id", "title", "target_amount"]);
    assert.equal(plan.mainFeatures[0], "Goals — track goals");
  });

  test("method written into the route is split without changing the route", () => {
    const j = clone(EN);
    (j.apiPlan as Record<string, string>[])[0] = { method: "", route: "get /api/goals/[id]", purpose: "", input: "", output: "" };
    const plan = ok(JSON.stringify(j));
    assert.equal(plan.apiPlan[0].method, "GET");
    assert.equal(plan.apiPlan[0].route, "/api/goals/[id]");
  });

  test("12. malformed JSON → parse error, no plan", () => {
    const res = fail(EN.slice(0, EN.length / 2)); // cut off half-way
    assert.equal(res.stage, "parse");
    assert.equal(fail('{ "project": { "name": "x" ').stage, "parse");
    assert.equal(fail("I can't help with that.").stage, "extract");
    assert.equal(fail("   ").stage, "empty");
  });

  test("13. missing / invalid required fields → validation issues, no plan", () => {
    const j = clone(EN);
    delete j.project.targetUser;
    let res = fail(JSON.stringify(j));
    assert.equal(res.stage, "validate");
    assert.deepEqual(res.issues, [{ code: "missing", section: "project", field: "targetUser" }]);

    const k = clone(EN);
    delete k.apiPlan;
    k.mainFeatures = ["one", "two"];
    res = fail(JSON.stringify(k));
    assert.deepEqual(res.issues, [
      { code: "missing", section: "apiPlan" },
      { code: "count", section: "mainFeatures", found: 2 },
    ]);

    const five = clone(AR);
    five.pages = [...five.pages, { name: "x", purpose: "y", features: [], importantInformation: [] }];
    assert.deepEqual(fail(JSON.stringify(five)).issues, [{ code: "count", section: "pages", found: 5 }]);

    const badMethod = clone(EN);
    (badMethod.apiPlan as Record<string, string>[])[1].method = "FETCH";
    assert.deepEqual(fail(JSON.stringify(badMethod)).issues, [{ code: "method", section: "apiPlan", index: 1, value: "FETCH" }]);

    const pageNoName = clone(EN);
    (pageNoName.pages[1] as Record<string, string>).name = "";
    assert.deepEqual(fail(JSON.stringify(pageNoName)).issues, [{ code: "missing", section: "pages", index: 1, field: "name" }]);
  });

  test("older Markdown plan is recognised (and not imported)", () => {
    const res = fail("# PROJECT PLAN\n\n## Project\nProject Name: SmartSaver\n\n## Application Pages\n### Page 1\nName: Dashboard");
    assert.equal(res.legacyMarkdown, true);
    assert.equal(fail("# خطة المشروع\n\n## المشروع\nاسم المشروع: مصروفي").legacyMarkdown, true);
  });

  test("every issue has a readable sentence in English and Arabic", () => {
    const k = clone(EN);
    delete k.dataNeeded;
    delete k.project.name;
    k.pages = [{ name: "", purpose: "" }];
    (k.apiPlan as Record<string, string>[])[0].method = "";
    (k.databasePlan as Record<string, string>[])[0].tableName = "";
    const { issues } = fail(JSON.stringify(k));
    assert.ok(issues.length >= 5);
    for (const locale of ["en", "ar"] as const)
      for (const issue of issues) {
        const text = describePlanIssue(issue, getMessages(locale));
        assert.ok(text.length > 5 && !text.includes("undefined"), text);
      }
    assert.equal(describePlanIssue({ code: "missing", section: "pages", index: 0, field: "name" }, getMessages("en")), "Page 1: the name is missing.");
  });
});

describe("persistence", () => {
  test("a saved plan survives the save sanitiser unchanged (and is JSON-safe)", () => {
    const plan = ok(AR);
    const step = getStepById("s1-project-plan")!;
    const patch = sanitizePatch(step.fields, JSON.parse(JSON.stringify({ structuredPlan: plan, other: "x" })), () => null);
    assert.deepEqual(patch, { structuredPlan: plan });
  });

  test("the sanitiser keeps in-progress edits (empty rows) but drops junk", () => {
    const coerced = coercePlan({ project: { name: 5 }, mainFeatures: ["a", "", ""], pages: [{}, "junk"], apiPlan: [{ method: "post", route: " /api/x " }], evil: "<script>" });
    assert.deepEqual(coerced?.mainFeatures, ["a", "", ""]);
    assert.equal(coerced?.pages.length, 1);
    assert.deepEqual(coerced?.apiPlan[0], { method: "POST", route: "/api/x", purpose: "", input: "", output: "" });
    assert.ok(!("evil" in (coerced as object)));
    assert.equal(coercePlan("not a plan"), null);
  });

  test("list textarea helper", () => {
    assert.deepEqual(textToList("- a\n\n2. b\n• c\n  d  \n1.5% fee"), ["a", "b", "c", "d", "1.5% fee"]);
  });
});

describe("downstream consumers", () => {
  const base: ProjectData = {
    projectName: "SmartSaver",
    bankingProblem: "Students overspend",
    targetUser: "Students",
    solution: "A saving app",
    feature1: "Savings Goals – goals",
    feature2: "Expense Tracker – spending",
    feature3: "Smart Tips – tips",
    whyUseful: "Builds habits",
    uiSpec: "# UI DESIGN SPECIFICATION ...",
    backendPlan: "",
  };
  const en: ProjectData = { ...base, structuredPlan: ok(EN) };
  const ar: ProjectData = { ...base, structuredPlan: ok(AR) };

  test("S1-D asks for strict JSON with the canonical schema in both languages", () => {
    for (const locale of ["en", "ar"] as const) {
      const prompt = getPrompts(locale).S1D();
      assert.ok(prompt.includes(PLAN_JSON_TEMPLATE));
      assert.ok(prompt.includes("JSON"));
      for (const key of ['"project"', '"targetUser"', '"mainFeatures"', '"importantInformation"', '"databasePlan"', '"apiPlan"', '"doNotAddUnlessExtraTime"'])
        assert.ok(prompt.includes(key), `${locale} S1-D is missing ${key}`);
    }
    // The schema in the prompt is itself importable (keys match the importer exactly).
    assert.deepEqual(Object.keys(JSON.parse(PLAN_JSON_TEMPLATE)), Object.keys(ok(EN)));
  });

  test("S1-E, S1-F-context, S1-G, S2-A, S2-C include the imported plan (English)", () => {
    const p = getPrompts("en");
    for (const [code, prompt] of [
      ["S1-E", p.S1E(en)],
      ["S1-G", p.S1G(en)],
      ["S2-A", p.S2A(en)],
      ["S2-C", p.S2C(en)],
    ]) {
      for (const needle of ["Project Name: SmartSaver", "### Page 3", "Name: Expenses", "Table Name: expenses", "Route: /api/transactions/[id]", "Method: PATCH", "MUST complete:", "- Goals CRUD"])
        assert.ok(prompt.includes(needle), `${code} is missing “${needle}”`);
      assert.ok(!prompt.includes(p.MISSING) || code === "S2-C", `${code} reports missing context`);
    }
  });

  test("Arabic prompts include the imported plan with Arabic labels", () => {
    const p = getPrompts("ar");
    for (const prompt of [p.S1E(ar), p.S1G(ar), p.S2A(ar), p.S2C(ar)])
      for (const needle of ["اسم المشروع: مصروفي", "### الصفحة 4", "الاسم: النصائح", "اسم الجدول: tips", "Route: /api/expenses", "يجب إنجازه:"])
        assert.ok(prompt.includes(needle), `missing “${needle}”`);
  });

  test("older students with only the pasted-text plan keep working", () => {
    const legacyText = "# PROJECT PLAN\n\n## Application Pages\n\n### Page 1\nName: Dashboard\nPurpose: Overview\n\n## Database Plan\nTable Name: goals\n\n## API Plan\nMethod: GET\nRoute: /api/goals";
    const legacy: ProjectData = { ...base, projectPlan: legacyText };
    assert.equal(getPlan(legacy), null);
    assert.ok(getPrompts("en").S1G(legacy).includes(legacyText));
    assert.deepEqual(projectPages(legacy), ["Dashboard"]);
    assert.deepEqual(projectTables(legacy), ["goals"]);
    assert.deepEqual(projectApis(legacy), ["GET /api/goals"]);
    assert.equal(hasProjectPlan(legacy), true);
  });

  test("presentation uses the structured plan", () => {
    assert.deepEqual(projectPages(en), ["Dashboard", "Goals", "Expenses"]);
    assert.deepEqual(projectTables(ar), ["goals", "expenses", "tips"]);
    assert.equal(projectApis(en)[5], "PUT /api/transactions/[id]");
    const content = buildPresentationContent({ ...en, presTechLevel: "More Technical" }, "en");
    const text = JSON.stringify(content);
    assert.ok(text.includes("Dashboard") && text.includes("goals") && text.includes("/api/goals"), text);
    // A later backend plan still takes priority for tables/APIs.
    assert.deepEqual(projectTables({ ...en, backendPlan: "## Database\n\n### Table 1\nName: savings\n" }), ["savings"]);
  });

  test("step 2.2 completion check", () => {
    const check = getStepById("s1-project-plan")!.check!;
    const m = getMessages("en");
    assert.equal(check(en, m), null);
    assert.equal(check({ ...base, projectPlan: "x".repeat(100) }, m), null); // older text plan
    assert.equal(check(base, m)?.blocking, m.validation.pastePlan);
    const broken = { ...ok(EN), pages: ok(EN).pages.slice(0, 2) };
    assert.equal(check({ ...base, structuredPlan: broken }, m)?.blocking, m.validation.planIncomplete(m.s1.plan.issue.pages(2)));
    assert.equal(hasProjectPlan({ ...base, structuredPlan: broken }), false);
  });
});
