/**
 * Generic, tolerant extraction of ONE JSON object from a pasted ChatGPT answer.
 * Shared by every strict-JSON import (QIIB Final Project Plan, ABP idea and page plan).
 * Pure module — safe for client and server.
 */

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Removes invisible characters that break JSON.parse: BOM, zero-width characters, and the
 * left-to-right / right-to-left direction marks that copying Arabic text often adds; also turns
 * non-breaking spaces into normal spaces.
 */
export function normaliseAiText(raw: string): string {
  return raw
    .replace(/[﻿​-‏⁠؜‪-‮⁦-⁩]/g, "")
    .replace(/ /g, " ")
    .replace(/\r\n?/g, "\n")
    .trim();
}

/** End index (inclusive) of the balanced {...} starting at `start`, respecting strings; -1 if unbalanced. */
function matchBrace(text: string, start: number): number {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i;
  }
  return -1;
}

/**
 * Small, safe repairs for common copy/paste damage: raw line breaks/tabs inside strings and
 * trailing commas. String contents are never otherwise changed.
 */
function repairJson(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") {
        out += c + (text[i + 1] ?? "");
        i++;
      } else if (c === '"') {
        inString = false;
        out += c;
      } else if (c === "\n") out += "\\n";
      else if (c === "\t") out += "\\t";
      else out += c;
    } else if (c === '"') {
      inString = true;
      out += c;
    } else if (c === ",") {
      const rest = text.slice(i + 1).match(/^\s*([}\]])/);
      if (!rest) out += c; // drop trailing comma before } or ]
    } else out += c;
  }
  return out;
}

function tryParse(candidate: string): unknown {
  try {
    return JSON.parse(candidate);
  } catch {
    try {
      return JSON.parse(repairJson(candidate));
    } catch {
      return undefined;
    }
  }
}

/**
 * Finds the wanted object in a pasted answer. Tolerates ```json fences and short text before/after:
 * tries each "{" in turn and returns the first object that parses AND passes `accept`
 * (so nested objects of a cut-off answer are never mistaken for the whole answer).
 */
export function extractJsonObject(raw: string, accept: (v: Record<string, unknown>) => boolean): { found: boolean; value?: Record<string, unknown> } {
  const text = normaliseAiText(raw);
  let found = false;
  let from = 0;
  for (let attempts = 0; attempts < 25; attempts++) {
    const start = text.indexOf("{", from);
    if (start === -1) break;
    found = true;
    const end = matchBrace(text, start);
    const value = tryParse(end === -1 ? text.slice(start) : text.slice(start, end + 1));
    if (isObject(value) && accept(value)) return { found, value };
    from = start + 1;
  }
  return { found };
}

/** ChatGPT sometimes wraps the answer: { "projectPlan": { … } } → the inner object. */
export function unwrapSingle(value: Record<string, unknown>, expectedKey: string): Record<string, unknown> {
  const only = Object.values(value);
  return !(expectedKey in value) && only.length === 1 && isObject(only[0]) ? only[0] : value;
}

// ---------------------------------------------------------------------------
// Tolerant coercion helpers (never throw)

/** Normalises line endings and trims; keeps multi-line text intact. */
export function str(v: unknown, max: number): string {
  if (typeof v === "number" || typeof v === "boolean") v = String(v);
  if (typeof v !== "string") return "";
  return v.replace(/\r\n?/g, "\n").trim().slice(0, max);
}

/** Strips a leading bullet or "1." / "1)" marker from a line. */
function unbullet(line: string): string {
  return line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim();
}

/** Textarea text (one item per line) → list. Shared by importers and step forms. */
export function textToList(text: string): string[] {
  return text.split(/\r?\n/).map(unbullet).filter(Boolean);
}

/** One list item on a single line ("Name: description" objects are joined too). */
export function listItem(v: unknown, max: number): string {
  if (isObject(v)) v = Object.values(v).map((x) => str(x, max)).filter(Boolean).join(" — ");
  return str(v, max).replace(/\s*\n\s*/g, " ");
}

/** Array → list of strings. A plain string becomes its lines (or its comma parts when `commas`). */
export function strList(v: unknown, opts: { max: number; maxItems: number; keepEmpty?: boolean; commas?: boolean }): string[] {
  let items: string[];
  if (Array.isArray(v)) items = v.map((x) => listItem(x, opts.max));
  else if (typeof v === "string") {
    const lines = textToList(v);
    items = opts.commas && lines.length === 1 ? lines[0].split(/\s*[,،]\s*/) : lines;
    items = items.map((x) => x.slice(0, opts.max));
  } else return [];
  if (!opts.keepEmpty) items = items.filter(Boolean);
  return items.slice(0, opts.maxItems);
}
