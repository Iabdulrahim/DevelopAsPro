/**
 * The ABP Project Blueprint — ONE structured document assembled automatically from the student's
 * saved workshop data (never typed by hand). It feeds the Codex prompts, the blueprint page, the
 * .md/.json downloads and the Codex project package (ZIP).
 *
 * JSON keys are fixed English machine keys; values are the student's own text and option ids.
 * Pure module — safe for client and server.
 */
import { abpList, abpText, getApiPlan, getDesigns, getFeatureStatus, getIdea, getLayouts, getPages, getSchema, getTheme, type AbpData } from "./data";
import { primaryKeyOf, schemaToSql } from "./database";
import { designFileName, designStatus, type DesignStatus } from "./designs";
import { CUSTOM_IDEA, FONT_SUGGESTIONS, RADIUS_PX } from "./options";

export type BlueprintPage = {
  id: string;
  order: number;
  name: string;
  purpose: string;
  importantContent: string[];
  features: string[];
  userActions: string[];
  layout: string;
  components: string[];
  notes: string;
  design: { status: DesignStatus; file: string | null; approvedAt: string | null };
};

export type AbpBlueprint = {
  format: "abp-project-blueprint";
  version: 1;
  app: {
    name: string;
    category: string;
    startingIdea: string;
    problem: string;
    targetUsers: string;
    solution: string;
    mainFeatures: string[];
    whyUseful: string;
  };
  pages: BlueprintPage[];
  theme: {
    palette: string;
    primary: string;
    secondary: string;
    background: string;
    mode: string;
    typography: string;
    fontSuggestion: string;
    cornerStyle: string;
    cornerRadiusPx: number | null;
    style: string;
  } | null;
  designNotes: string;
  frontend: { checklistDone: string[]; differencesToFix: string; notes: string };
  database: {
    dataToRemember: string;
    recordsUsersCreate: string;
    mustPersist: string;
    tables: { name: string; purpose: string; fields: { name: string; type: string; primaryKey: boolean; required: boolean; references: string | null }[] }[];
    relationships: { parent: string; child: string; foreignKey: string; type: "one-to-many" }[];
    suggestedSql: string;
    checklistDone: string[];
  };
  api: { endpoints: { feature: string; method: string; route: string; purpose: string; inputs: string; outputs: string; table: string }[] };
  implementation: {
    mainFeature: string;
    featureStatus: { feature: string; status: string }[];
    remainingIssues: string;
    coreChecklistDone: string[];
    verifyChecklistDone: string[];
  };
  testing: { selfTestPassed: string[]; selfTestNotes: string; bugs: string; confusing: string; missing: string; improvements: string };
  deployment: { liveUrl: string };
};

/** Path of a page's approved design inside the Codex package (null when not approved). */
export function packageDesignPath(d: AbpData, pageId: string): string | null {
  const pages = getPages(d);
  const index = pages.findIndex((p) => p.id === pageId);
  const meta = getDesigns(d)[pageId];
  const status = designStatus(d, pageId);
  if (index === -1 || !meta || (status !== "approved" && status !== "review")) return null;
  return `design/${designFileName(pages[index], index, meta.mime)}`;
}

export function buildBlueprint(d: AbpData): AbpBlueprint {
  const idea = getIdea(d);
  const pages = getPages(d);
  const layouts = getLayouts(d);
  const theme = getTheme(d);
  const schema = getSchema(d) ?? { tables: [], relations: [] };
  const api = getApiPlan(d) ?? { endpoints: [] };
  const designs = getDesigns(d);
  const features = (idea?.mainFeatures ?? []).filter(Boolean);
  const tableName = (id: string) => schema.tables.find((t) => t.id === id)?.name ?? "";
  const status = getFeatureStatus(d);
  const core = Number(abpText(d, "coreFeature"));

  return {
    format: "abp-project-blueprint",
    version: 1,
    app: {
      name: idea?.appName ?? "",
      category: abpText(d, "ideaCategory"),
      startingIdea: abpText(d, "ideaChoice") === CUSTOM_IDEA ? abpText(d, "ideaCustom") : abpText(d, "ideaChoice"),
      problem: idea?.problem || abpText(d, "ideaProblem"),
      targetUsers: idea?.targetUsers || abpText(d, "ideaUsers"),
      solution: idea?.solution ?? "",
      mainFeatures: features,
      whyUseful: idea?.whyUseful ?? "",
    },
    pages: pages.map((p, i) => ({
      id: p.id,
      order: i + 1,
      name: p.name,
      purpose: p.purpose,
      importantContent: p.importantContent,
      features: p.features,
      userActions: p.userActions,
      layout: layouts[p.id]?.layout ?? "",
      components: layouts[p.id]?.components ?? [],
      notes: layouts[p.id]?.notes ?? "",
      design: {
        status: designStatus(d, p.id),
        file: packageDesignPath(d, p.id),
        approvedAt: designs[p.id]?.approvedAt ?? null,
      },
    })),
    theme: theme
      ? {
          palette: theme.paletteId,
          primary: theme.primary,
          secondary: theme.secondary,
          background: theme.background,
          mode: theme.mode,
          typography: theme.font,
          fontSuggestion: theme.font ? FONT_SUGGESTIONS[theme.font] : "",
          cornerStyle: theme.radius,
          cornerRadiusPx: theme.radius ? RADIUS_PX[theme.radius] : null,
          style: theme.style,
        }
      : null,
    designNotes: abpText(d, "designNotes"),
    frontend: { checklistDone: abpList(d, "frontendChecklist"), differencesToFix: abpText(d, "frontendIssues"), notes: abpText(d, "frontendNotes") },
    database: {
      dataToRemember: abpText(d, "dataRemember"),
      recordsUsersCreate: abpText(d, "dataRecords"),
      mustPersist: abpText(d, "dataPersist"),
      tables: schema.tables.map((t) => ({
        name: t.name,
        purpose: t.purpose,
        fields: t.fields.map((f) => {
          const rel = schema.relations.find((r) => r.fkFieldId === f.id && r.childTableId === t.id);
          const parent = rel && schema.tables.find((x) => x.id === rel.parentTableId);
          const pk = parent && primaryKeyOf(parent);
          return { name: f.name, type: f.type, primaryKey: f.primaryKey, required: f.required, references: parent && pk ? `${parent.name}.${pk.name}` : null };
        }),
      })),
      relationships: schema.relations.flatMap((r) => {
        const parent = schema.tables.find((t) => t.id === r.parentTableId);
        const child = schema.tables.find((t) => t.id === r.childTableId);
        const fk = child?.fields.find((f) => f.id === r.fkFieldId);
        return parent && child && fk ? [{ parent: parent.name, child: child.name, foreignKey: `${child.name}.${fk.name}`, type: "one-to-many" as const }] : [];
      }),
      suggestedSql: schemaToSql(schema),
      checklistDone: abpList(d, "dbChecklist"),
    },
    api: {
      endpoints: api.endpoints.map((e) => ({ feature: e.feature, method: e.method, route: e.route, purpose: e.purpose, inputs: e.inputs, outputs: e.outputs, table: tableName(e.tableId) })),
    },
    implementation: {
      mainFeature: core >= 1 ? (features[core - 1] ?? "") : "",
      featureStatus: features.map((feature, i) => ({ feature, status: status[String(i + 1)] ?? "" })),
      remainingIssues: abpText(d, "remainingIssues"),
      coreChecklistDone: abpList(d, "coreChecklist"),
      verifyChecklistDone: abpList(d, "verifyChecklist"),
    },
    testing: {
      selfTestPassed: abpList(d, "selfTest"),
      selfTestNotes: abpText(d, "selfTestNotes"),
      bugs: abpText(d, "testBugs"),
      confusing: abpText(d, "testConfusing"),
      missing: abpText(d, "testMissing"),
      improvements: abpText(d, "testImprovements"),
    },
    deployment: { liveUrl: abpText(d, "liveUrl") },
  };
}

// ---------------------------------------------------------------------------
// Markdown rendering (labels and option names come from lib/prompts/{en,ar}/abp-common.ts)

export type BlueprintLabels = {
  title: (app: string) => string;
  intro: string;
  none: string;
  sections: {
    idea: string;
    audience: string;
    features: string;
    pages: string;
    layouts: string;
    components: string;
    theme: string;
    designs: string;
    frontend: string;
    database: string;
    api: string;
    implementation: string;
    testing: string;
    deployment: string;
  };
  appName: string;
  problem: string;
  solution: string;
  whyUseful: string;
  page: (n: number, name: string) => string;
  purpose: string;
  content: string;
  pageFeatures: string;
  actions: string;
  layout: string;
  notes: string;
  colors: (primary: string, secondary: string, background: string) => string;
  mode: string;
  typography: string;
  corners: string;
  style: string;
  designFile: (file: string) => string;
  designStatus: Record<DesignStatus, string>;
  designNotes: string;
  frontendDifferences: string;
  frontendNotes: string;
  checklistDone: (n: number) => string;
  dataToRemember: string;
  records: string;
  persist: string;
  table: (name: string) => string;
  field: (name: string, type: string, flags: string[]) => string;
  pk: string;
  required: string;
  references: (target: string) => string;
  relationship: (parent: string, child: string, fk: string) => string;
  sql: string;
  endpoint: (method: string, route: string) => string;
  feature: string;
  inputs: string;
  outputs: string;
  tableLabel: string;
  mainFeature: string;
  featureStatus: (feature: string, status: string) => string;
  remaining: string;
  selfTest: (n: number) => string;
  bugs: string;
  confusing: string;
  missing: string;
  improvements: string;
  liveUrl: string;
  /** Option id → readable name, e.g. layout("cards") = "Cards / Grid". */
  name: { layout: (id: string) => string; component: (id: string) => string; font: (id: string) => string; radius: (id: string) => string; style: (id: string) => string; mode: (id: string) => string; fieldType: (id: string) => string; status: (id: string) => string };
};

export function renderBlueprintMarkdown(bp: AbpBlueprint, l: BlueprintLabels): string {
  const v = (s: string) => s || l.none;
  const bullets = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : `- ${l.none}`);
  const s = l.sections;
  const out: string[] = [`# ${l.title(bp.app.name || "—")}`, l.intro];

  out.push(`## 1. ${s.idea}\n**${l.appName}:** ${v(bp.app.name)}\n\n**${l.problem}:** ${v(bp.app.problem)}\n\n**${l.solution}:** ${v(bp.app.solution)}\n\n**${l.whyUseful}:** ${v(bp.app.whyUseful)}`);
  out.push(`## 2. ${s.audience}\n${v(bp.app.targetUsers)}`);
  out.push(`## 3. ${s.features}\n${bp.app.mainFeatures.length ? bp.app.mainFeatures.map((f, i) => `${i + 1}. ${f}`).join("\n") : l.none}`);
  out.push(
    `## 4. ${s.pages}\n` +
      (bp.pages.length
        ? bp.pages
            .map(
              (p) =>
                `### ${l.page(p.order, p.name || "—")}\n**${l.purpose}:** ${v(p.purpose)}\n\n**${l.content}:**\n${bullets(p.importantContent)}\n\n**${l.pageFeatures}:**\n${bullets(p.features)}\n\n**${l.actions}:**\n${bullets(p.userActions)}`,
            )
            .join("\n\n")
        : l.none),
  );
  out.push(
    `## 5. ${s.layouts}\n` +
      (bp.pages.length ? bp.pages.map((p) => `- ${p.name || l.page(p.order, "")}: ${p.layout ? l.name.layout(p.layout) : l.none}${p.notes ? ` — ${p.notes}` : ""}`).join("\n") : l.none),
  );
  out.push(
    `## 6. ${s.components}\n` +
      (bp.pages.length ? bp.pages.map((p) => `- ${p.name || l.page(p.order, "")}: ${p.components.length ? p.components.map(l.name.component).join(", ") : l.none}`).join("\n") : l.none),
  );
  const t = bp.theme;
  out.push(
    `## 7. ${s.theme}\n` +
      (t
        ? `- ${l.colors(t.primary, t.secondary, t.background)}\n- ${l.mode}: ${l.name.mode(t.mode)}\n- ${l.typography}: ${t.typography ? `${l.name.font(t.typography)} (${t.fontSuggestion})` : l.none}\n- ${l.corners}: ${t.cornerStyle ? `${l.name.radius(t.cornerStyle)} (${t.cornerRadiusPx}px)` : l.none}\n- ${l.style}: ${t.style ? l.name.style(t.style) : l.none}`
        : l.none),
  );
  out.push(
    `## 8. ${s.designs}\n` +
      (bp.pages.length ? bp.pages.map((p) => `- ${p.name || l.page(p.order, "")}: ${l.designStatus[p.design.status]}${p.design.file ? ` — ${l.designFile(p.design.file)}` : ""}`).join("\n") : l.none) +
      (bp.designNotes ? `\n\n**${l.designNotes}:** ${bp.designNotes}` : ""),
  );
  out.push(
    `## 9. ${s.frontend}\n- ${l.checklistDone(bp.frontend.checklistDone.length)}\n\n**${l.frontendDifferences}:**\n${v(bp.frontend.differencesToFix)}\n\n**${l.frontendNotes}:**\n${v(bp.frontend.notes)}`,
  );
  const db = bp.database;
  out.push(
    `## 10. ${s.database}\n**${l.dataToRemember}:** ${v(db.dataToRemember)}\n\n**${l.records}:** ${v(db.recordsUsersCreate)}\n\n**${l.persist}:** ${v(db.mustPersist)}\n\n` +
      (db.tables.length
        ? db.tables
            .map(
              (tb) =>
                `### ${l.table(tb.name || "—")}\n${tb.purpose ? `${tb.purpose}\n\n` : ""}${tb.fields
                  .map((f) => `- ${l.field(f.name || "—", l.name.fieldType(f.type), [f.primaryKey ? l.pk : "", f.required && !f.primaryKey ? l.required : "", f.references ? l.references(f.references) : ""].filter(Boolean))}`)
                  .join("\n")}`,
            )
            .join("\n\n")
        : l.none) +
      (db.relationships.length ? `\n\n${db.relationships.map((r) => `- ${l.relationship(r.parent, r.child, r.foreignKey)}`).join("\n")}` : "") +
      (db.suggestedSql ? `\n\n**${l.sql}:**\n\n\`\`\`sql\n${db.suggestedSql}\n\`\`\`` : ""),
  );
  out.push(
    `## 11. ${s.api}\n` +
      (bp.api.endpoints.length
        ? bp.api.endpoints
            .map((e) => `### ${l.endpoint(e.method, e.route)}\n${v(e.purpose)}\n- ${l.feature}: ${v(e.feature)}\n- ${l.inputs}: ${v(e.inputs)}\n- ${l.outputs}: ${v(e.outputs)}\n- ${l.tableLabel}: ${v(e.table)}`)
            .join("\n\n")
        : l.none),
  );
  const im = bp.implementation;
  out.push(
    `## 12. ${s.implementation}\n**${l.mainFeature}:** ${v(im.mainFeature)}\n\n${im.featureStatus.length ? im.featureStatus.map((f) => `- ${l.featureStatus(f.feature, f.status ? l.name.status(f.status) : l.none)}`).join("\n") : l.none}\n\n**${l.remaining}:**\n${v(im.remainingIssues)}`,
  );
  const te = bp.testing;
  out.push(
    `## 13. ${s.testing}\n- ${l.selfTest(te.selfTestPassed.length)}${te.selfTestNotes ? `\n\n${te.selfTestNotes}` : ""}\n\n**${l.bugs}:** ${v(te.bugs)}\n\n**${l.confusing}:** ${v(te.confusing)}\n\n**${l.missing}:** ${v(te.missing)}\n\n**${l.improvements}:** ${v(te.improvements)}`,
  );
  out.push(`## 14. ${s.deployment}\n**${l.liveUrl}:** ${v(bp.deployment.liveUrl)}`);
  return out.join("\n\n");
}
