import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import PptxGenJS from "pptxgenjs";
import QRCode from "qrcode";
import type { Locale } from "../i18n/config";
import { getMessages } from "../i18n/messages";
import type { PresentationContent } from "./types";
import { BRAND, FONT, FONT_AR, themeFor, type SlideTheme } from "./theme";

/**
 * Generates the final CamelCode-branded 16:9 presentation (7 slides) as a Buffer.
 * Layout: 13.333" × 7.5". Text sizes are chosen from text length and all content is
 * length-limited upstream (lib/presentation/content.ts) so nothing overflows.
 *
 * Arabic decks: every x-position is mirrored (X()), text is right-aligned, system text is RTL,
 * the brand Arabic font (Montserrat-Arabic) is used and decorative chevrons are flipped.
 * Student-written text keeps its own direction (Arabic → RTL, English → LTR); URLs are always LTR.
 */

export type Slide = PptxGenJS.Slide;
type TextProps = PptxGenJS.TextPropsOptions;
type Labels = ReturnType<typeof getMessages>["presentation"]["slides"];

export const W = 13.333;
export const MARGIN = 0.6;
export const CONTENT_W = W - MARGIN * 2;

// ---------------------------------------------------------------------------
// Brand assets (assets/ppt, bundled with the route via outputFileTracingIncludes)
// ---------------------------------------------------------------------------

const assetCache = new Map<string, string>();
export function asset(name: string): string {
  let data = assetCache.get(name);
  if (!data) {
    const file = readFileSync(join(process.cwd(), "assets", "ppt", name));
    data = `image/png;base64,${file.toString("base64")}`;
    assetCache.set(name, data);
  }
  return data;
}

// Native pixel sizes → keep aspect ratios exact (logos must never be distorted).
export const LOGO_RATIO = 1076 / 201;
export const WORDMARK_RATIO = 752 / 195;
export const CHEVRON_RATIO = 240 / 277; // chevron-solid / chevron-outline (w / h)

// ---------------------------------------------------------------------------
// Deck context
// ---------------------------------------------------------------------------

/** Course-independent deck context — shared by the QIIB and ABP decks (lib/presentation/abp-pptx.ts). */
export type BaseDeck = {
  pptx: PptxGenJS;
  t: SlideTheme;
  rtl: boolean;
  font: string;
  /** Mirrors an x-position in RTL decks. */
  X: (x: number, w: number) => number;
  /** Start-side alignment ("left" in LTR, "right" in RTL). */
  start: "left" | "right";
  end: "left" | "right";
};

type Deck = BaseDeck & { L: Labels };

/** A new 16:9 deck with the CamelCode theme for `style`, mirrored for Arabic. */
export function createBaseDeck(style: string, locale: Locale, meta: { author: string; title: string }): BaseDeck {
  const rtl = locale === "ar";
  const font = rtl ? FONT_AR : FONT;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = meta.author;
  pptx.company = "CamelCode";
  pptx.title = meta.title;
  pptx.theme = { headFontFace: font, bodyFontFace: font };
  if (rtl) pptx.rtlMode = true;
  return { pptx, t: themeFor(style), rtl, font, X: (x, w) => (rtl ? W - x - w : x), start: rtl ? "right" : "left", end: rtl ? "left" : "right" };
}

/** Like the browser's dir="auto": the first strong letter decides the paragraph direction. */
const FIRST_STRONG = /[A-Za-z\u00C0-\u024F\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
export const isArabicText = (s: string) => {
  const ch = s.match(FIRST_STRONG)?.[0];
  return Boolean(ch && /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(ch));
};

/** Picks a font size by text length: [[maxChars, size], ...] */
export function sizeFor(text: string, steps: [number, number][], min: number): number {
  for (const [max, size] of steps) if (text.length <= max) return size;
  return min;
}

/** System text (labels/titles written by the app). */
export function sys(d: BaseDeck, extra: TextProps = {}): TextProps {
  return {
    fontFace: d.font,
    color: d.t.text,
    margin: 0,
    valign: "top",
    align: d.start,
    rtlMode: d.rtl,
    lang: d.rtl ? "ar-QA" : "en-US",
    ...extra,
  };
}

/** Student-written text: aligned with the deck, but its paragraph direction follows its own script. */
export function own(d: BaseDeck, text: string, extra: TextProps = {}): TextProps {
  const rtl = isArabicText(text);
  return sys(d, { rtlMode: rtl, lang: rtl ? "ar-QA" : "en-US", ...extra });
}

export function card(d: BaseDeck, s: Slide, x: number, y: number, w: number, h: number, opts: { fill?: string; line?: string; lineW?: number } = {}) {
  s.addShape("roundRect", {
    x: d.X(x, w),
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: opts.fill ?? d.t.card },
    line: { color: opts.line ?? d.t.cardLine, width: opts.lineW ?? 0.75 },
  });
}

export function rect(d: BaseDeck, s: Slide, x: number, y: number, w: number, h: number, color: string) {
  s.addShape("rect", { x: d.X(x, w), y, w, h, fill: { color }, line: { color, width: 0 } });
}

export function label(d: BaseDeck, s: Slide, text: string, x: number, y: number, w: number, color?: string) {
  s.addText(
    d.rtl ? text : text.toUpperCase(),
    sys(d, { x: d.X(x, w), y, w, h: 0.3, fontSize: d.rtl ? 12 : 11, bold: true, color: color ?? d.t.muted, charSpacing: d.rtl ? 0 : 1.5 }),
  );
}

/** Title block, big decorative number and footer shared by every content slide. */
export function contentSlide(d: BaseDeck, n: number, total: number, kicker: string, title: string): Slide {
  const { t } = d;
  const s = d.pptx.addSlide();
  s.background = { color: t.bg };

  // Large decorative slide number (lesson-template style) on the end side
  s.addText(
    String(n).padStart(2, "0"),
    sys(d, { x: d.X(W - 2.75, 2.2), y: 0.15, w: 2.2, h: 1.35, fontSize: 80, bold: true, color: t.number, align: d.end, valign: "middle", rtlMode: false }),
  );

  rect(d, s, MARGIN, 0.52, 0.55, 0.07, t.accent);
  s.addText(
    d.rtl ? kicker : kicker.toUpperCase(),
    sys(d, { x: d.X(MARGIN + 0.7, 6), y: 0.38, w: 6, h: 0.34, fontSize: d.rtl ? 13 : 12, bold: true, color: t.dark ? BRAND.orange : t.muted, charSpacing: d.rtl ? 0 : 2 }),
  );
  s.addText(title, sys(d, { x: d.X(MARGIN, 10), y: 0.75, w: 10, h: 0.85, fontSize: sizeFor(title, [[34, 34]], 28), bold: true, color: t.title, valign: "middle" }));

  // Footer: wordmark · divider line · chevron · slide number (mirrored in RTL)
  const fy = 6.9;
  const ww = 0.3 * WORDMARK_RATIO;
  s.addImage({ data: asset("wordmark.png"), x: d.X(MARGIN, ww), y: fy, w: ww, h: 0.3 });
  const lineX = MARGIN + ww + 0.25;
  const lineW = W - MARGIN - 1.05 - lineX;
  s.addShape("line", {
    x: d.X(lineX, lineW),
    y: fy + 0.15,
    w: lineW,
    h: 0,
    line: { color: t.dark ? BRAND.blue : t.bg === BRAND.sage ? BRAND.white : BRAND.sage, width: 0.75 },
  });
  const cw = 0.34 * CHEVRON_RATIO;
  if (t.decorations) s.addImage({ data: asset("chevron-solid.png"), x: d.X(W - MARGIN - 0.95, cw), y: fy - 0.02, w: cw, h: 0.34, flipH: d.rtl });
  s.addText(`${n} / ${total}`, sys(d, { x: d.X(W - MARGIN - 0.6, 0.6), y: fy, w: 0.6, h: 0.3, fontSize: 11, color: t.muted, align: d.end, valign: "middle", rtlMode: false }));
  return s;
}

// ---------------------------------------------------------------------------
// Slides
// ---------------------------------------------------------------------------

function titleSlide(d: Deck, c: PresentationContent, minimal: boolean, locale: Locale) {
  const { L } = d;
  const s = d.pptx.addSlide();
  if (minimal) s.background = { color: BRAND.cream };
  else s.addImage({ data: asset("gradient-navy.png"), x: 0, y: 0, w: W, h: 7.5, sizing: { type: "cover", w: W, h: 7.5 } });
  const fg = minimal ? BRAND.navy : BRAND.white;
  const muted = minimal ? "4A5870" : BRAND.sage;

  const lw = 0.6 * LOGO_RATIO;
  s.addImage({ data: asset("logo-full.png"), x: d.X(MARGIN, lw), y: 0.55, w: lw, h: 0.6 });
  if (!minimal) {
    const big = 3.6 * CHEVRON_RATIO;
    const small = 2.4 * CHEVRON_RATIO;
    s.addImage({ data: asset("chevron-solid.png"), x: d.X(10.55, big), y: 2.3, w: big, h: 3.6, flipH: d.rtl });
    s.addImage({ data: asset("chevron-outline.png"), x: d.X(9.3, small), y: 3.0, w: small, h: 2.4, flipH: d.rtl });
  }

  s.addText(L.titleKicker, sys(d, { x: d.X(MARGIN, 9.5), y: 1.98, w: 9.5, h: 0.42, fontSize: d.rtl ? 15 : 14, bold: true, color: minimal ? BRAND.orangeDeep : BRAND.orange, charSpacing: d.rtl ? 0 : 2 }));
  const name = c.title.projectName || getMessages(locale).presentation.defaultProjectName;
  s.addText(name, own(d, name, { x: d.X(MARGIN, 8.5), y: 2.45, w: 8.5, h: 1.55, fontSize: sizeFor(name, [[16, 60], [26, 48], [40, 40]], 34), bold: true, color: fg, valign: "middle", fit: "shrink" }));
  if (c.title.tagline) {
    s.addText(
      c.title.tagline,
      own(d, c.title.tagline, { x: d.X(MARGIN, 8.3), y: 4.05, w: 8.3, h: 0.9, fontSize: sizeFor(c.title.tagline, [[60, 24], [90, 20]], 18), color: minimal ? BRAND.navy : BRAND.orange, fit: "shrink" }),
    );
  }
  rect(d, s, MARGIN, 5.2, 0.8, 0.06, BRAND.orange);
  if (c.title.studentName) {
    // Label and name in separate boxes so an Arabic label and a Latin name (or vice versa) never run together
    const labelW = 0.35 + L.presentedBy.length * 0.13;
    s.addText(L.presentedBy, sys(d, { x: d.X(MARGIN, labelW), y: 5.4, w: labelW, h: 0.45, fontSize: 20, color: muted }));
    s.addText(
      c.title.studentName,
      own(d, c.title.studentName, { x: d.X(MARGIN + labelW, 8.5 - labelW), y: 5.4, w: 8.5 - labelW, h: 0.45, fontSize: 20, bold: true, color: fg, fit: "shrink" }),
    );
  }
  // Club name in the deck language on the start side, and in the other language on the end side
  const other = getMessages(locale === "ar" ? "en" : "ar").presentation.slides.club;
  s.addText(L.club, sys(d, { x: d.X(MARGIN, 5.9), y: 6.55, w: 5.9, h: 0.35, fontSize: 13, color: muted }));
  s.addText(other, {
    x: d.X(W - MARGIN - 5.9, 5.9),
    y: 6.55,
    w: 5.9,
    h: 0.35,
    fontFace: locale === "ar" ? FONT : FONT_AR,
    fontSize: 13,
    color: muted,
    align: d.end,
    rtlMode: locale !== "ar",
    lang: locale === "ar" ? "en-US" : "ar-QA",
    margin: 0,
  });
}

function problemSlide(d: Deck, c: PresentationContent, n: number, total: number) {
  const { t, L } = d;
  const s = contentSlide(d, n, total, L.problem.kicker, L.problem.title);
  const why = c.problem.whyItMatters.trim();
  const leftH = why ? 3.05 : 4.75;

  card(d, s, MARGIN, 1.85, 7.45, leftH);
  rect(d, s, MARGIN, 1.85, 0.09, leftH, t.accent);
  label(d, s, L.problem.problem, MARGIN + 0.4, 2.1, 6.75);
  const p = c.problem.problem || "—";
  s.addText(p, own(d, p, { x: d.X(MARGIN + 0.4, 6.75), y: 2.45, w: 6.75, h: leftH - 0.8, fontSize: sizeFor(p, [[110, 28], [170, 23], [220, 20]], 18), bold: true, fit: "shrink" }));

  if (why) {
    card(d, s, MARGIN, 5.1, 7.45, 1.5, { fill: t.dark ? BRAND.navy : t.bg === BRAND.white ? BRAND.cream : BRAND.white });
    label(d, s, L.problem.why, MARGIN + 0.4, 5.28, 6.75);
    s.addText(why, own(d, why, { x: d.X(MARGIN + 0.4, 6.75), y: 5.6, w: 6.75, h: 0.9, fontSize: sizeFor(why, [[120, 16]], 14), fit: "shrink" }));
  }

  const rx = MARGIN + 7.75;
  const rw = CONTENT_W - 7.75;
  card(d, s, rx, 1.85, rw, 4.75, { fill: t.dark ? BRAND.blue : BRAND.navy, line: t.dark ? BRAND.blue : BRAND.navy });
  label(d, s, L.problem.target, rx + 0.35, 2.1, rw - 0.7, BRAND.orange);
  const u = c.problem.targetUser || "—";
  s.addText(u, own(d, u, { x: d.X(rx + 0.35, rw - 0.7), y: 2.5, w: rw - 0.7, h: 3.8, fontSize: sizeFor(u, [[80, 26], [130, 21]], 18), color: BRAND.white, fit: "shrink" }));
}

function solutionSlide(d: Deck, c: PresentationContent, n: number, total: number) {
  const { t, L } = d;
  const s = contentSlide(d, n, total, L.solution.kicker, L.solution.title);
  card(d, s, MARGIN, 1.85, CONTENT_W, 2.55);
  rect(d, s, MARGIN, 1.85, 0.09, 2.55, t.accent);
  label(d, s, L.solution.built, MARGIN + 0.4, 2.1, CONTENT_W - 0.8);
  const sol = c.solution.solution || "—";
  s.addText(sol, own(d, sol, { x: d.X(MARGIN + 0.4, CONTENT_W - 0.8), y: 2.45, w: CONTENT_W - 0.8, h: 1.8, fontSize: sizeFor(sol, [[120, 28], [200, 23]], 19), bold: true, fit: "shrink" }));

  const fill = t.dark ? BRAND.blue : BRAND.navy;
  card(d, s, MARGIN, 4.65, CONTENT_W, 1.95, { fill, line: fill });
  label(d, s, L.solution.useful, MARGIN + 0.4, 4.88, CONTENT_W - 0.8, t.dark ? BRAND.lime : BRAND.orange);
  const use = c.solution.whyUseful || "—";
  s.addText(use, own(d, use, { x: d.X(MARGIN + 0.4, CONTENT_W - 0.8), y: 5.22, w: CONTENT_W - 0.8, h: 1.25, fontSize: sizeFor(use, [[130, 22], [190, 18]], 15), color: BRAND.white, fit: "shrink" }));
}

function featuresSlide(d: Deck, c: PresentationContent, highlight: number, n: number, total: number, locale: Locale) {
  const { t, L } = d;
  const s = contentSlide(d, n, total, L.features.kicker, L.features.title);
  const gap = 0.3;
  const cw = (CONTENT_W - gap * 2) / 3;
  c.features.forEach((f, i) => {
    const x = MARGIN + i * (cw + gap);
    const hi = i === highlight;
    const y = 1.95;
    const h = 4.6;
    const circle = hi ? t.accent : t.dark ? BRAND.blue : BRAND.navy;
    card(d, s, x, y, cw, h, hi ? { line: t.accent, lineW: 3 } : {});
    s.addShape("ellipse", { x: d.X(x + 0.35, 0.7), y: y + 0.4, w: 0.7, h: 0.7, fill: { color: circle }, line: { color: circle, width: 0 } });
    s.addText(String(i + 1), sys(d, { x: d.X(x + 0.35, 0.7), y: y + 0.4, w: 0.7, h: 0.7, fontSize: 22, bold: true, align: "center", valign: "middle", color: hi ? t.accentText : BRAND.white, rtlMode: false }));
    if (hi) {
      s.addText(
        L.features.highlight,
        sys(d, { x: d.X(x + cw - 1.75, 1.45), y: y + 0.52, w: 1.45, h: 0.42, fontSize: d.rtl ? 12 : 11, bold: true, align: "center", valign: "middle", color: t.accentText, fill: { color: t.accent }, charSpacing: d.rtl ? 0 : 1.5 }),
      );
    }
    const name = f.name || getMessages(locale).presentation.featureFallback(i + 1);
    s.addText(name, own(d, name, { x: d.X(x + 0.35, cw - 0.7), y: y + 1.35, w: cw - 0.7, h: 1.0, fontSize: sizeFor(name, [[22, 22], [34, 19]], 17), bold: true, color: t.title, fit: "shrink" }));
    rect(d, s, x + 0.35, y + 2.45, 0.45, 0.05, t.accent);
    if (f.description) {
      s.addText(
        f.description,
        own(d, f.description, { x: d.X(x + 0.35, cw - 0.7), y: y + 2.65, w: cw - 0.7, h: h - 2.95, fontSize: sizeFor(f.description, [[90, 17], [140, 15]], 13.5), color: t.dark ? BRAND.white : t.text, fit: "shrink" }),
      );
    }
  });
}

function howSlide(d: Deck, c: PresentationContent, n: number, total: number) {
  const { t, L } = d;
  const s = contentSlide(d, n, total, L.how.kicker, L.how.title);
  const dot = t.dark ? BRAND.blue : BRAND.navy;
  // Pages
  const pw = 3.85;
  card(d, s, MARGIN, 1.85, pw, 4.75);
  label(d, s, L.how.pages, MARGIN + 0.35, 2.1, pw - 0.7);
  const pages = c.howItWorks.pages.length ? c.howItWorks.pages : [L.how.noPages];
  pages.slice(0, 4).forEach((p, i) => {
    const y = 2.55 + i * 0.98;
    s.addShape("ellipse", { x: d.X(MARGIN + 0.35, 0.44), y: y + 0.08, w: 0.44, h: 0.44, fill: { color: dot }, line: { color: dot, width: 0 } });
    s.addText(String(i + 1), sys(d, { x: d.X(MARGIN + 0.35, 0.44), y: y + 0.08, w: 0.44, h: 0.44, fontSize: 13, bold: true, align: "center", valign: "middle", color: BRAND.white, rtlMode: false }));
    s.addText(p, own(d, p, { x: d.X(MARGIN + 0.95, pw - 1.25), y, w: pw - 1.25, h: 0.62, fontSize: sizeFor(p, [[24, 16], [40, 14]], 12), bold: true, valign: "middle", fit: "shrink" }));
  });

  // Frontend → API → Database (reads right-to-left in Arabic decks)
  const fx = MARGIN + pw + 0.35;
  const fw = W - MARGIN - fx;
  const bw = (fw - 0.45 * 2) / 3;
  const descs = [c.howItWorks.frontend, c.howItWorks.api, c.howItWorks.database];
  L.how.layers.forEach(([name, tech], i) => {
    const x = fx + i * (bw + 0.45);
    const fill = i === 1 ? t.accent : dot;
    const fg = i === 1 ? t.accentText : BRAND.white;
    s.addShape("roundRect", { x: d.X(x, bw), y: 1.85, w: bw, h: 1.25, rectRadius: 0.08, fill: { color: fill }, line: { color: fill, width: 0 } });
    s.addText(
      [
        { text: name, options: { fontSize: 20, bold: true, breakLine: true } },
        { text: tech, options: { fontSize: 11.5 } },
      ],
      sys(d, { x: d.X(x + 0.1, bw - 0.2), y: 1.85, w: bw - 0.2, h: 1.25, align: "center", valign: "middle", color: fg, rtlMode: false, fontFace: FONT }),
    );
    if (i < 2) {
      s.addText(
        d.rtl ? "←" : "→",
        sys(d, { x: d.X(x + bw, 0.45), y: 2.05, w: 0.45, h: 0.8, fontSize: 28, bold: true, align: "center", valign: "middle", color: t.dark ? BRAND.orange : BRAND.orangeDeep, rtlMode: false, fontFace: FONT }),
      );
    }
    card(d, s, x, 3.3, bw, 3.3);
    const desc = descs[i] || "—";
    s.addText(desc, own(d, desc, { x: d.X(x + 0.2, bw - 0.4), y: 3.5, w: bw - 0.4, h: 2.9, fontSize: sizeFor(desc, [[90, 16], [150, 13.5]], 12), fit: "shrink" }));
  });
}

async function demoSlide(d: Deck, c: PresentationContent, n: number, total: number) {
  const { t, L } = d;
  const s = contentSlide(d, n, total, L.demo.kicker, L.demo.title);
  const url = c.demo.url.trim();
  const lw = 7.9;

  card(d, s, MARGIN, 1.85, lw, 1.1, { fill: t.dark ? BRAND.blue : BRAND.navy, line: t.dark ? BRAND.blue : BRAND.navy });
  label(d, s, L.demo.live, MARGIN + 0.35, 2.0, lw - 0.7, BRAND.orange);
  s.addText(
    url ? [{ text: url, options: { hyperlink: { url }, color: BRAND.white } }] : [{ text: L.demo.noUrl, options: { color: BRAND.white } }],
    // URLs are always LTR (Latin font), even in Arabic decks
    sys(d, { x: d.X(MARGIN + 0.35, lw - 0.7), y: 2.32, w: lw - 0.7, h: 0.5, fontSize: sizeFor(url, [[38, 20], [55, 16]], 13), bold: true, valign: "middle", fit: "shrink", ...(url ? { rtlMode: false, fontFace: FONT, lang: "en-US" } : {}) }),
  );

  label(d, s, L.demo.show, MARGIN, 3.2, lw);
  c.demo.steps.slice(0, 5).forEach((step, i) => {
    const y = 3.58 + i * 0.62;
    s.addText(String(i + 1), sys(d, { x: d.X(MARGIN, 0.42), y, w: 0.42, h: 0.42, fontSize: 13, bold: true, align: "center", valign: "middle", color: t.accentText, fill: { color: t.accent }, rtlMode: false }));
    s.addText(step, own(d, step, { x: d.X(MARGIN + 0.6, lw - 0.6), y: y - 0.04, w: lw - 0.6, h: 0.52, fontSize: sizeFor(step, [[70, 15]], 13), valign: "middle", fit: "shrink" }));
  });

  // QR code (end side)
  const qx = MARGIN + lw + 0.5;
  const qw = W - MARGIN - qx;
  card(d, s, qx, 1.85, qw, 4.75, { fill: BRAND.white, line: t.dark ? BRAND.white : BRAND.sage });
  if (url) {
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 720, errorCorrectionLevel: "M", color: { dark: `#${BRAND.navy}`, light: "#FFFFFF" } });
    const size = Math.min(qw - 0.9, 3.25);
    s.addImage({ data: qr.replace(/^data:/, ""), x: d.X(qx + (qw - size) / 2, size), y: 2.15, w: size, h: size, hyperlink: { url } });
    s.addText(L.demo.scan, sys(d, { x: d.X(qx + 0.2, qw - 0.4), y: 2.25 + size, w: qw - 0.4, h: 0.45, fontSize: 15, bold: true, align: "center", color: BRAND.navy }));
  } else {
    s.addText(L.demo.addUrl, sys(d, { x: d.X(qx + 0.3, qw - 0.6), y: 3.6, w: qw - 0.6, h: 1.2, fontSize: 14, align: "center", valign: "middle", color: BRAND.navy }));
  }
}

function aiSlide(d: Deck, c: PresentationContent, n: number, total: number) {
  const { t, L } = d;
  const s = contentSlide(d, n, total, L.ai.kicker, L.ai.title);
  const gap = 0.35;
  const cw = (CONTENT_W - gap) / 2;
  const cols: { name: string; role: string; items: string[]; color: string; fg: string }[] = [
    { name: "ChatGPT", role: L.ai.chatgptRole, items: c.ai.chatgpt, color: BRAND.orange, fg: BRAND.navy },
    { name: "Codex", role: L.ai.codexRole, items: c.ai.codex, color: BRAND.purple, fg: BRAND.white },
  ];
  // One font size for both columns, chosen by the fuller column (+ line-break allowance per bullet)
  const chars = Math.max(...cols.map((col) => col.items.slice(0, 4).join("").length + col.items.slice(0, 4).length * 25));
  const size = sizeFor(" ".repeat(chars), [[210, 18], [290, 16], [350, 14]], 13);
  cols.forEach((col, i) => {
    const x = MARGIN + i * (cw + gap);
    card(d, s, x, 1.85, cw, 4.2);
    s.addShape("roundRect", { x: d.X(x, cw), y: 1.85, w: cw, h: 0.85, rectRadius: 0.08, fill: { color: col.color }, line: { color: col.color, width: 0 } });
    // Tool name (always LTR) and role in separate boxes so mixed-direction text never collapses
    const nameW = 0.2 + col.name.length * 0.19;
    s.addText(col.name, sys(d, { x: d.X(x + 0.35, nameW), y: 1.85, w: nameW, h: 0.85, valign: "middle", color: col.fg, bold: true, fontSize: 22, fontFace: FONT, rtlMode: false }));
    s.addText(col.role, sys(d, { x: d.X(x + 0.45 + nameW, cw - 0.8 - nameW), y: 1.85, w: cw - 0.8 - nameW, h: 0.85, valign: "middle", color: col.fg, fontSize: 14 }));
    const items = (col.items.length ? col.items : ["—"]).slice(0, 4);
    s.addText(
      items.map((it) => ({ text: it, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 8, rtlMode: d.rtl || isArabicText(it) } })),
      sys(d, { x: d.X(x + 0.35, cw - 0.7), y: 2.95, w: cw - 0.7, h: 2.9, fontSize: size, fit: "shrink" }),
    );
  });
  s.addText(L.ai.flow, sys(d, { x: MARGIN, y: 6.22, w: CONTENT_W, h: 0.4, fontSize: 13, bold: true, align: "center", valign: "middle", color: t.dark ? BRAND.orange : t.title, charSpacing: d.rtl ? 0 : 1 }));
}

// ---------------------------------------------------------------------------

export type PptxOptions = { style: string; highlight: number; author: string; locale: Locale };

export async function generatePresentation(c: PresentationContent, opts: PptxOptions): Promise<Buffer> {
  const base = createBaseDeck(opts.style, opts.locale, {
    author: opts.author || "QIIB Coding Club student",
    title: `${c.title.projectName} — ${getMessages(opts.locale).brand.challenge}`,
  });
  const d: Deck = { ...base, L: getMessages(opts.locale).presentation.slides };
  const total = 7;
  titleSlide(d, c, opts.style === "Minimal", opts.locale);
  problemSlide(d, c, 2, total);
  solutionSlide(d, c, 3, total);
  featuresSlide(d, c, opts.highlight, 4, total, opts.locale);
  howSlide(d, c, 5, total);
  await demoSlide(d, c, 6, total);
  aiSlide(d, c, 7, total);

  const out = await d.pptx.write({ outputType: "nodebuffer" });
  return out as Buffer;
}

/** QIIB_AI_Banking_<Project>_<Student>.pptx with unsafe characters removed (Arabic letters are kept). */
export function presentationFilename(projectName: string, studentName: string): string {
  const clean = (s: string) =>
    s
      .replace(/[^\p{L}\p{N}]+/gu, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40);
  const parts = ["QIIB_AI_Banking", clean(projectName) || "Project", clean(studentName) || "Student"];
  return `${parts.join("_")}.pptx`;
}
