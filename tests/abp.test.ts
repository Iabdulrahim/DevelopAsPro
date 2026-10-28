/**
 * ABP — Build Your Own App: structured imports, builders' validation, the shared Project Blueprint,
 * prompts in both languages, step completion rules, upload validation and the Codex package ZIP.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { inflateRawSync } from "node:zlib";
import { API_JSON_TEMPLATE, apiPlanIssues, coerceApiPlan, crudSuggestions, importApiPlan, routeForTable } from "@/lib/abp/api-plan";
import { buildBlueprint, renderBlueprintMarkdown } from "@/lib/abp/blueprint";
import { ABP_STEPS } from "@/lib/abp/course";
import { sanitizeAbpPatch, type AbpData } from "@/lib/abp/data";
import { addRelation, coerceSchema, diagramLayout, newTable, removeField, removeTable, schemaIssues, schemaToSql, toIdentifier, type AbpSchema } from "@/lib/abp/database";
import { designFingerprint, designStatus, type AbpDesignMeta } from "@/lib/abp/designs";
import { IDEA_JSON_TEMPLATE, importIdea } from "@/lib/abp/idea";
import { sniffImage, validateImageUpload } from "@/lib/abp/images";
import { coercePageLayouts, coercePagePlan, importPages, layoutIssues, PAGES_JSON_TEMPLATE } from "@/lib/abp/pages";
import { routesForNames } from "@/lib/abp/routes";
import { coerceTheme, contrastRatio, themeIssues } from "@/lib/abp/theme";
import { getMessages } from "@/lib/i18n/messages";
import { buildAbpPresentation } from "@/lib/presentation/abp-content";
import { getAbpPrompts } from "@/lib/prompts/abp";
import { BLUEPRINT_LABELS as EN_LABELS } from "@/lib/prompts/en/abp-common";
import { BLUEPRINT_LABELS as AR_LABELS } from "@/lib/prompts/ar/abp-common";
import { crc32, createZip } from "@/lib/zip";

const en = getMessages("en");
const ar = getMessages("ar");
const step = (id: string) => ABP_STEPS.find((s) => s.id === id)!;

const IDEA = { appName: "HomeworkHero", problem: "I forget homework", targetUsers: "Students in my class", solution: "A homework list by subject", mainFeatures: ["Add homework", "Mark done", ""], whyUseful: "Nothing is forgotten" };

/** A complete Workshop 1–5 project, as saved by the step forms. */
function fullProject(): AbpData {
  const schema = coerceSchema({
    tables: [
      { id: "tb-subj", name: "subjects", purpose: "School subjects", fields: [{ id: "fd-s1", name: "id", type: "id", primaryKey: true }, { id: "fd-s2", name: "name", type: "text", required: true }] },
      { id: "tb-hw", name: "homework", purpose: "Homework items", fields: [{ id: "fd-h1", name: "id", type: "id", primaryKey: true }, { id: "fd-h2", name: "title", type: "text", required: true }, { id: "fd-h3", name: "done", type: "boolean" }] },
    ],
    relations: [],
  })!;
  const withRel = addRelation(schema, "tb-subj", "tb-hw");
  return {
    ideaCategory: "studying",
    ideaChoice: "homework-tracker",
    ideaUsers: "Students in my class",
    idea: { ...IDEA, mainFeatures: ["Add homework", "Mark done"] },
    pagePlan: { pages: [
      { id: "pg-home", name: "Home", purpose: "See today's homework", importantContent: ["Due today"], features: ["Mark done"], userActions: ["Tick an item"] },
      { id: "pg-add", name: "Add Homework", purpose: "Add a new item", importantContent: [], features: ["Add homework"], userActions: ["Save"] },
    ] },
    pageLayouts: { "pg-home": { layout: "list", components: ["navbar", "list", "buttons"], notes: "" }, "pg-add": { layout: "form", components: ["navbar", "form", "inputs", "buttons"], notes: "" } },
    appTheme: { paletteId: "ocean", primary: "#0EA5E9", secondary: "#6366F1", background: "#F0F9FF", mode: "light", font: "rounded", radius: "rounded", style: "playful" },
    dataRemember: "Homework: title, subject, done",
    dbSchema: withRel,
    apiPlan: { endpoints: crudSuggestions(withRel.tables[1], en.abp.api.crud).slice(0, 2) },
    coreFeature: "1",
    liveUrl: "https://homework-hero.vercel.app",
    designs: {},
  };
}

const meta = (approved: string | null, spec: string | null = null): AbpDesignMeta => ({
  version: "abc123",
  mime: "image/jpeg",
  size: 1000,
  width: 1600,
  height: 1000,
  uploadedAt: "2026-10-01T10:00:00Z",
  approvedAt: approved,
  approvedSpec: spec,
});

describe("idea import (strict JSON)", () => {
  const json = JSON.stringify(IDEA);

  test("valid JSON — also in fences, with chatty text and Arabic values", () => {
    const r = importIdea(json);
    assert.ok(r.ok);
    assert.deepEqual(r.ok && r.value.mainFeatures, ["Add homework", "Mark done"]);
    assert.ok(importIdea("```json\n" + json + "\n```").ok);
    assert.ok(importIdea(`Here is your idea!\n${json}\nGood luck {:)}`).ok);
    const arabic = importIdea(JSON.stringify({ ...IDEA, appName: "بطل الواجبات", problem: "أنسى الواجبات" }));
    assert.ok(arabic.ok && arabic.value.appName === "بطل الواجبات");
    assert.ok(importIdea(JSON.stringify({ idea: IDEA })).ok, "a wrapping object is unwrapped");
  });

  test("failures are specific and never return an idea", () => {
    assert.deepEqual(importIdea("   "), { ok: false, stage: "empty", issues: [] });
    assert.equal((importIdea("no json here") as { stage: string }).stage, "extract");
    assert.equal((importIdea(json.slice(0, 40)) as { stage: string }).stage, "parse");
    const missing = importIdea(JSON.stringify({ ...IDEA, whyUseful: undefined }));
    assert.ok(!missing.ok && missing.stage === "validate" && missing.issues.some((i) => i.code === "missing" && i.field === "whyUseful"));
    const noFeatures = importIdea(JSON.stringify({ ...IDEA, mainFeatures: ["", ""] }));
    assert.ok(!noFeatures.ok && noFeatures.issues.some((i) => i.code === "features"));
  });

  test("Arabic answers copied with invisible direction marks inside a ```json block still import", () => {
    const rlm = "‏";
    const lrm = "‎";
    const copied = `\`\`\`json\n${rlm}{${lrm}\n  "appName": "${rlm}بطل الواجبات${rlm}",${rlm}\n  "problem": "أنسى الواجبات",\n  "targetUsers": "طلاب صفي",\n  "solution": "قائمة واجبات",\n  "mainFeatures": ["${rlm}إضافة واجب${rlm}", "تحديد كمكتمل"],\n  "whyUseful": "لا شيء يُنسى"\n}${rlm}\n\`\`\``;
    const r = importIdea(copied);
    assert.ok(r.ok, JSON.stringify(r));
    assert.equal(r.ok && r.value.appName, "بطل الواجبات");
  });

  test("every 'answer as JSON' prompt asks for one ```json code block (copy button friendly)", async () => {
    const { getPrompts } = await import("@/lib/prompts");
    for (const locale of ["en", "ar"] as const)
      for (const prompt of [getAbpPrompts(locale).A1B(), getAbpPrompts(locale).A1D(), getPrompts(locale).S1D()]) {
        assert.ok(prompt.includes("```json"), `${locale}: asks for a json code block`);
        assert.ok(prompt.includes("Copy code"), `${locale}: mentions the Copy code button`);
      }
  });

  test("both language prompts embed the same template with English keys", () => {
    for (const locale of ["en", "ar"] as const) {
      const p = getAbpPrompts(locale);
      assert.ok(p.A1B().includes(IDEA_JSON_TEMPLATE), `${locale} ABP-1B`);
      assert.ok(p.A1D().includes(PAGES_JSON_TEMPLATE), `${locale} ABP-1D`);
      for (const key of ['"appName"', '"targetUsers"', '"mainFeatures"', '"whyUseful"']) assert.ok(p.A1B().includes(key));
    }
  });
});

describe("page plan (1–3 pages)", () => {
  const PAGES = JSON.stringify({ pages: [{ name: "Home", purpose: "Start", importantContent: ["a"], features: ["f"], userActions: ["tap"] }, { name: "Add", purpose: "Add things", importantContent: [], features: [], userActions: [] }] });

  test("imports 1 to 3 pages and keeps existing page ids by position", () => {
    const first = importPages(PAGES);
    assert.ok(first.ok && first.value.pages.length === 2);
    const existing = [{ id: "pg-keep", name: "Old", purpose: "x", importantContent: [], features: [], userActions: [] }];
    const again = importPages(PAGES, existing);
    assert.ok(again.ok && again.value.pages[0].id === "pg-keep" && again.value.pages[1].id === "page-2");
    assert.ok(importPages(JSON.stringify({ pages: [{ name: "Only", purpose: "One page app" }] })).ok, "one page is enough");
  });

  test("more than 3 pages, missing purpose or duplicate names are rejected", () => {
    const four = importPages(JSON.stringify({ pages: [1, 2, 3, 4].map((n) => ({ name: `P${n}`, purpose: "x" })) }));
    assert.ok(!four.ok && four.issues[0].code === "count");
    const noPurpose = importPages(JSON.stringify({ pages: [{ name: "Home", purpose: "" }] }));
    assert.ok(!noPurpose.ok && noPurpose.issues.some((i) => i.code === "missing"));
    const dup = importPages(JSON.stringify({ pages: [{ name: "Home", purpose: "a" }, { name: "home", purpose: "b" }] }));
    assert.ok(!dup.ok && dup.issues.some((i) => i.code === "duplicate"));
  });

  test("ids are made unique and layouts drop unknown components", () => {
    const plan = coercePagePlan({ pages: [{ id: "same", name: "A" }, { id: "same", name: "B" }, { id: "<script>", name: "C" }] })!;
    assert.equal(new Set(plan.pages.map((p) => p.id)).size, 3);
    const layouts = coercePageLayouts({ same: { layout: "cards", components: ["navbar", "hacker", "navbar"] }, "bad id!": { layout: "list" } })!;
    assert.deepEqual(layouts, { same: { layout: "cards", components: ["navbar"], notes: "" } });
    assert.deepEqual(layoutIssues(plan.pages, layouts).map((i) => i.code), ["layout", "layout"]);
  });

  test("suggested routes: first page is /, Arabic names fall back to /page-N", () => {
    assert.deepEqual(routesForNames(["Home", "Add Homework", "الإعدادات"]), ["/", "/add-homework", "/page-3"]);
  });
});

describe("design: theme, fingerprints and approval status", () => {
  test("theme coercion and required choices", () => {
    const t = coerceTheme({ paletteId: "nope", primary: "red", mode: "dark", font: "rounded" })!;
    assert.equal(t.paletteId, "custom");
    assert.equal(t.primary, "#0EA5E9", "invalid colours fall back to a safe default");
    assert.deepEqual(themeIssues(t).map((i) => i.field), ["style", "radius"]);
    assert.ok(contrastRatio("#FFFFFF", "#000000") > 20);
  });

  test("approved → needs review when a design decision changes; replacing resets approval", () => {
    const d = fullProject();
    const spec = designFingerprint(d, "pg-home");
    d.designs = { "pg-home": meta("2026-10-02T10:00:00Z", spec), "pg-add": meta(null) };
    assert.equal(designStatus(d, "pg-home"), "approved");
    assert.equal(designStatus(d, "pg-add"), "uploaded");
    assert.equal(designStatus(d, "pg-x"), "missing");
    d.appTheme = { ...d.appTheme!, primary: "#FF0000" };
    assert.equal(designStatus(d, "pg-home"), "review");
  });

  test("Step 1.7 completes only when every page design is approved", () => {
    const check = step("abp-design-upload").check!;
    const d = fullProject();
    assert.ok(check(d, en)?.blocking?.includes("Home"), "missing designs block");
    d.designs = { "pg-home": meta("t", designFingerprint(d, "pg-home")), "pg-add": meta(null) };
    assert.ok(check(d, en)?.blocking?.includes("Add Homework"), "unapproved designs block");
    d.designs["pg-add"] = meta("t", designFingerprint(d, "pg-add"));
    assert.equal(check(d, en), null);
    d.pagePlan = { pages: d.pagePlan!.pages.map((p) => (p.id === "pg-add" ? { ...p, purpose: "Changed" } : p)) };
    assert.ok(check(d, en)?.warning, "changed decisions only warn");
  });
});

describe("database schema builder", () => {
  test("reserved words, invalid names, duplicates and primary keys are reported", () => {
    const s = coerceSchema({
      tables: [
        { name: "user", fields: [{ name: "id", type: "id", primaryKey: true }] },
        { name: "My Books", fields: [{ name: "title", type: "text" }, { name: "title", type: "text" }] },
        { name: "", fields: [] },
      ],
    })!;
    const codes = schemaIssues(s).map((i) => `${i.code}${"problem" in i ? `:${i.problem}` : ""}`);
    assert.deepEqual(codes, ["tableName:reserved", "tableName:invalid", "primaryKey", "fieldName:duplicate", "tableName:missing", "noFields"]);
    assert.equal(toIdentifier("My Books"), "my_books");
    assert.deepEqual(schemaIssues({ tables: [], relations: [] }), [{ code: "noTables" }]);
  });

  test("one-to-many relationships create the foreign key and produce ordered SQL", () => {
    const d = fullProject();
    const s = d.dbSchema!;
    assert.deepEqual(schemaIssues(s), []);
    const fk = s.tables[1].fields.find((f) => f.name === "subjects_id");
    assert.ok(fk && fk.type === "id" && fk.required);
    const sql = schemaToSql(s);
    assert.ok(sql.indexOf("CREATE TABLE IF NOT EXISTS subjects") < sql.indexOf("CREATE TABLE IF NOT EXISTS homework"));
    assert.ok(sql.includes("subjects_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE"));
    assert.ok(sql.includes("id SERIAL PRIMARY KEY"));
  });

  test("removing a table or its foreign-key field removes the relationship", () => {
    const s = fullProject().dbSchema!;
    assert.equal(removeTable(s, "tb-subj").relations.length, 0);
    const fkId = s.relations[0].fkFieldId;
    assert.equal(removeField(s, "tb-hw", fkId).relations.length, 0);
  });

  test("relationship problems: self links and non-ID foreign keys", () => {
    const base: AbpSchema = { tables: [newTable("lists")], relations: [] };
    const self = { ...base, relations: [{ id: "r1", parentTableId: base.tables[0].id, childTableId: base.tables[0].id, fkFieldId: base.tables[0].fields[0].id }] };
    assert.deepEqual(schemaIssues(self), [{ code: "relation", relation: 0, problem: "self" }]);
  });

  test("diagram layout has one box per table and one edge per relationship", () => {
    const s = fullProject().dbSchema!;
    const layout = diagramLayout(s, 2);
    assert.equal(layout.boxes.length, 2);
    assert.equal(layout.edges.length, 1);
    assert.ok(layout.width > 0 && layout.height > 0);
    assert.ok(layout.edges[0].from.x <= layout.edges[0].to.x);
  });
});

describe("API planner", () => {
  test("routes must start with /api/, be unique and have a purpose", () => {
    const plan = coerceApiPlan({
      endpoints: [
        { method: "get", route: "/api/homework", purpose: "List" },
        { method: "GET", route: "/api/homework", purpose: "Again" },
        { method: "POST", route: "homework", purpose: "" },
        { method: "TRACE", route: "/api/x y", purpose: "spaces are removed", tableId: "nope" },
      ],
    })!;
    assert.equal(plan.endpoints[0].method, "GET");
    assert.equal(plan.endpoints[3].method, "GET", "unknown methods fall back to GET");
    assert.equal(plan.endpoints[3].route, "/api/xy");
    const issues = apiPlanIssues(plan, fullProject().dbSchema!);
    assert.deepEqual(
      issues.map((i) => `${i.code}${"problem" in i ? `:${i.problem}` : ""}`),
      ["route:duplicate", "route:invalid", "purpose", "table"],
    );
  });

  test("CRUD suggestions use the table and localized labels", () => {
    const table = fullProject().dbSchema!.tables[1];
    const en4 = crudSuggestions(table, en.abp.api.crud);
    assert.deepEqual(en4.map((e) => `${e.method} ${e.route}`), ["GET /api/homework", "POST /api/homework", "PUT /api/homework/[id]", "DELETE /api/homework/[id]"]);
    assert.ok(en4.every((e) => e.tableId === table.id));
    assert.deepEqual(apiPlanIssues({ endpoints: en4 }, fullProject().dbSchema!), []);
    assert.notEqual(crudSuggestions(table, ar.abp.api.crud)[0].purpose, en4[0].purpose);
  });
});

describe("API route cards (ABP-4P)", () => {
  test("ChatGPT shows cards with the same labels as Step 4.2, in both languages (no JSON)", () => {
    for (const [locale, msgs] of [["en", en], ["ar", ar]] as const) {
      const prompt = getAbpPrompts(locale).A4P(fullProject());
      const l = msgs.abp.api;
      for (const label of [l.method, l.route, l.table, l.purpose, l.inputs, l.outputs, l.endpointN(1)]) assert.ok(prompt.includes(`${label}`), `${locale} ${label}`);
      assert.ok(prompt.includes("subjects, homework") && prompt.includes("🟢 GET") && prompt.includes("🔴 DELETE"), locale);
      assert.ok(!prompt.includes("PATCH") && !/json/i.test(prompt), `${locale} no PATCH / JSON`);
    }
  });

  test("PATCH is gone: saved PATCH routes become PUT; table suggestion route follows the method", () => {
    assert.equal(coerceApiPlan({ endpoints: [{ method: "patch", route: "/api/x/[id]", purpose: "x" }] })!.endpoints[0].method, "PUT");
    assert.equal(routeForTable("school_subjects", "GET"), "/api/school-subjects");
    assert.equal(routeForTable("homework", "PUT"), "/api/homework/[id]");
  });
});

describe("API emergency import (ABP-4J)", () => {
  const schema = () => fullProject().dbSchema!;

  test("ChatGPT's JSON creates the route cards: table names → table ids, methods/routes normalised", () => {
    const answer = `Here you go:\n\`\`\`json\n${JSON.stringify({
      endpoints: [
        { method: "get", route: "/api/homework", table: "Homework", purpose: "List homework", inputs: "—", outputs: "homework[]" },
        { method: "", route: "PATCH /api/homework/{id}", table: "homework", purpose: "Mark done", inputs: "{ done }", outputs: "the item" },
        { method: "DELETE", route: "api/homework/:id", table: "unknown", purpose: "Delete", inputs: "id", outputs: "{ ok: true }" },
      ],
    })}\n\`\`\``;
    const res = importApiPlan(answer, schema());
    assert.ok(res.ok);
    assert.deepEqual(res.value.endpoints.map((e) => `${e.method} ${e.route}`), ["GET /api/homework", "PUT /api/homework/[id]", "DELETE /api/homework/[id]"]);
    assert.deepEqual(res.value.endpoints.map((e) => e.tableId), ["tb-hw", "tb-hw", ""]);
    assert.equal(new Set(res.value.endpoints.map((e) => e.id)).size, 3);
  });

  test("a failed import explains why and never returns a plan", () => {
    assert.equal((importApiPlan("", schema()) as { stage: string }).stage, "empty");
    assert.equal((importApiPlan("no json here", schema()) as { stage: string }).stage, "extract");
    const bad = importApiPlan(JSON.stringify({ endpoints: [{ method: "GET", route: "/tasks", purpose: "" }] }), schema());
    assert.ok(!bad.ok && bad.stage === "validate");
    assert.deepEqual(bad.issues.map((i) => i.code), ["route", "purpose"]);
    const many = importApiPlan(JSON.stringify({ endpoints: Array.from({ length: 13 }, (_, i) => ({ method: "GET", route: `/api/x${i}`, purpose: "x" })) }), schema());
    assert.ok(!many.ok && many.issues[0].code === "count");
  });

  test("both ABP-4J prompts embed the JSON template, the table names and no PATCH", () => {
    assert.deepEqual(Object.keys(JSON.parse(API_JSON_TEMPLATE).endpoints[0]), ["method", "route", "table", "purpose", "inputs", "outputs"]);
    for (const locale of ["en", "ar"] as const) {
      const prompt = getAbpPrompts(locale).A4J(fullProject());
      assert.ok(prompt.includes(API_JSON_TEMPLATE) && prompt.includes("subjects, homework") && !prompt.includes("PATCH"), locale);
    }
  });
});

describe("persistence sanitiser", () => {
  test("only declared keys are written; server-only keys and junk are dropped", () => {
    const patch = sanitizeAbpPatch(["idea", "liveUrl", "designs", "presentationGeneratedAt"], {
      idea: { ...IDEA, evil: "<script>" },
      liveUrl: " my-app.vercel.app ",
      designs: { "pg-home": meta("t") },
      presentationGeneratedAt: "2026",
      other: 1,
    });
    assert.deepEqual(Object.keys(patch).sort(), ["idea", "liveUrl"]);
    assert.equal(patch.liveUrl, "https://my-app.vercel.app");
    assert.ok(!("evil" in (patch.idea as object)));
  });

  test("every ABP step only declares known keys", () => {
    for (const s of ABP_STEPS) assert.deepEqual(Object.keys(sanitizeAbpPatch(s.fields, Object.fromEntries(s.fields.map((f) => [f, null])))).filter((k) => !s.fields.includes(k as never)), []);
  });
});

describe("Project Blueprint", () => {
  test("assembled from saved data with fixed English keys and JSON-safe", () => {
    const bp = buildBlueprint(fullProject());
    assert.deepEqual(Object.keys(bp), ["format", "version", "app", "pages", "theme", "designNotes", "frontend", "database", "api", "implementation", "testing", "deployment"]);
    assert.equal(bp.app.name, "HomeworkHero");
    assert.equal(bp.pages[1].layout, "form");
    assert.equal(bp.pages[0].design.status, "missing");
    assert.equal(bp.pages[0].design.file, null, "never invent an approved design file");
    assert.deepEqual(bp.database.relationships, [{ parent: "subjects", child: "homework", foreignKey: "homework.subjects_id", type: "one-to-many" }]);
    assert.equal(bp.implementation.mainFeature, "Add homework");
    assert.deepEqual(JSON.parse(JSON.stringify(bp)), bp);
  });

  test("approved designs get a package path; Markdown has all 14 sections in both languages", () => {
    const d = fullProject();
    d.designs = { "pg-home": meta("t", designFingerprint(d, "pg-home")) };
    const bp = buildBlueprint(d);
    assert.equal(bp.pages[0].design.file, "design/page-1-home.jpg");
    for (const labels of [EN_LABELS, AR_LABELS]) {
      const md = renderBlueprintMarkdown(bp, labels);
      for (let n = 1; n <= 14; n++) assert.ok(md.includes(`## ${n}. `), `section ${n}`);
      assert.ok(!md.includes("undefined"));
      assert.ok(md.includes("HomeworkHero") && md.includes("CREATE TABLE IF NOT EXISTS homework"));
    }
  });

  test("an empty project still renders (later workshops never crash on missing data)", () => {
    for (const labels of [EN_LABELS, AR_LABELS]) assert.ok(renderBlueprintMarkdown(buildBlueprint({}), labels).length > 200);
  });
});

describe("ABP prompts", () => {
  const names = ["A1A", "A1C", "A2A", "A2B", "A3A", "A3B", "A4P", "A4J", "A4A", "A4B", "A4C", "A5A", "A5B", "A5C", "blueprint"] as const;

  test("every prompt works for a full project and for an empty one, in both languages", () => {
    for (const locale of ["en", "ar"] as const) {
      const p = getAbpPrompts(locale);
      for (const n of names) {
        const full = p[n](fullProject());
        assert.ok(full.length > 200 && !full.includes("undefined") && !full.includes("[object Object]"), `${locale} ${n}`);
        assert.ok(p[n]({}).length > 100, `${locale} ${n} (empty)`);
      }
      assert.ok(p.A2A({}).includes(p.MISSING), "missing context is visible to the student");
    }
  });

  test("the image prompt for each page includes idea, page, layout, colours, fonts and consistency", () => {
    for (const locale of ["en", "ar"] as const) {
      const p = getAbpPrompts(locale);
      const page1 = p.A1E(fullProject(), 0);
      const page2 = p.A1E(fullProject(), 1);
      for (const part of ["HomeworkHero", "Home", "#0EA5E9", "#6366F1", "#F0F9FF"]) assert.ok(page1.includes(part), `${locale} page 1 has ${part}`);
      assert.ok(page2.includes("Add Homework") && page2.includes("Home"), `${locale} page 2 refers to approved page 1`);
      assert.notEqual(page1, page2);
      assert.equal(p.A1E(fullProject(), 5), p.MISSING);
    }
  });

  test("the Codex frontend prompt lists routes and approved design files", () => {
    const d = fullProject();
    d.designs = { "pg-home": meta("t", designFingerprint(d, "pg-home")) };
    const prompt = getAbpPrompts("en").A2A(d);
    assert.ok(prompt.includes("Route: /add-homework"));
    assert.ok(prompt.includes("design/page-1-home.jpg"));
  });

  test("ABP presentation content has no QIIB/banking branding", () => {
    for (const locale of ["en", "ar"] as const) {
      const text = JSON.stringify([buildAbpPresentation(fullProject(), locale), getMessages(locale).abp.presentation]);
      assert.ok(!/QIIB|Banking|بنك|مصرف/i.test(text), locale);
    }
    assert.equal(buildAbpPresentation(fullProject(), "en").solution.features.length, 2);
  });
});

describe("design image uploads", () => {
  const png = (w: number, h: number) => {
    const b = new Uint8Array(33);
    b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
    new DataView(b.buffer).setUint32(16, w);
    new DataView(b.buffer).setUint32(20, h);
    return b;
  };
  const jpeg = (w: number, h: number) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 0, 0, 0, 0]);
  const webp = (w: number, h: number) => {
    const b = new Uint8Array(30);
    b.set(new TextEncoder().encode("RIFF"), 0);
    b.set(new TextEncoder().encode("WEBPVP8X"), 8);
    b[24] = (w - 1) & 255;
    b[25] = ((w - 1) >> 8) & 255;
    b[27] = (h - 1) & 255;
    b[28] = ((h - 1) >> 8) & 255;
    return b;
  };

  test("PNG, JPEG and WebP are recognised from their bytes (with size)", () => {
    assert.deepEqual(sniffImage(png(1600, 1000)), { mime: "image/png", width: 1600, height: 1000 });
    assert.deepEqual(sniffImage(jpeg(1200, 800)), { mime: "image/jpeg", width: 1200, height: 800 });
    assert.deepEqual(sniffImage(webp(1024, 768)), { mime: "image/webp", width: 1024, height: 768 });
  });

  test("SVG, HTML, GIF, empty, too large and tiny images are rejected", () => {
    const enc = new TextEncoder();
    assert.deepEqual(validateImageUpload(enc.encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')), { ok: false, error: "type" });
    assert.deepEqual(validateImageUpload(enc.encode("<html><body>hi</body></html>")), { ok: false, error: "type" });
    assert.deepEqual(validateImageUpload(enc.encode("GIF89a......")), { ok: false, error: "type" });
    assert.deepEqual(validateImageUpload(new Uint8Array()), { ok: false, error: "empty" });
    assert.deepEqual(validateImageUpload(new Uint8Array(3 * 1024 * 1024 + 1)), { ok: false, error: "tooLarge" });
    assert.deepEqual(validateImageUpload(png(10, 10)), { ok: false, error: "dimensions" });
    assert.ok(validateImageUpload(png(1536, 1024)).ok);
  });
});

describe("Codex package ZIP", () => {
  test("crc32 matches the standard value", () => {
    assert.equal(crc32(new TextEncoder().encode("hello")), 0x3610a686);
  });

  test("a valid STORE zip with UTF-8 names that round-trips", () => {
    const files = [
      { name: "README.md", data: "# Hello" },
      { name: "design/مخطط.md", data: "نص عربي" },
      { name: "design/page-1.jpg", data: new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]) },
    ];
    const zip = createZip(files);
    const view = new DataView(zip.buffer);
    const eocd = zip.length - 22;
    assert.equal(view.getUint32(eocd, true), 0x06054b50);
    assert.equal(view.getUint16(eocd + 10, true), 3);
    let offset = view.getUint32(eocd + 16, true);
    const dec = new TextDecoder();
    for (const f of files) {
      assert.equal(view.getUint32(offset, true), 0x02014b50);
      const nameLen = view.getUint16(offset + 28, true);
      const local = view.getUint32(offset + 42, true);
      assert.equal(dec.decode(zip.subarray(offset + 46, offset + 46 + nameLen)), f.name);
      const size = view.getUint32(local + 18, true);
      const lnLen = view.getUint16(local + 26, true);
      const body = zip.subarray(local + 30 + lnLen, local + 30 + lnLen + size);
      const expected = typeof f.data === "string" ? new TextEncoder().encode(f.data) : f.data;
      assert.deepEqual(body, expected);
      assert.equal(view.getUint32(local + 14, true), crc32(expected));
      offset += 46 + nameLen;
    }
    assert.equal(typeof inflateRawSync, "function"); // (stored entries need no inflating)
  });
});

describe("ABP step completion rules", () => {
  test("idea step needs an idea; custom ideas need a description", () => {
    const check = step("abp-idea-choose").check!;
    assert.ok(check({}, en)?.blocking);
    assert.ok(check({ ideaCategory: "hobbies", ideaChoice: "custom", ideaCustom: "short", ideaUsers: "me" }, en)?.blocking);
    assert.equal(check({ ideaCategory: "hobbies", ideaChoice: "recipe-book", ideaUsers: "my family" }, en), null);
  });

  test("full project passes every blocking check of Workshops 1–4 (except designs)", () => {
    const d = fullProject();
    for (const id of ["abp-idea-refine", "abp-pages", "abp-layouts", "abp-theme", "abp-db-data", "abp-db-schema", "abp-db-diagram", "abp-api-plan", "abp-api-core"]) {
      const res = step(id).check!(d, en);
      assert.ok(!res?.blocking, `${id}: ${res?.blocking}`);
    }
  });

  test("deployment needs a valid live URL; presentation needs a generated deck", () => {
    assert.ok(step("abp-deploy").check!({ liveUrl: "not a url" }, en)?.blocking);
    assert.ok(!step("abp-deploy").check!({ liveUrl: "https://x.vercel.app" }, en)?.blocking);
    assert.ok(step("abp-present").check!({}, en)?.blocking);
    assert.equal(step("abp-present").check!({ presentationGeneratedAt: "2026-10-01" }, en), null);
  });
});
