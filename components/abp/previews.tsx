"use client";

import type { CSSProperties } from "react";
import { FONT_PREVIEW, RADIUS_PX, type LayoutId, type UiComponentId } from "@/lib/abp/options";
import { readableOn as readable, textColor, type AbpTheme } from "@/lib/abp/theme";

/**
 * Visual previews for the App Builder. They draw the STUDENT'S app (wireframes and their own colours),
 * so theme colours here are student data, not App Studio design tokens. Decorative: the text next to
 * each preview always describes the choice, so meaning never depends on the picture alone.
 */

type Palette = { primary: string; accent: string; bg: string; text: string; muted: string; surface: string; radius: number; font?: string };

function paletteFor(theme?: AbpTheme | null): Palette {
  if (!theme)
    return { primary: "rgb(14 31 57 / 0.55)", accent: "rgb(252 173 15 / 0.8)", bg: "#ffffff", text: "rgb(14 31 57 / 0.75)", muted: "rgb(14 31 57 / 0.14)", surface: "rgb(208 219 211 / 0.45)", radius: 6 };
  const text = textColor(theme);
  const dark = text !== "#1F2937";
  return {
    primary: theme.primary,
    accent: theme.secondary,
    bg: theme.background,
    text,
    muted: dark ? "rgb(255 255 255 / 0.18)" : "rgb(0 0 0 / 0.1)",
    surface: dark ? "rgb(255 255 255 / 0.08)" : "rgb(255 255 255 / 0.85)",
    radius: theme.radius ? RADIUS_PX[theme.radius] : 8,
    font: theme.font ? FONT_PREVIEW[theme.font] : undefined,
  };
}

function Bar({ w = "100%", h = 6, c, r = 3 }: { w?: string; h?: number; c: string; r?: number }) {
  return <span className="block" style={{ width: w, height: h, background: c, borderRadius: r }} />;
}

/** A small wireframe of a page: layout + chosen components (+ the student's colours when given). */
export function LayoutPreview({
  layout,
  components,
  theme,
  title,
  className = "",
  large = false,
}: {
  layout: LayoutId | "";
  components: UiComponentId[];
  theme?: AbpTheme | null;
  title?: string;
  className?: string;
  large?: boolean;
}) {
  const p = paletteFor(theme);
  const has = (c: UiComponentId) => components.includes(c);
  const r = Math.min(p.radius, large ? 16 : 8);
  const box: CSSProperties = { background: p.surface, border: `1px solid ${p.muted}`, borderRadius: r };
  const gap = large ? 10 : 5;
  const pad = large ? 12 : 6;

  const card = (key: number, image = has("images")) => (
    <span key={key} className="flex flex-col" style={{ ...box, padding: pad / 1.5, gap: gap / 2 }}>
      {image && <span className="block" style={{ height: large ? 36 : 14, background: p.accent, opacity: 0.55, borderRadius: Math.max(0, r - 2) }} />}
      <Bar w="70%" h={large ? 7 : 4} c={p.text} />
      <Bar w="45%" h={large ? 5 : 3} c={p.muted} />
      {has("buttons") && <span className="mt-auto block" style={{ width: "40%", height: large ? 12 : 5, background: p.primary, borderRadius: r }} />}
    </span>
  );

  let main: React.ReactNode;
  switch (layout) {
    case "dashboard":
      main = (
        <>
          <span className="grid grid-cols-3" style={{ gap }}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="flex flex-col" style={{ ...box, padding: pad / 1.5, gap: gap / 2 }}>
                <Bar w="40%" h={large ? 5 : 3} c={p.muted} />
                <Bar w="60%" h={large ? 12 : 6} c={i === 0 ? p.primary : p.text} />
              </span>
            ))}
          </span>
          <span className="grid flex-1 grid-cols-2" style={{ gap }}>
            {card(0, false)}
            {card(1)}
          </span>
        </>
      );
      break;
    case "cards":
      main = (
        <span className="grid flex-1 grid-cols-3" style={{ gap }}>
          {[0, 1, 2, 3, 4, 5].map((i) => card(i))}
        </span>
      );
      break;
    case "list":
      main = (
        <span className="flex flex-1 flex-col" style={{ gap: gap / 1.5 }}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex items-center" style={{ ...box, padding: pad / 1.5, gap }}>
              <span className="block shrink-0" style={{ width: large ? 12 : 6, height: large ? 12 : 6, border: `2px solid ${p.primary}`, borderRadius: 3 }} />
              <Bar w="55%" h={large ? 6 : 4} c={p.text} />
              {has("buttons") && <span className="ms-auto block" style={{ width: "14%", height: large ? 10 : 5, background: p.accent, borderRadius: r }} />}
            </span>
          ))}
        </span>
      );
      break;
    case "form":
      main = (
        <span className="mx-auto flex w-3/4 flex-1 flex-col" style={{ ...box, padding: pad, gap }}>
          <Bar w="50%" h={large ? 8 : 5} c={p.text} />
          {[0, 1, 2].map((i) => (
            <span key={i} className="flex flex-col" style={{ gap: 3 }}>
              <Bar w="30%" h={large ? 4 : 3} c={p.muted} />
              <span className="block" style={{ height: large ? 16 : 7, border: `1px solid ${p.muted}`, borderRadius: r, background: p.bg }} />
            </span>
          ))}
          <span className="mt-auto block self-start" style={{ width: "35%", height: large ? 16 : 7, background: p.primary, borderRadius: r }} />
        </span>
      );
      break;
    case "profile":
      main = (
        <>
          <span className="flex items-center" style={{ ...box, padding: pad, gap }}>
            <span className="block shrink-0 rounded-full" style={{ width: large ? 44 : 18, height: large ? 44 : 18, background: p.accent }} />
            <span className="flex flex-1 flex-col" style={{ gap: 4 }}>
              <Bar w="45%" h={large ? 9 : 5} c={p.text} />
              <Bar w="65%" h={large ? 5 : 3} c={p.muted} />
            </span>
          </span>
          <span className="grid flex-1 grid-cols-2" style={{ gap }}>
            {card(0)}
            {card(1, false)}
          </span>
        </>
      );
      break;
    case "landing":
      main = (
        <span className="flex flex-1 items-center" style={{ gap: gap * 1.5 }}>
          <span className="flex flex-1 flex-col" style={{ gap }}>
            <Bar w="85%" h={large ? 14 : 7} c={p.text} />
            <Bar w="60%" h={large ? 6 : 4} c={p.muted} />
            <span className="block" style={{ width: "40%", height: large ? 18 : 8, background: p.primary, borderRadius: r }} />
          </span>
          {(has("images") || !components.length) && <span className="block flex-1 self-stretch" style={{ background: p.accent, opacity: 0.55, borderRadius: r }} />}
        </span>
      );
      break;
    default:
      main = <span className="flex-1" style={{ background: p.surface, border: `1px dashed ${p.muted}`, borderRadius: r }} />;
  }

  return (
    <div
      aria-hidden="true"
      className={`relative flex aspect-[16/10] w-full flex-col overflow-hidden ${className}`}
      style={{ background: p.bg, borderRadius: large ? 12 : 8, border: `1px solid ${p.muted}`, fontFamily: p.font }}
    >
      {has("navbar") && (
        <span className="flex shrink-0 items-center" style={{ background: p.primary, padding: `${pad / 1.5}px ${pad}px`, gap }}>
          {title && large ? (
            <span className="truncate text-sm font-bold" style={{ color: "#fff" }}>
              {title}
            </span>
          ) : (
            <Bar w="18%" h={large ? 8 : 4} c="rgb(255 255 255 / 0.85)" />
          )}
          <span className="ms-auto flex" style={{ gap: gap / 1.5, width: "30%" }}>
            <Bar h={large ? 5 : 3} c="rgb(255 255 255 / 0.6)" />
            <Bar h={large ? 5 : 3} c="rgb(255 255 255 / 0.6)" />
          </span>
        </span>
      )}
      <span className="flex min-h-0 flex-1" style={{ gap, padding: pad }}>
        {has("sidebar") && (
          <span className="flex w-1/5 shrink-0 flex-col" style={{ ...box, padding: pad / 1.5, gap: gap / 1.2 }}>
            {[0, 1, 2, 3].map((i) => (
              <Bar key={i} h={large ? 6 : 3} c={i === 0 ? p.primary : p.muted} />
            ))}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col" style={{ gap }}>
          {has("header") && (
            <span className="flex flex-col" style={{ gap: 3 }}>
              <Bar w="45%" h={large ? 11 : 6} c={p.text} />
              <Bar w="30%" h={large ? 5 : 3} c={p.muted} />
            </span>
          )}
          {has("search") && <span className="block shrink-0" style={{ height: large ? 16 : 7, border: `1px solid ${p.muted}`, borderRadius: r, background: p.surface }} />}
          {main}
        </span>
      </span>
      {has("footer") && <span className="block shrink-0" style={{ height: large ? 14 : 6, background: p.muted }} />}
      {has("modal") && (
        <span className="absolute inset-0 flex items-center justify-center" style={{ background: "rgb(0 0 0 / 0.25)" }}>
          <span className="flex w-2/5 flex-col" style={{ background: p.bg, borderRadius: r, padding: pad, gap: gap / 1.5, boxShadow: "0 4px 16px rgb(0 0 0 / 0.2)" }}>
            <Bar w="60%" h={large ? 7 : 4} c={p.text} />
            <Bar w="90%" h={large ? 5 : 3} c={p.muted} />
            <span className="block self-end" style={{ width: "35%", height: large ? 12 : 5, background: p.primary, borderRadius: r }} />
          </span>
        </span>
      )}
    </div>
  );
}

/** Live mini-app preview for Step 1.5: the student's colours, font and corners on real UI pieces. */
export function ThemePreview({ theme, appName, labels }: { theme: AbpTheme; appName: string; labels: { button: string; card: string; text: string; accent: string } }) {
  const p = paletteFor(theme);
  const r = p.radius;
  return (
    <div className="overflow-hidden rounded-card border border-line shadow-card" style={{ background: p.bg, color: p.text, fontFamily: p.font }}>
      <div className="flex items-center gap-3 px-4 py-3" style={{ background: theme.primary, color: readable(theme.primary) }}>
        <span className="truncate text-base font-bold" dir="auto">
          {appName}
        </span>
        <span className="ms-auto flex gap-3 text-xs opacity-80" aria-hidden="true">
          <span>●</span>
          <span>●</span>
          <span>●</span>
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div className="space-y-2 p-3" style={{ background: p.surface, border: `1px solid ${p.muted}`, borderRadius: r }}>
          <div className="flex items-center gap-2">
            <p className="font-bold">{labels.card}</p>
            <span className="px-2 py-0.5 text-xs font-semibold" style={{ background: theme.secondary, color: readable(theme.secondary), borderRadius: Math.min(r, 999) }}>
              {labels.accent}
            </span>
          </div>
          <p className="text-sm opacity-80">{labels.text}</p>
          <div className="h-2 w-full overflow-hidden" style={{ background: p.muted, borderRadius: r }}>
            <div className="h-full w-2/3" style={{ background: theme.secondary }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="px-4 py-2 text-sm font-semibold" style={{ background: theme.primary, color: readable(theme.primary), borderRadius: r }}>
            {labels.button}
          </span>
          <span className="px-4 py-2 text-sm font-semibold" style={{ border: `2px solid ${theme.primary}`, color: p.text, borderRadius: r }}>
            {labels.accent}
          </span>
          <span className="min-w-24 flex-1 px-3 py-2 text-sm opacity-70" style={{ border: `1px solid ${p.muted}`, borderRadius: r, background: p.surface }}>
            …
          </span>
        </div>
      </div>
    </div>
  );
}
