/**
 * ABP Workshop 1 · Step 5 — the design of the STUDENT'S app (colours, light/dark, typography,
 * corner radius, overall style). Stored as structured data under `appTheme`.
 * These are design decisions for the app the student builds; App Studio itself always uses the
 * CamelCode tokens in app/globals.css. Pure module.
 */
import { isObject } from "../json-import";
import {
  CUSTOM_PALETTE,
  FONT_STYLES,
  isOneOf,
  PALETTE_IDS,
  PALETTES,
  RADIUS_STYLES,
  THEME_MODES,
  VISUAL_STYLES,
  type FontStyleId,
  type RadiusId,
  type ThemeMode,
  type VisualStyleId,
} from "./options";

export type AbpTheme = {
  paletteId: string; // a PALETTES id or "custom"
  primary: string; // #RRGGBB
  secondary: string;
  background: string;
  mode: ThemeMode;
  font: FontStyleId | "";
  radius: RadiusId | "";
  style: VisualStyleId | "";
};

export const HEX = /^#[0-9a-fA-F]{6}$/;

export function defaultTheme(): AbpTheme {
  const p = PALETTES.ocean;
  return { paletteId: "ocean", primary: p.primary, secondary: p.secondary, background: p.background, mode: p.mode, font: "", radius: "", style: "" };
}

const hex = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v.trim()) ? v.trim().toUpperCase() : fallback);

export function coerceTheme(value: unknown): AbpTheme | null {
  if (!isObject(value)) return null;
  const d = defaultTheme();
  const paletteId = typeof value.paletteId === "string" && ((PALETTE_IDS as string[]).includes(value.paletteId) || value.paletteId === CUSTOM_PALETTE) ? value.paletteId : CUSTOM_PALETTE;
  return {
    paletteId,
    primary: hex(value.primary, d.primary),
    secondary: hex(value.secondary, d.secondary),
    background: hex(value.background, d.background),
    mode: isOneOf(THEME_MODES, value.mode) ? value.mode : "light",
    font: isOneOf(FONT_STYLES, value.font) ? value.font : "",
    radius: isOneOf(RADIUS_STYLES, value.radius) ? value.radius : "",
    style: isOneOf(VISUAL_STYLES, value.style) ? value.style : "",
  };
}

export type ThemeIssue = { code: "missing"; field: "font" | "radius" | "style" };

export function themeIssues(t: AbpTheme): ThemeIssue[] {
  return (["style", "font", "radius"] as const).filter((f) => !t[f]).map((field) => ({ code: "missing", field }));
}

// ---------------------------------------------------------------------------
// Colour helpers (used for the live preview and a friendly contrast hint)

function luminance(hexColor: string): number {
  const n = parseInt(hexColor.slice(1), 16);
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG contrast ratio between two #RRGGBB colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  if (!HEX.test(a) || !HEX.test(b)) return 21;
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Black or white — whichever reads better on `background`. */
export function readableOn(background: string): "#000000" | "#FFFFFF" {
  return contrastRatio(background, "#000000") >= contrastRatio(background, "#FFFFFF") ? "#000000" : "#FFFFFF";
}

/** Text colour for the preview / prompts: dark text on light backgrounds and vice versa. */
export function textColor(t: AbpTheme): string {
  return readableOn(t.background) === "#000000" ? "#1F2937" : "#F9FAFB";
}
