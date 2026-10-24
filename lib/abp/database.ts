/**
 * ABP Workshop 3 — the student's database plan (tables, fields, one-to-many relationships),
 * its validation, the suggested SQL and the diagram layout. Stored under `dbSchema`.
 *
 * App Studio NEVER runs this SQL: it is only text inside prompts/exports for the student's own
 * Neon database. Pure module — safe for client and server.
 */
import type { Messages } from "@/messages/en";
import { isObject, str } from "../json-import";
import { isOneOf } from "./options";

export const FIELD_TYPES = ["id", "text", "integer", "decimal", "boolean", "datetime"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export type AbpField = { id: string; name: string; type: FieldType; primaryKey: boolean; required: boolean };
export type AbpTable = { id: string; name: string; purpose: string; fields: AbpField[] };
/** One parent row has many child rows; the child's `fkFieldId` stores the parent's primary key. */
export type AbpRelation = { id: string; parentTableId: string; childTableId: string; fkFieldId: string };
export type AbpSchema = { tables: AbpTable[]; relations: AbpRelation[] };

export const SCHEMA_LIMITS = { maxTables: 8, maxFields: 15, maxRelations: 12, name: 40, purpose: 300 } as const;

/** lower_snake_case, starting with a letter — valid in PostgreSQL without quotes. */
export const IDENTIFIER = /^[a-z][a-z0-9_]{0,39}$/;
const ID = /^[a-z0-9][a-z0-9_-]{0,23}$/;

/** Words PostgreSQL reserves (a table called "user" or "order" breaks plain SQL). */
export const RESERVED = new Set(
  "all and any as asc between both case check column constraint create default desc distinct do else end false fetch for foreign from grant group having in is join key leading like limit not null offset on only or order primary references select table then to true union unique user using when where with".split(
    " ",
  ),
);

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

/** "Book Reviews" → "book_reviews" (suggestion only; the student decides). */
export function toIdentifier(name: string): string {
  const s = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^(\d)/, "t_$1");
  return s.slice(0, SCHEMA_LIMITS.name);
}

export const emptySchema = (): AbpSchema => ({ tables: [], relations: [] });

/** A new table starts with an id primary key and a created_at time — the two fields almost every table needs. */
export function newTable(name = ""): AbpTable {
  return {
    id: newId("tb"),
    name,
    purpose: "",
    fields: [
      { id: newId("fd"), name: "id", type: "id", primaryKey: true, required: true },
      { id: newId("fd"), name: "created_at", type: "datetime", primaryKey: false, required: true },
    ],
  };
}

export const newField = (): AbpField => ({ id: newId("fd"), name: "", type: "text", primaryKey: false, required: false });

// ---------------------------------------------------------------------------
// Coercion (tolerant; used for every save)

const bool = (v: unknown) => v === true;
const safeId = (v: unknown, fallback: string) => (typeof v === "string" && ID.test(v) ? v : fallback);

export function coerceSchema(value: unknown): AbpSchema | null {
  if (!isObject(value)) return null;
  const usedTables = new Set<string>();
  const tables = (Array.isArray(value.tables) ? value.tables.filter(isObject) : []).slice(0, SCHEMA_LIMITS.maxTables).map((t, ti) => {
    let id = safeId(t.id, `tb-${ti + 1}`);
    while (usedTables.has(id)) id = `${id}x`;
    usedTables.add(id);
    const usedFields = new Set<string>();
    const fields = (Array.isArray(t.fields) ? t.fields.filter(isObject) : []).slice(0, SCHEMA_LIMITS.maxFields).map((f, fi) => {
      let fid = safeId(f.id, `${id}-f${fi + 1}`);
      while (usedFields.has(fid)) fid = `${fid}x`;
      usedFields.add(fid);
      return {
        id: fid,
        name: str(f.name, SCHEMA_LIMITS.name),
        type: isOneOf(FIELD_TYPES, f.type) ? f.type : "text",
        primaryKey: bool(f.primaryKey),
        required: bool(f.required) || bool(f.primaryKey),
      };
    });
    return { id, name: str(t.name, SCHEMA_LIMITS.name), purpose: str(t.purpose, SCHEMA_LIMITS.purpose), fields };
  });
  const usedRelations = new Set<string>();
  const relations = (Array.isArray(value.relations) ? value.relations.filter(isObject) : []).slice(0, SCHEMA_LIMITS.maxRelations).map((r, ri) => {
    let id = safeId(r.id, `rl-${ri + 1}`);
    while (usedRelations.has(id)) id = `${id}x`;
    usedRelations.add(id);
    return {
      id,
      parentTableId: typeof r.parentTableId === "string" ? r.parentTableId : "",
      childTableId: typeof r.childTableId === "string" ? r.childTableId : "",
      fkFieldId: typeof r.fkFieldId === "string" ? r.fkFieldId : "",
    };
  });
  return { tables, relations };
}

// ---------------------------------------------------------------------------
// Validation

export type SchemaIssue =
  | { code: "noTables" }
  | { code: "tableName"; table: number; problem: "missing" | "invalid" | "reserved" | "duplicate" }
  | { code: "noFields"; table: number }
  | { code: "primaryKey"; table: number; found: number }
  | { code: "fieldName"; table: number; field: number; problem: "missing" | "invalid" | "reserved" | "duplicate" }
  | { code: "relation"; relation: number; problem: "table" | "field" | "self" | "type" | "noKey" };

function nameProblem(name: string, seen: Set<string>): "missing" | "invalid" | "reserved" | "duplicate" | null {
  if (!name) return "missing";
  if (!IDENTIFIER.test(name)) return "invalid";
  if (RESERVED.has(name)) return "reserved";
  if (seen.has(name)) return "duplicate";
  seen.add(name);
  return null;
}

export function schemaIssues(schema: AbpSchema): SchemaIssue[] {
  const issues: SchemaIssue[] = [];
  if (!schema.tables.length) issues.push({ code: "noTables" });
  const tableNames = new Set<string>();
  schema.tables.forEach((t, ti) => {
    const tp = nameProblem(t.name, tableNames);
    if (tp) issues.push({ code: "tableName", table: ti, problem: tp });
    if (!t.fields.length) issues.push({ code: "noFields", table: ti });
    const pks = t.fields.filter((f) => f.primaryKey).length;
    if (t.fields.length && pks !== 1) issues.push({ code: "primaryKey", table: ti, found: pks });
    const fieldNames = new Set<string>();
    t.fields.forEach((f, fi) => {
      const fp = nameProblem(f.name, fieldNames);
      if (fp) issues.push({ code: "fieldName", table: ti, field: fi, problem: fp });
    });
  });
  schema.relations.forEach((r, ri) => {
    const parent = schema.tables.find((t) => t.id === r.parentTableId);
    const child = schema.tables.find((t) => t.id === r.childTableId);
    if (!parent || !child) return issues.push({ code: "relation", relation: ri, problem: "table" });
    if (parent.id === child.id) return issues.push({ code: "relation", relation: ri, problem: "self" });
    const fk = child.fields.find((f) => f.id === r.fkFieldId);
    if (!fk) return issues.push({ code: "relation", relation: ri, problem: "field" });
    if (!parent.fields.some((f) => f.primaryKey)) return issues.push({ code: "relation", relation: ri, problem: "noKey" });
    if (fk.primaryKey || !(fk.type === "id" || fk.type === "integer")) issues.push({ code: "relation", relation: ri, problem: "type" });
  });
  return issues;
}

export function describeSchemaIssue(issue: SchemaIssue, schema: AbpSchema, m: Messages): string {
  const t = m.abp.db.issues;
  const tableLabel = (i: number) => schema.tables[i]?.name || m.abp.db.tableN(i + 1);
  switch (issue.code) {
    case "noTables":
      return t.noTables;
    case "tableName":
      return t.tableName[issue.problem](tableLabel(issue.table));
    case "noFields":
      return t.noFields(tableLabel(issue.table));
    case "primaryKey":
      return t.primaryKey(tableLabel(issue.table), issue.found);
    case "fieldName": {
      const f = schema.tables[issue.table]?.fields[issue.field];
      return t.fieldName[issue.problem](tableLabel(issue.table), f?.name || m.abp.db.fieldN(issue.field + 1));
    }
    case "relation":
      return t.relation[issue.problem](issue.relation + 1);
  }
}

// ---------------------------------------------------------------------------
// Relationship helpers

export function primaryKeyOf(t: AbpTable): AbpField | undefined {
  return t.fields.find((f) => f.primaryKey);
}

/** Field ids that are foreign keys (child side of a relation). */
export function foreignKeyIds(schema: AbpSchema): Set<string> {
  return new Set(schema.relations.map((r) => r.fkFieldId));
}

/**
 * Adds "one <parent> has many <child>" — creates `<parent>_id` in the child when needed.
 * Returns the new schema (pure).
 */
export function addRelation(schema: AbpSchema, parentTableId: string, childTableId: string, fkFieldId?: string): AbpSchema {
  const parent = schema.tables.find((t) => t.id === parentTableId);
  const child = schema.tables.find((t) => t.id === childTableId);
  if (!parent || !child || parent.id === child.id) return schema;
  let tables = schema.tables;
  let fkId = fkFieldId;
  if (!fkId) {
    const base = `${toIdentifier(parent.name) || "parent"}_id`;
    const existing = child.fields.find((f) => f.name === base);
    if (existing) fkId = existing.id;
    else {
      const field: AbpField = { id: newId("fd"), name: base, type: "id", primaryKey: false, required: true };
      fkId = field.id;
      tables = schema.tables.map((t) => (t.id === child.id ? { ...t, fields: [...t.fields, field].slice(0, SCHEMA_LIMITS.maxFields) } : t));
    }
  }
  const relation: AbpRelation = { id: newId("rl"), parentTableId, childTableId, fkFieldId: fkId };
  return { tables, relations: [...schema.relations, relation].slice(0, SCHEMA_LIMITS.maxRelations) };
}

/** Removing a table also removes its relations. */
export function removeTable(schema: AbpSchema, tableId: string): AbpSchema {
  return {
    tables: schema.tables.filter((t) => t.id !== tableId),
    relations: schema.relations.filter((r) => r.parentTableId !== tableId && r.childTableId !== tableId),
  };
}

/** Removing a field also removes relations that use it as their foreign key. */
export function removeField(schema: AbpSchema, tableId: string, fieldId: string): AbpSchema {
  return {
    tables: schema.tables.map((t) => (t.id === tableId ? { ...t, fields: t.fields.filter((f) => f.id !== fieldId) } : t)),
    relations: schema.relations.filter((r) => r.fkFieldId !== fieldId),
  };
}

// ---------------------------------------------------------------------------
// Suggested SQL (text only — for the student's own Neon database)

const SQL_TYPES: Record<FieldType, string> = {
  id: "INTEGER",
  text: "TEXT",
  integer: "INTEGER",
  decimal: "NUMERIC(10, 2)",
  boolean: "BOOLEAN",
  datetime: "TIMESTAMPTZ",
};

/** Parents before children, so inline REFERENCES always point to an existing table. */
function orderTables(schema: AbpSchema): AbpTable[] {
  const done = new Set<string>();
  const out: AbpTable[] = [];
  const visit = (t: AbpTable, stack: Set<string>) => {
    if (done.has(t.id) || stack.has(t.id)) return;
    stack.add(t.id);
    for (const r of schema.relations.filter((x) => x.childTableId === t.id)) {
      const p = schema.tables.find((x) => x.id === r.parentTableId);
      if (p) visit(p, stack);
    }
    done.add(t.id);
    out.push(t);
  };
  schema.tables.forEach((t) => visit(t, new Set()));
  return out;
}

export function schemaToSql(schema: AbpSchema): string {
  const blocks = orderTables(schema)
    .filter((t) => t.name)
    .map((t) => {
      const lines = t.fields
        .filter((f) => f.name)
        .map((f) => {
          const rel = schema.relations.find((r) => r.fkFieldId === f.id && r.childTableId === t.id);
          const parent = rel && schema.tables.find((x) => x.id === rel.parentTableId);
          const parentKey = parent && primaryKeyOf(parent);
          let type = SQL_TYPES[f.type];
          if (f.primaryKey && f.type === "id") type = "SERIAL";
          let line = `  ${f.name} ${type}`;
          if (f.primaryKey) line += " PRIMARY KEY";
          else if (f.required) line += " NOT NULL";
          if (!f.primaryKey && f.type === "datetime" && f.name === "created_at") line += " DEFAULT now()";
          if (parent?.name && parentKey?.name) line += ` REFERENCES ${parent.name}(${parentKey.name}) ON DELETE CASCADE`;
          return line;
        });
      return `CREATE TABLE IF NOT EXISTS ${t.name} (\n${lines.join(",\n")}\n);`;
    });
  return blocks.join("\n\n");
}

/** "users 1 → many tasks (tasks.user_id)" lines for prompts and the blueprint. */
export function relationLines(schema: AbpSchema, many: string): string[] {
  return schema.relations.flatMap((r) => {
    const p = schema.tables.find((t) => t.id === r.parentTableId);
    const c = schema.tables.find((t) => t.id === r.childTableId);
    const f = c?.fields.find((x) => x.id === r.fkFieldId);
    return p && c && f ? [`${p.name || "?"} 1 → ${many} ${c.name || "?"} (${c.name || "?"}.${f.name || "?"})`] : [];
  });
}

// ---------------------------------------------------------------------------
// Diagram layout (pure numbers; rendered as SVG by components/abp/SchemaDiagram.tsx)

export const DIAGRAM = { boxW: 230, header: 38, row: 26, padY: 10, gapX: 70, gapY: 56, margin: 24 } as const;

export type DiagramBox = { table: AbpTable; x: number; y: number; w: number; h: number };
export type DiagramEdge = { relation: AbpRelation; from: { x: number; y: number }; to: { x: number; y: number }; parentSide: "left" | "right"; childSide: "left" | "right" };

export function diagramLayout(schema: AbpSchema, columns = 3): { boxes: DiagramBox[]; edges: DiagramEdge[]; width: number; height: number } {
  const cols = Math.max(1, Math.min(columns, schema.tables.length || 1));
  const heights = schema.tables.map((t) => DIAGRAM.header + Math.max(1, t.fields.length) * DIAGRAM.row + DIAGRAM.padY);
  const rowHeights: number[] = [];
  heights.forEach((h, i) => {
    const r = Math.floor(i / cols);
    rowHeights[r] = Math.max(rowHeights[r] ?? 0, h);
  });
  const boxes: DiagramBox[] = schema.tables.map((table, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const y = DIAGRAM.margin + rowHeights.slice(0, row).reduce((s, h) => s + h + DIAGRAM.gapY, 0);
    return { table, x: DIAGRAM.margin + col * (DIAGRAM.boxW + DIAGRAM.gapX), y, w: DIAGRAM.boxW, h: heights[i] };
  });
  const rowY = (box: DiagramBox, fieldId: string | undefined) => {
    const idx = Math.max(0, box.table.fields.findIndex((f) => f.id === fieldId));
    return box.y + DIAGRAM.header + idx * DIAGRAM.row + DIAGRAM.row / 2;
  };
  const edges: DiagramEdge[] = schema.relations.flatMap((relation) => {
    const p = boxes.find((b) => b.table.id === relation.parentTableId);
    const c = boxes.find((b) => b.table.id === relation.childTableId);
    if (!p || !c || p === c) return [];
    const pk = primaryKeyOf(p.table);
    const parentSide = p.x <= c.x ? "right" : "left";
    const childSide = p.x <= c.x ? (p.x === c.x ? "right" : "left") : "right";
    return [
      {
        relation,
        parentSide,
        childSide,
        from: { x: parentSide === "right" ? p.x + p.w : p.x, y: rowY(p, pk?.id) },
        to: { x: childSide === "right" ? c.x + c.w : c.x, y: rowY(c, relation.fkFieldId) },
      },
    ];
  });
  const width = DIAGRAM.margin * 2 + cols * DIAGRAM.boxW + (cols - 1) * DIAGRAM.gapX;
  const height = DIAGRAM.margin * 2 + rowHeights.reduce((s, h) => s + h, 0) + Math.max(0, rowHeights.length - 1) * DIAGRAM.gapY;
  return { boxes, edges, width, height: Math.max(height, 120) };
}
