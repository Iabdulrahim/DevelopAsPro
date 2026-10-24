/**
 * App Studio platform: course registry, routing, per-course progress, course access, admin rules,
 * bulk account validation, QIIB backward compatibility and bilingual message parity.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { courseAccess, isAdmin, landingPath } from "@/lib/access";
import { validateBulkRows } from "@/lib/admin/accounts";
import { canReadDesign } from "@/lib/abp/images";
import { STEPS as QIIB_STEPS } from "@/lib/course";
import { adjacentSteps, COURSE_IDS, COURSES, findStep, getStepBySlug, stepHref, stepText, unitHref, unitLabel, unitText } from "@/lib/courses";
import { getMessages } from "@/lib/i18n/messages";
import { computeProgress } from "@/lib/progress";
import nextConfig from "../next.config";

const en = getMessages("en");
const ar = getMessages("ar");

/** The 22 QIIB step ids exactly as shipped before App Studio (stored in students' completed_steps). */
const ORIGINAL_QIIB_STEPS = [
  "s1-choose-problem", "s1-discuss-problem", "s1-final-idea", "s1-discuss-plan", "s1-project-plan", "s1-design", "s1-build-frontend",
  "s2-review-plan", "s2-backend-plan", "s2-implement-backend", "s2-first-feature", "s2-remaining-features",
  "s3-self-test", "s3-peer-test", "s3-fix", "s3-final-improvement", "s3-launch",
  "s4-presentation-preferences", "s4-presentation-content", "s4-generate-pptx", "s4-practice", "s4-submit",
];

describe("course registry", () => {
  test("two courses: QIIB Advanced (4 sessions, 22 steps) and ABP (5 workshops)", () => {
    assert.deepEqual(COURSE_IDS, ["qiib", "abp"]);
    assert.deepEqual(COURSES.qiib.units, [1, 2, 3, 4]);
    assert.equal(COURSES.qiib.steps.length, 22);
    assert.deepEqual(COURSES.abp.units, [1, 2, 3, 4, 5]);
    assert.equal(COURSES.abp.steps.length, 27);
    assert.equal(COURSES.qiib.storage, "student_projects");
    assert.equal(COURSES.abp.storage, "course_projects");
  });

  test("QIIB step ids, order, slugs and labels are unchanged", () => {
    assert.deepEqual(
      QIIB_STEPS.map((s) => s.id),
      ORIGINAL_QIIB_STEPS,
    );
    assert.equal(getStepBySlug("qiib", 1, "project-plan")?.label, "2.2");
    assert.equal(getStepBySlug("qiib", 4, "submit")?.ownCompletion, true);
  });

  test("step ids are unique across all courses and every step belongs to its course", () => {
    const ids = COURSE_IDS.flatMap((c) => COURSES[c].steps.map((s) => s.id));
    assert.equal(new Set(ids).size, ids.length);
    for (const c of COURSE_IDS) for (const s of COURSES[c].steps) assert.equal(findStep(s.id)?.course, c);
  });

  test("every step has a title in both languages and a UI component in the registry", () => {
    const registry = readFileSync(join(process.cwd(), "components/steps/registry.tsx"), "utf8");
    for (const c of COURSE_IDS)
      for (const s of COURSES[c].steps) {
        for (const m of [en, ar]) {
          const text = stepText(s, m);
          assert.ok(text.title && text.title !== s.id && text.summary && text.output, `${s.id} text missing`);
        }
        assert.ok(registry.includes(`"${s.id}":`), `${s.id} has no component`);
      }
  });

  test("units have course-specific names", () => {
    assert.equal(unitLabel("qiib", 2, en), "Session 2");
    assert.equal(unitLabel("abp", 2, en), "Workshop 2");
    assert.equal(unitLabel("abp", 5, ar), "الورشة الخامسة");
    assert.equal(unitText("abp", 1, en).title, "From Idea to App Design");
    assert.equal(unitText("qiib", 1, en).title, "Think, Plan & Build the UI");
  });

  test("course-aware routes; adjacent steps never cross into another course", () => {
    assert.equal(stepHref(QIIB_STEPS[0]), "/courses/qiib/session/1/choose-problem");
    assert.equal(stepHref(COURSES.abp.steps[0]), "/courses/abp/session/1/choose-idea");
    assert.equal(unitHref("abp", 3), "/courses/abp/session/3");
    const lastQiib = QIIB_STEPS[QIIB_STEPS.length - 1];
    assert.equal(adjacentSteps(lastQiib).next, undefined);
    assert.equal(adjacentSteps(COURSES.abp.steps[0]).prev, undefined);
  });

  test("old QIIB links (/session/...) redirect to /courses/qiib/...", async () => {
    const redirects = await nextConfig.redirects!();
    assert.deepEqual(
      redirects.map((r) => [r.source, r.destination]),
      [
        ["/session/:session", "/courses/qiib/session/:session"],
        ["/session/:session/:step", "/courses/qiib/session/:session/:step"],
      ],
    );
  });
});

describe("per-course progress and locking", () => {
  const all = (course: "qiib" | "abp") => Object.fromEntries(COURSES[course].steps.map((s) => [s.id, "2026-01-01T00:00:00Z"]));

  test("a new ABP student can open only the first step", () => {
    const p = computeProgress("abp", {});
    assert.equal(p.total, 27);
    assert.equal(p.currentStep?.id, "abp-idea-choose");
    assert.equal(p.steps["abp-idea-choose"].accessible, true);
    assert.equal(p.steps["abp-idea-refine"].accessible, false);
    assert.equal(p.sessions[1].status, "locked");
  });

  test("courses never affect each other (completed QIIB ≠ ABP progress)", () => {
    const qiibDone = all("qiib");
    assert.equal(computeProgress("qiib", qiibDone).percent, 100);
    const abp = computeProgress("abp", {});
    assert.equal(abp.done, 0);
    // QIIB completion ids are simply unknown to ABP
    assert.equal(computeProgress("abp", qiibDone).done, 0);
    assert.equal(computeProgress("qiib", all("abp")).done, 0);
  });

  test("QIIB keeps its original locking: completing Session 1 unlocks Session 2", () => {
    const s1 = Object.fromEntries(QIIB_STEPS.filter((s) => s.session === 1).map((s) => [s.id, "x"]));
    const p = computeProgress("qiib", s1);
    assert.equal(p.sessions[0].status, "completed");
    assert.equal(p.sessions[1].unlocked, true);
    assert.equal(p.sessions[2].unlocked, false);
    assert.equal(p.currentSession, 2);
    assert.equal(p.percent, Math.round((7 / 22) * 100));
  });

  test("completed steps stay re-openable; lock modes still work per course", () => {
    const p = computeProgress("abp", { "abp-idea-choose": "x", "abp-idea-refine": "x" });
    assert.equal(p.steps["abp-idea-choose"].accessible, true);
    assert.equal(p.steps["abp-pages"].accessible, true);
    assert.equal(p.steps["abp-layouts"].accessible, false);
    assert.equal(computeProgress("abp", {}, "open").steps["abp-submit"].accessible, true);
    assert.equal(computeProgress("abp", {}, "session").steps["abp-design-upload"].accessible, true);
    assert.equal(computeProgress("abp", {}, "session").steps["abp-fe-review"].accessible, false);
  });
});

describe("course access and roles", () => {
  const student = { role: "student" };
  const admin = { role: "admin" };

  test("landing: admin → /admin, one course → that course, several or none → My Courses", () => {
    assert.equal(landingPath(admin, []), "/admin");
    assert.equal(landingPath(student, ["abp"]), "/courses/abp");
    assert.equal(landingPath(student, ["qiib"]), "/courses/qiib");
    assert.equal(landingPath(student, ["qiib", "abp"]), "/courses");
    assert.equal(landingPath(student, []), "/courses");
  });

  test("students open only courses they are actively enrolled in (URL editing is denied)", () => {
    assert.deepEqual(courseAccess(student, "abp", ["abp"]), { ok: true, course: "abp" });
    assert.deepEqual(courseAccess(student, "qiib", ["abp"]), { ok: false, reason: "not-enrolled" });
    assert.deepEqual(courseAccess(student, "girls", ["abp"]), { ok: false, reason: "unknown" });
    assert.deepEqual(courseAccess(admin, "abp", []), { ok: false, reason: "admin" });
  });

  test("admin checks and private design images", () => {
    assert.equal(isAdmin(admin), true);
    assert.equal(isAdmin(student), false);
    assert.equal(isAdmin(null), false);
    assert.equal(canReadDesign({ id: 5, role: "student" }, 5), true);
    assert.equal(canReadDesign({ id: 5, role: "student" }, 6), false, "a student cannot read another student's design");
    assert.equal(canReadDesign({ id: 1, role: "admin" }, 6), true);
  });

  test("every admin server action re-checks the admin role on the server", () => {
    const actions = readFileSync(join(process.cwd(), "app/admin/actions.ts"), "utf8");
    const exported = [...actions.matchAll(/export async function (\w+)/g)].map((x) => x[1]);
    assert.ok(exported.length >= 5);
    for (const name of exported) {
      const body = actions.slice(actions.indexOf(`export async function ${name}`)).split("\nexport ")[0];
      assert.ok(body.includes("await getAdminUser()"), `${name} must call getAdminUser()`);
    }
    const layout = readFileSync(join(process.cwd(), "app/admin/layout.tsx"), "utf8");
    assert.ok(layout.includes("requireAdmin()"));
  });
});

describe("bulk student accounts", () => {
  test("valid rows, empty rows ignored, usernames normalised", () => {
    const v = validateBulkRows([
      { username: " Sara.M ", password: "secret1" },
      { username: "", password: "" },
      { username: "ali_k", password: "secret22", displayName: "Ali K." },
    ]);
    assert.deepEqual(v.errors, {});
    assert.deepEqual(
      v.accounts.map((a) => [a.row, a.username, a.displayName]),
      [
        [0, "sara.m", "sara.m"],
        [2, "ali_k", "Ali K."],
      ],
    );
    assert.equal(v.tooMany, false);
  });

  test("errors are reported per row (and never create anything)", () => {
    const v = validateBulkRows([
      { username: "ok1", password: "secret1" },
      { username: "x", password: "secret1" },
      { username: "ok2", password: "123" },
      { username: "", password: "secret1" },
      { username: "OK1", password: "secret9" },
      { username: "ok3", password: "" },
      { username: "bad name", password: "secret1" },
    ]);
    assert.deepEqual(v.errors, { 1: "usernameInvalid", 2: "passwordShort", 3: "usernameMissing", 4: "duplicateInBatch", 5: "passwordMissing", 6: "usernameInvalid" });
    assert.equal(v.accounts.length, 1);
  });

  test("more than 100 filled rows is refused", () => {
    const rows = Array.from({ length: 101 }, (_, i) => ({ username: `user${i}`, password: "secret1" }));
    assert.equal(validateBulkRows(rows).tooMany, true);
  });

  test("every row error code has a message in both languages", () => {
    for (const m of [en, ar])
      for (const code of ["usernameMissing", "usernameInvalid", "passwordMissing", "passwordShort", "passwordLong", "displayNameLong", "duplicateInBatch", "exists"] as const)
        assert.ok(m.admin.bulk.errors[code].length > 5);
  });
});

describe("bilingual parity", () => {
  /** Same keys, same kinds (string / function / array length) everywhere in the message tree. */
  function compare(a: unknown, b: unknown, path: string) {
    if (typeof a === "function") return assert.equal(typeof b, "function", path);
    if (Array.isArray(a)) {
      assert.ok(Array.isArray(b), path);
      assert.equal((b as unknown[]).length, a.length, `${path} length`);
      return a.forEach((x, i) => compare(x, (b as unknown[])[i], `${path}[${i}]`));
    }
    if (a && typeof a === "object") {
      assert.ok(b && typeof b === "object", path);
      assert.deepEqual(Object.keys(b as object).sort(), Object.keys(a).sort(), path);
      for (const k of Object.keys(a)) compare((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
      return;
    }
    assert.equal(typeof b, typeof a, path);
    if (typeof a === "string") assert.ok((b as string).length > 0 || a.length === 0, `${path} is empty in Arabic`);
  }

  test("English and Arabic messages have identical structure (platform, admin, QIIB, ABP)", () => {
    compare(en, ar, "m");
  });

  test("message functions produce text without 'undefined'", () => {
    for (const m of [en, ar]) {
      for (const text of [
        m.units.abp.summary(3, 27, 1),
        m.admin.bulk.created(2, "ABP"),
        m.admin.course.studentsCount(11),
        m.abp.validation.designsMissing(["Home", "Add"]),
        m.abp.submit.pagesValue(3, 2),
        m.abp.db.issues.primaryKey("tasks", 0),
        m.abp.selfTest.notesFailing(2),
      ])
        assert.ok(text && !text.includes("undefined"), text);
    }
  });
});
