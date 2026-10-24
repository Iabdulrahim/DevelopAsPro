"use client";

import { useEffect, useRef, useState } from "react";
import { diagramLayout, DIAGRAM, foreignKeyIds, type AbpSchema } from "@/lib/abp/database";
import { useI18n } from "../I18nProvider";

/**
 * Automatically drawn database diagram (plain SVG — no diagram library). Tables, fields, primary
 * keys, foreign keys and one-to-many lines update live from the schema editor. Identifiers are
 * technical names, so the drawing is always left-to-right. A text version is provided for screen readers.
 */
export function SchemaDiagram({ schema }: { schema: AbpSchema }) {
  const { m } = useI18n();
  const t = m.abp.db;
  const wrap = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(3);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const update = () => setColumns(el.clientWidth < 520 ? 1 : el.clientWidth < 820 ? 2 : 3);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!schema.tables.length)
    return (
      <div ref={wrap} className="flex min-h-32 items-center justify-center rounded-card border border-dashed border-line bg-white p-6 text-sm text-navy-soft">
        {t.diagramEmpty}
      </div>
    );

  const { boxes, edges, width, height } = diagramLayout(schema, columns);
  const fks = foreignKeyIds(schema);
  const tableName = (id: string) => schema.tables.find((x) => x.id === id)?.name || "?";

  return (
    <div ref={wrap} dir="ltr" className="overflow-x-auto rounded-card border border-line bg-cream p-2">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ minWidth: Math.min(width, 300), maxHeight: 640 }} role="img" aria-labelledby="schema-diagram-title">
        <title id="schema-diagram-title">{t.diagramLabel}</title>
        <defs>
          <marker id="many" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 6 L11 0 M0 6 L11 6 M0 6 L11 12" className="stroke-blue" strokeWidth="1.5" fill="none" />
          </marker>
          <marker id="one" viewBox="0 0 12 12" refX="2" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M6 0 L6 12" className="stroke-blue" strokeWidth="1.8" fill="none" />
          </marker>
        </defs>

        {edges.map((e) => {
          const out = (side: "left" | "right") => (side === "right" ? 1 : -1) * 34;
          const d = `M ${e.from.x} ${e.from.y} C ${e.from.x + out(e.parentSide)} ${e.from.y}, ${e.to.x + out(e.childSide)} ${e.to.y}, ${e.to.x} ${e.to.y}`;
          return (
            <g key={e.relation.id}>
              <path d={d} className="stroke-blue" strokeWidth="2" fill="none" markerStart="url(#one)" markerEnd="url(#many)" />
              <text x={e.from.x + out(e.parentSide) / 2} y={e.from.y - 6} textAnchor="middle" className="fill-blue text-[11px] font-bold">
                1
              </text>
              <text x={e.to.x + out(e.childSide) * 0.75} y={e.to.y - 12} textAnchor="middle" className="fill-blue text-[11px] font-bold">
                N
              </text>
            </g>
          );
        })}

        {boxes.map((b) => (
          <g key={b.table.id}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="10" className="fill-white stroke-navy/25" strokeWidth="1" />
            <path d={`M ${b.x} ${b.y + DIAGRAM.header} V ${b.y + 10} Q ${b.x} ${b.y} ${b.x + 10} ${b.y} H ${b.x + b.w - 10} Q ${b.x + b.w} ${b.y} ${b.x + b.w} ${b.y + 10} V ${b.y + DIAGRAM.header} Z`} className="fill-navy" />
            <text x={b.x + 12} y={b.y + 24} className="fill-white text-[14px] font-bold">
              {b.table.name || "?"}
            </text>
            {b.table.fields.map((f, i) => {
              const y = b.y + DIAGRAM.header + i * DIAGRAM.row;
              const fk = fks.has(f.id);
              return (
                <g key={f.id}>
                  {i > 0 && <line x1={b.x + 8} x2={b.x + b.w - 8} y1={y} y2={y} className="stroke-navy/10" />}
                  {f.primaryKey && <rect x={b.x + 8} y={y + 6} width="24" height="14" rx="3" className="fill-orange" />}
                  {f.primaryKey && (
                    <text x={b.x + 20} y={y + 17} textAnchor="middle" className="fill-navy text-[9px] font-bold">
                      {t.pk}
                    </text>
                  )}
                  {fk && <rect x={b.x + 8} y={y + 6} width="24" height="14" rx="3" className="fill-blue" />}
                  {fk && (
                    <text x={b.x + 20} y={y + 17} textAnchor="middle" className="fill-white text-[9px] font-bold">
                      {t.fk}
                    </text>
                  )}
                  <text x={b.x + 40} y={y + 17} className={`fill-navy text-[12px] ${f.primaryKey ? "font-bold" : ""}`}>
                    {f.name || "?"}
                    {f.required && !f.primaryKey ? " *" : ""}
                  </text>
                  <text x={b.x + b.w - 10} y={y + 17} textAnchor="end" className="fill-navy/60 font-mono text-[10px]">
                    {f.type}
                  </text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="sr-only">
        <ul>
          {schema.tables.map((tb) => (
            <li key={tb.id}>
              {tb.name}: {tb.fields.map((f) => `${f.name} (${f.type}${f.primaryKey ? `, ${t.pk}` : ""}${fks.has(f.id) ? `, ${t.fk}` : ""})`).join(", ")}
            </li>
          ))}
        </ul>
        <ul>
          {schema.relations.map((r) => {
            const child = schema.tables.find((x) => x.id === r.childTableId);
            return <li key={r.id}>{t.relationText(tableName(r.parentTableId), tableName(r.childTableId), child?.fields.find((f) => f.id === r.fkFieldId)?.name || "?")}</li>;
          })}
        </ul>
      </div>
    </div>
  );
}
