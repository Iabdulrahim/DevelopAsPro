"use client";

import { useId, useState } from "react";
import { abpChecklistItems } from "@/lib/abp/course";
import {
  addRelation,
  describeSchemaIssue,
  emptySchema,
  FIELD_TYPES,
  IDENTIFIER,
  newField,
  newTable,
  RESERVED,
  removeField,
  removeTable,
  schemaIssues,
  SCHEMA_LIMITS,
  toIdentifier,
  type AbpField,
  type AbpSchema,
  type AbpTable,
  type FieldType,
} from "@/lib/abp/database";
import { Checklist } from "../Checklist";
import { CopyButton } from "../CopyButton";
import { TextArea, TextField } from "../FormField";
import { AddButton, Item, replaceAt } from "../FormBlocks";
import { useI18n } from "../I18nProvider";
import { AlertIcon, CheckCircleIcon, TrashIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn, card, input } from "../ui";
import { useAbpStep } from "../steps/StepContext";
import { AbpSummaryCard } from "./AbpSummaryCard";
import { SchemaDiagram } from "./SchemaDiagram";

function useSchema() {
  const { values, set } = useAbpStep();
  const schema = values.dbSchema && typeof values.dbSchema === "object" ? (values.dbSchema as AbpSchema) : emptySchema();
  return { schema: { tables: schema.tables ?? [], relations: schema.relations ?? [] }, setSchema: (s: AbpSchema) => set("dbSchema", s) };
}

/** Live list of what still needs fixing (or a green "all good"). */
function SchemaIssues({ schema, only }: { schema: AbpSchema; only?: "relations" }) {
  const { m } = useI18n();
  const t = m.abp.db;
  const issues = schemaIssues(schema).filter((i) => (only === "relations" ? i.code === "relation" : true));
  if (!issues.length)
    return (
      <p role="status" className="flex items-center gap-2 rounded-control border border-green bg-green-soft p-3 text-sm font-semibold">
        <CheckCircleIcon className="size-4 shrink-0" /> {t.allGood}
      </p>
    );
  return (
    <div role="status" className="rounded-control border-2 border-orange bg-orange-soft p-3 text-sm">
      <p className="flex items-center gap-2 font-bold">
        <AlertIcon className="size-4 shrink-0" /> {t.issuesTitle}
      </p>
      <ul className="mt-1 list-disc space-y-0.5 ps-6">
        {issues.slice(0, 8).map((issue, i) => (
          <li key={i}>
            <bdi>{describeSchemaIssue(issue, schema, m)}</bdi>
          </li>
        ))}
      </ul>
    </div>
  );
}

// 3.1 -----------------------------------------------------------------------
export function IdentifyData() {
  const { m, abp } = useI18n();
  const { data, text, set } = useAbpStep();
  const t = m.abp.dataStep;
  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <AbpSummaryCard data={data} compact />
      <section className={`${card} space-y-4 p-4 sm:p-5`}>
        <TextArea label={t.rememberLabel} hint={t.rememberHint} required value={text("dataRemember")} onChange={(v) => set("dataRemember", v)} maxLength={1000} rows={3} placeholder={t.rememberPlaceholder} />
        <TextArea label={t.recordsLabel} hint={t.recordsHint} value={text("dataRecords")} onChange={(v) => set("dataRecords", v)} maxLength={1000} rows={2} placeholder={t.recordsPlaceholder} />
        <TextArea label={t.persistLabel} value={text("dataPersist")} onChange={(v) => set("dataPersist", v)} maxLength={1000} rows={2} placeholder={t.persistPlaceholder} />
      </section>
      <PromptCard code="ABP-3A" title={t.promptTitle} description={t.promptDescription} prompt={abp.A3A(data)} tool="chatgpt" destination={t.destination} />
    </>
  );
}

// 3.2 -----------------------------------------------------------------------
export function SchemaBuilder() {
  const { m } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.db;
  const { schema, setSchema } = useSchema();
  const setTable = (i: number, patch: Partial<AbpTable>) => setSchema({ ...schema, tables: replaceAt(schema.tables, i, { ...schema.tables[i], ...patch }) });

  return (
    <>
      <InfoCard title={t.explain.title}>
        <ul className="space-y-1 text-sm">
          {[t.explain.table, t.explain.field, t.explain.row, t.explain.key, t.explain.foreign].map((line) => (
            <li key={line}>
              <Rich text={line} />
            </li>
          ))}
        </ul>
      </InfoCard>
      {data.dataRemember && (
        <InfoCard tone="sage" title={m.abp.dataStep.rememberLabel}>
          <p dir="auto" className="whitespace-pre-wrap text-start text-sm">
            {data.dataRemember}
          </p>
        </InfoCard>
      )}
      <section className={`${card} space-y-4 p-4 sm:p-5`}>
        {!schema.tables.length && (
          <p className="text-sm text-navy-soft">
            <Rich text={t.empty} />
          </p>
        )}
        {schema.tables.map((table, ti) => (
          <TableEditor
            key={table.id}
            table={table}
            index={ti}
            schema={schema}
            onChange={(patch) => setTable(ti, patch)}
            onRemove={() => {
              if (window.confirm(t.confirmRemoveTable(table.name || t.tableN(ti + 1)))) setSchema(removeTable(schema, table.id));
            }}
            onRemoveField={(fieldId) => setSchema(removeField(schema, table.id, fieldId))}
          />
        ))}
        {schema.tables.length < SCHEMA_LIMITS.maxTables ? (
          <AddButton label={t.addTable} onClick={() => setSchema({ ...schema, tables: [...schema.tables, newTable()] })} />
        ) : (
          <p className="text-sm text-navy-soft">{t.limitTables}</p>
        )}
        <SchemaIssues schema={schema} />
      </section>
      <section aria-labelledby="diagram-preview">
        <h2 id="diagram-preview" className="mb-2 text-lg font-bold">
          {t.diagramTitle}
        </h2>
        <SchemaDiagram schema={schema} />
      </section>
    </>
  );
}

function TableEditor({
  table,
  index,
  schema,
  onChange,
  onRemove,
  onRemoveField,
}: {
  table: AbpTable;
  index: number;
  schema: AbpSchema;
  onChange: (patch: Partial<AbpTable>) => void;
  onRemove: () => void;
  onRemoveField: (fieldId: string) => void;
}) {
  const { m } = useI18n();
  const t = m.abp.db;
  const pkName = useId();
  const suggestion = toIdentifier(table.name);
  const showFix = table.name && !IDENTIFIER.test(table.name) && suggestion && IDENTIFIER.test(suggestion) && suggestion !== table.name;
  const setField = (fi: number, patch: Partial<AbpField>) => onChange({ fields: replaceAt(table.fields, fi, { ...table.fields[fi], ...patch }) });
  const fkParent = (fieldId: string) => {
    const r = schema.relations.find((x) => x.fkFieldId === fieldId && x.childTableId === table.id);
    return r ? schema.tables.find((x) => x.id === r.parentTableId)?.name : undefined;
  };

  return (
    <Item title={<bdi>{table.name ? `${t.tableN(index + 1)} · ${table.name}` : t.tableN(index + 1)}</bdi>} onRemove={onRemove} removeLabel={t.removeTable}>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <TextField label={t.tableName} hint={t.tableNameHint} required ltr value={table.name} onChange={(name) => onChange({ name })} maxLength={SCHEMA_LIMITS.name} />
          {showFix && (
            <button type="button" className="mt-1 text-sm font-semibold text-blue underline-offset-4 hover:underline" onClick={() => onChange({ name: suggestion })}>
              {t.fixName(suggestion)}
            </button>
          )}
          {RESERVED.has(table.name) && (
            <button type="button" className="mt-1 block text-sm font-semibold text-blue underline-offset-4 hover:underline" onClick={() => onChange({ name: `${table.name}s` })}>
              {t.fixName(`${table.name}s`)}
            </button>
          )}
        </div>
        <TextField label={t.purpose} value={table.purpose} onChange={(purpose) => onChange({ purpose })} maxLength={SCHEMA_LIMITS.purpose} />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-bold">{t.fields}</legend>
        <ul className="space-y-2">
          {table.fields.map((f, fi) => {
            const parent = fkParent(f.id);
            return (
              <li key={f.id} className="grid items-end gap-2 rounded-control border border-line bg-white p-2 sm:grid-cols-[1fr_10rem_auto_auto_auto]">
                <div>
                  <label className="mb-1 block text-xs font-bold" htmlFor={`${f.id}-name`}>
                    {t.fieldName}
                  </label>
                  <input id={`${f.id}-name`} dir="ltr" className={`${input} font-mono`} value={f.name} maxLength={SCHEMA_LIMITS.name} onChange={(e) => setField(fi, { name: e.target.value })} />
                  {parent && <p className="mt-0.5 text-xs font-semibold text-blue">{t.foreignKeyTo(parent)}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold" htmlFor={`${f.id}-type`}>
                    {t.fieldType}
                  </label>
                  <select id={`${f.id}-type`} className={input} value={f.type} onChange={(e) => setField(fi, { type: e.target.value as FieldType })} title={m.abp.fieldTypes[f.type].description}>
                    {FIELD_TYPES.map((ft) => (
                      <option key={ft} value={ft}>
                        {m.abp.fieldTypes[ft].title}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex min-h-11 items-center gap-1.5 text-sm font-semibold">
                  <input
                    type="radio"
                    name={pkName}
                    checked={f.primaryKey}
                    onChange={() => onChange({ fields: table.fields.map((x) => ({ ...x, primaryKey: x.id === f.id, required: x.id === f.id ? true : x.required })) })}
                    className="size-4 accent-navy"
                  />
                  {t.primaryKey}
                </label>
                <label className="flex min-h-11 items-center gap-1.5 text-sm font-semibold">
                  <input type="checkbox" checked={f.required} disabled={f.primaryKey} onChange={(e) => setField(fi, { required: e.target.checked })} className="size-4 accent-navy" />
                  {t.required}
                </label>
                <button type="button" className={`${btn.ghost} min-h-11 px-3`} onClick={() => onRemoveField(f.id)} aria-label={t.removeField(f.name || t.fieldN(fi + 1))}>
                  <TrashIcon className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer font-semibold text-blue">{t.typesGuide}</summary>
          <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr]">
            {FIELD_TYPES.map((ft) => (
              <div key={ft} className="contents">
                <dt className="font-semibold">{m.abp.fieldTypes[ft].title}</dt>
                <dd className="text-navy-soft">{m.abp.fieldTypes[ft].description}</dd>
              </div>
            ))}
          </dl>
        </details>
        {table.fields.length < SCHEMA_LIMITS.maxFields && <AddButton label={t.addField} onClick={() => onChange({ fields: [...table.fields, newField()] })} />}
      </fieldset>
    </Item>
  );
}

// 3.3 -----------------------------------------------------------------------
export function DatabaseDiagram() {
  const { m } = useI18n();
  const t = m.abp.db;
  const { schema, setSchema } = useSchema();
  const [parent, setParent] = useState("");
  const [child, setChild] = useState("");
  const [fk, setFk] = useState("");
  const childTable = schema.tables.find((x) => x.id === child);
  const parentTable = schema.tables.find((x) => x.id === parent);
  const candidates = childTable?.fields.filter((f) => !f.primaryKey && (f.type === "id" || f.type === "integer")) ?? [];
  const newFkName = `${toIdentifier(parentTable?.name ?? "") || "parent"}_id`;
  const tableName = (id: string) => schema.tables.find((x) => x.id === id)?.name || "?";

  function add() {
    if (!parent || !child || parent === child) return;
    setSchema(addRelation(schema, parent, child, fk || undefined));
    setFk("");
  }

  return (
    <>
      <InfoCard tone="sage" title={t.relationsTitle}>
        <p>
          <Rich text={t.relationsIntro} />
        </p>
      </InfoCard>
      <section className={`${card} space-y-4 p-4 sm:p-5`}>
        {schema.tables.length < 2 ? (
          <p className="text-sm text-navy-soft">{t.needTwo}</p>
        ) : (
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.3fr_auto]">
            <label className="block text-sm font-bold">
              {t.each}
              <select className={`${input} mt-1 font-mono font-normal`} dir="ltr" value={parent} onChange={(e) => setParent(e.target.value)}>
                <option value="">—</option>
                {schema.tables.map((tb) => (
                  <option key={tb.id} value={tb.id}>
                    {tb.name || "?"}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-bold">
              {t.hasMany}
              <select
                className={`${input} mt-1 font-mono font-normal`}
                dir="ltr"
                value={child}
                onChange={(e) => {
                  setChild(e.target.value);
                  setFk("");
                }}
              >
                <option value="">—</option>
                {schema.tables
                  .filter((tb) => tb.id !== parent)
                  .map((tb) => (
                    <option key={tb.id} value={tb.id}>
                      {tb.name || "?"}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-sm font-bold">
              {t.fkField}
              <select className={`${input} mt-1 font-mono text-sm font-normal`} dir="ltr" value={fk} onChange={(e) => setFk(e.target.value)} disabled={!childTable || !parentTable}>
                <option value="">{t.newFk(newFkName)}</option>
                {candidates.map((f) => (
                  <option key={f.id} value={f.id}>
                    {childTable?.name}.{f.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className={btn.secondary} onClick={add} disabled={!parent || !child}>
              {t.addRelation}
            </button>
          </div>
        )}
        {schema.relations.length ? (
          <ul className="space-y-2">
            {schema.relations.map((r) => {
              const c = schema.tables.find((x) => x.id === r.childTableId);
              const field = c?.fields.find((f) => f.id === r.fkFieldId)?.name || "?";
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-3 py-2">
                  <span dir="ltr" className="ltr font-mono text-sm">
                    {tableName(r.parentTableId)} 1 → {t.many} {tableName(r.childTableId)} ({tableName(r.childTableId)}.{field})
                  </span>
                  <button type="button" className={`${btn.ghost} min-h-9 px-3 py-1.5`} onClick={() => setSchema({ ...schema, relations: schema.relations.filter((x) => x.id !== r.id) })}>
                    <TrashIcon className="size-4" /> {t.removeRelation}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-navy-soft">{t.noRelations}</p>
        )}
        <SchemaIssues schema={schema} />
      </section>
      <section aria-labelledby="diagram">
        <h2 id="diagram" className="mb-2 text-lg font-bold">
          {t.diagramLabel}
        </h2>
        <SchemaDiagram schema={schema} />
      </section>
    </>
  );
}

// 3.4 -----------------------------------------------------------------------
export function DatabasePrompt() {
  const { m, abp } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.dbPrompt;
  const sql = data.dbSchema?.tables?.length ? abp.sql(data) : "";
  return (
    <>
      <section className={`${card} space-y-3 p-4 sm:p-5`} aria-labelledby="sql-title">
        <h2 id="sql-title" className="text-lg font-bold">
          {t.sqlTitle}
        </h2>
        <p className="text-sm text-navy-soft">
          <Rich text={t.sqlIntro} />
        </p>
        {sql ? (
          <>
            <pre dir="ltr" className="ltr max-h-80 overflow-auto rounded-control bg-navy p-3 text-start font-mono text-[0.8rem] leading-relaxed text-white">
              {sql}
            </pre>
            <CopyButton text={sql} label={m.common.copy} className={btn.ghost} />
          </>
        ) : (
          <p className="text-sm font-semibold text-danger">{t.noSchema}</p>
        )}
      </section>
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard code="ABP-3B" title={t.promptTitle} description={t.promptDescription} prompt={abp.A3B(data)} tool="codex" destination={m.abp.destinations.codex} />
    </>
  );
}

// 3.5 -----------------------------------------------------------------------
export function DatabaseChecklist() {
  const { m } = useI18n();
  const { list, set, text } = useAbpStep();
  const t = m.abp.dbChecklist;
  return (
    <>
      <InfoCard tone="orange">
        <p>
          <Rich text={t.warning} />
        </p>
      </InfoCard>
      <Checklist legend={t.checklist} items={abpChecklistItems("database", m)} value={list("dbChecklist")} onChange={(v) => set("dbChecklist", v)} />
      <TextArea label={t.notesLabel} hint={t.notesHint} value={text("dbNotes")} onChange={(v) => set("dbNotes", v)} maxLength={1500} rows={3} />
    </>
  );
}
