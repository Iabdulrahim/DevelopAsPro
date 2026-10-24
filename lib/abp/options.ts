/**
 * ABP option catalogues (ids only — labels and descriptions live in messages/abp.en.ts / abp.ar.ts).
 * Stored values are language-neutral ids, so switching language never changes student data.
 * Pure module — safe for client and server.
 */

// ---------------------------------------------------------------------------
// Workshop 1 · Step 1 — idea categories and example ideas
// ---------------------------------------------------------------------------

export const IDEA_CATEGORIES = {
  organization: ["task-planner", "school-schedule", "packing-list"],
  hobbies: ["recipe-book", "music-practice", "art-gallery"],
  studying: ["flashcards", "homework-tracker", "study-timer"],
  reading: ["reading-log", "book-reviews", "reading-challenge"],
  fashion: ["outfit-planner", "wardrobe-catalog", "style-board"],
  sports: ["workout-log", "team-scores", "running-tracker"],
  habits: ["habit-tracker", "water-tracker", "sleep-journal"],
  budgeting: ["pocket-money", "savings-goal", "wishlist-planner"],
  events: ["birthday-planner", "event-countdown", "club-events"],
  collections: ["collection-catalog", "plant-care", "movie-watchlist"],
} as const;

export type IdeaCategoryId = keyof typeof IDEA_CATEGORIES;
export type IdeaId = (typeof IDEA_CATEGORIES)[IdeaCategoryId][number];
export const CATEGORY_IDS = Object.keys(IDEA_CATEGORIES) as IdeaCategoryId[];
export const CUSTOM_IDEA = "custom";

export function isCategoryId(v: string): v is IdeaCategoryId {
  return v in IDEA_CATEGORIES;
}

export function ideasFor(category: string): readonly IdeaId[] {
  return isCategoryId(category) ? IDEA_CATEGORIES[category] : [];
}

/** Quick-pick audiences (they only fill the editable "target users" text). */
export const AUDIENCE_PRESETS = ["myself", "classmates", "friends", "family", "club", "younger", "community"] as const;

// ---------------------------------------------------------------------------
// Workshop 1 · Step 4 — layouts and UI components
// ---------------------------------------------------------------------------

export const LAYOUTS = ["dashboard", "cards", "list", "form", "profile", "landing"] as const;
export type LayoutId = (typeof LAYOUTS)[number];

export const UI_COMPONENTS = ["navbar", "sidebar", "header", "cards", "buttons", "inputs", "search", "list", "images", "form", "modal", "footer"] as const;
export type UiComponentId = (typeof UI_COMPONENTS)[number];

/** Sensible starting components for each layout (students can change them). */
export const LAYOUT_DEFAULT_COMPONENTS: Record<LayoutId, UiComponentId[]> = {
  dashboard: ["navbar", "header", "cards", "buttons"],
  cards: ["navbar", "search", "cards", "images"],
  list: ["navbar", "search", "list", "buttons"],
  form: ["navbar", "header", "form", "inputs", "buttons"],
  profile: ["navbar", "header", "images", "cards"],
  landing: ["navbar", "header", "images", "buttons", "footer"],
};

// ---------------------------------------------------------------------------
// Workshop 1 · Step 5 — the student's OWN app design (not App Studio's brand)
// ---------------------------------------------------------------------------

/**
 * Curated palettes for the student's application. These colours are student design DATA for the
 * app they build — they are never used for App Studio's own interface (which uses CamelCode tokens).
 */
export const PALETTES = {
  sunset: { primary: "#F97316", secondary: "#EC4899", background: "#FFF7ED", mode: "light" },
  ocean: { primary: "#0EA5E9", secondary: "#6366F1", background: "#F0F9FF", mode: "light" },
  forest: { primary: "#16A34A", secondary: "#CA8A04", background: "#F7FEE7", mode: "light" },
  berry: { primary: "#9333EA", secondary: "#F43F5E", background: "#FDF4FF", mode: "light" },
  candy: { primary: "#EC4899", secondary: "#8B5CF6", background: "#FFF1F2", mode: "light" },
  sand: { primary: "#B45309", secondary: "#0D9488", background: "#FFFBEB", mode: "light" },
  mono: { primary: "#111827", secondary: "#6B7280", background: "#FFFFFF", mode: "light" },
  midnight: { primary: "#818CF8", secondary: "#22D3EE", background: "#0F172A", mode: "dark" },
} as const;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];
export const CUSTOM_PALETTE = "custom";

export const THEME_MODES = ["light", "dark"] as const;
export const FONT_STYLES = ["modern", "rounded", "serif", "playful", "tech"] as const;
export const RADIUS_STYLES = ["square", "soft", "rounded", "pill"] as const;
export const VISUAL_STYLES = ["minimal", "modern", "playful", "elegant", "bold", "cozy"] as const;

export type ThemeMode = (typeof THEME_MODES)[number];
export type FontStyleId = (typeof FONT_STYLES)[number];
export type RadiusId = (typeof RADIUS_STYLES)[number];
export type VisualStyleId = (typeof VISUAL_STYLES)[number];

/** CSS used ONLY for the live preview of the student's design. */
export const FONT_PREVIEW: Record<FontStyleId, string> = {
  modern: "var(--font-roboto), system-ui, sans-serif",
  rounded: "ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  playful: "var(--font-baloo), system-ui, sans-serif",
  tech: "ui-monospace, 'Cascadia Code', Consolas, monospace",
};

/** Real web fonts suggested to ChatGPT / Codex for each typography style (proper names, not translated). */
export const FONT_SUGGESTIONS: Record<FontStyleId, string> = {
  modern: "Inter or Poppins",
  rounded: "Nunito or Quicksand",
  serif: "Playfair Display for headings with Lato for text",
  playful: "Baloo 2 or Fredoka",
  tech: "Space Grotesk with JetBrains Mono for numbers",
};

export const RADIUS_PX: Record<RadiusId, number> = { square: 0, soft: 6, rounded: 14, pill: 24 };

export const isOneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);
