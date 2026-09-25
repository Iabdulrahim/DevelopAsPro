import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import PptxGenJS from "pptxgenjs";
import QRCode from "qrcode";
import type { PresentationContent } from "./types";
import { BRAND, FONT, FONT_AR, themeFor, type SlideTheme } from "./theme";

/**
 * Generates the final CamelCode-branded 16:9 presentation (7 slides) as a Buffer.
 * Layout: 13.333" × 7.5". Text sizes are chosen from text length and all content is
 * length-limited upstream (lib/presentation/content.ts) so nothing overflows.
 */

type Slide = PptxGenJS.Slide;
type TextProps = PptxGenJS.TextPropsOptions;

const W = 13.333;
const MARGIN = 0.6;
const CONTENT_W = W - MARGIN * 2;

// ---------------------------------------------------------------------------
// Brand assets (assets/ppt, bundled with the route via outputFileTracingIncludes)
// ---------------------------------------------------------------------------

const assetCache = new Map<string, string>();
function asset(name: string): string {
  let data = assetCache.get(name);
  if (!data) {
    const file = readFileSync(join(process.cwd(), "assets", "ppt", name));
    data = `image/png;base64,${file.toString("base64")}`;
    assetCache.set(name, data);
  }
  return data;
}

// Native pixel sizes → keep aspect ratios exact (logos must never be distorted).
const LOGO_RATIO = 1076 / 201;
const WORDMARK_RATIO = 752 / 195;
const CHEVRON_RATIO = 240 / 277; // chevron-solid / chevron-outline (w / h)

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Picks a font size by text length: [[maxChars, size], ...] */
function sizeFor(text: string, steps: [number, number][], min: number): number {
  for (const [max, size] of steps) if (text.length <= max) return size;
  return min;
}

function base(theme: SlideTheme, extra: TextProps = {}): TextProps {
  return { fontFace: FONT, color: theme.text, margin: 0, valign: "top", ...extra };
}

function card(slide: Slide, theme: SlideTheme, x: number, y: number, w: number, h: number, opts: { fill?: string; line?: string; lineW?: number } = {}) {
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: opts.fill ?? theme.card },
    line: { color: opts.line ?? theme.cardLine, width: opts.lineW ?? 0.75 },
  });
}

function label(slide: Slide, theme: SlideTheme, text: string, x: number, y: number, w: number, color?: string) {
  slide.addText(text.toUpperCase(), base(theme, { x, y, w, h: 0.3, fontSize: 11, bold: true, color: color ?? theme.muted, charSpacing: 1.5 }));
}

/** Title block, big decorative number and footer shared by every content slide. */
function contentSlide(pptx: PptxGenJS, theme: SlideTheme, n: number, total: number, kicker: string, title: string): Slide {
  const slide = pptx.addSlide();
  slide.background = { color: theme.bg };

  // Large decorative slide number (lesson-template style)
  slide.addText(String(n).padStart(2, "0"), base(theme, { x: W - 2.75, y: 0.15, w: 2.2, h: 1.35, fontSize: 80, bold: true, color: theme.number, align: "right", valign: "middle" }));

  slide.addShape("rect", { x: MARGIN, y: 0.52, w: 0.55, h: 0.07, fill: { color: theme.accent }, line: { color: theme.accent, width: 0 } });
  slide.addText(kicker.toUpperCase(), base(theme, { x: MARGIN + 0.7, y: 0.4, w: 6, h: 0.3, fontSize: 12, bold: true, color: theme.dark ? BRAND.orange : theme.muted, charSpacing: 2 }));
  slide.addText(title, base(theme, { x: MARGIN, y: 0.75, w: 10, h: 0.85, fontSize: sizeFor(title, [[34, 34]], 28), bold: true, color: theme.title, valign: "middle" }));

  // Footer: wordmark · divider line · chevron · slide number
  const fy = 6.9;
  slide.addImage({ data: asset("wordmark.png"), x: MARGIN, y: fy, w: 0.3 * WORDMARK_RATIO, h: 0.3 });
  const lineX = MARGIN + 0.3 * WORDMARK_RATIO + 0.25;
  slide.addShape("line", { x: lineX, y: fy + 0.15, w: W - MARGIN - 1.05 - lineX, h: 0, line: { color: theme.dark ? BRAND.blue : theme.bg === BRAND.sage ? BRAND.white : BRAND.sage, width: 0.75 } });
  if (theme.decorations) slide.addImage({ data: asset("chevron-solid.png"), x: W - MARGIN - 0.95, y: fy - 0.02, w: 0.34 * CHEVRON_RATIO, h: 0.34 });
  slide.addText(`${n} / ${total}`, base(theme, { x: W - MARGIN - 0.6, y: fy, w: 0.6, h: 0.3, fontSize: 11, color: theme.muted, align: "right", valign: "middle" }));
  return slide;
}

// ---------------------------------------------------------------------------
// Slides
// ---------------------------------------------------------------------------

function titleSlide(pptx: PptxGenJS, theme: SlideTheme, c: PresentationContent, minimal: boolean) {
  const slide = pptx.addSlide();
  if (minimal) slide.background = { color: BRAND.cream };
  else slide.addImage({ data: asset("gradient-navy.png"), x: 0, y: 0, w: W, h: 7.5, sizing: { type: "cover", w: W, h: 7.5 } });
  const fg = minimal ? BRAND.navy : BRAND.white;

  slide.addImage({ data: asset("logo-full.png"), x: MARGIN, y: 0.55, w: 0.6 * LOGO_RATIO, h: 0.6 });
  if (!minimal) {
    slide.addImage({ data: asset("chevron-solid.png"), x: 10.55, y: 2.3, w: 3.6 * CHEVRON_RATIO, h: 3.6 });
    slide.addImage({ data: asset("chevron-outline.png"), x: 9.3, y: 3.0, w: 2.4 * CHEVRON_RATIO, h: 2.4 });
  }

  slide.addText("QIIB AI BANKING CHALLENGE  ·  FINAL PRESENTATION", base(theme, { x: MARGIN, y: 2.0, w: 9.5, h: 0.4, fontSize: 14, bold: true, color: minimal ? BRAND.orangeDeep : BRAND.orange, charSpacing: 2 }));
  const name = c.title.projectName || "My Banking Project";
  slide.addText(name, base(theme, { x: MARGIN, y: 2.45, w: 8.5, h: 1.55, fontSize: sizeFor(name, [[16, 60], [26, 48], [40, 40]], 34), bold: true, color: fg, valign: "middle", fit: "shrink" }));
  if (c.title.tagline) {
    slide.addText(c.title.tagline, base(theme, { x: MARGIN, y: 4.05, w: 8.3, h: 0.9, fontSize: sizeFor(c.title.tagline, [[60, 24], [90, 20]], 18), color: minimal ? BRAND.navy : BRAND.orange, fit: "shrink" }));
  }
  slide.addShape("rect", { x: MARGIN, y: 5.2, w: 0.8, h: 0.06, fill: { color: BRAND.orange }, line: { color: BRAND.orange, width: 0 } });
  if (c.title.studentName) {
    slide.addText(
      [
        { text: "Presented by  ", options: { color: minimal ? "4A5870" : BRAND.sage } },
        { text: c.title.studentName, options: { bold: true, color: fg } },
      ],
      base(theme, { x: MARGIN, y: 5.4, w: 8.5, h: 0.45, fontSize: 20 }),
    );
  }
  slide.addText("QIIB Coding Club  ·  Advanced Level", base(theme, { x: MARGIN, y: 6.55, w: 5.5, h: 0.35, fontSize: 13, color: minimal ? "4A5870" : BRAND.sage }));
  slide.addText("نادي الدولي الإسلامي للبرمجة – المستوى المتقدم", {
    x: 6.2,
    y: 6.55,
    w: W - MARGIN - 6.2,
    h: 0.35,
    fontFace: FONT_AR,
    fontSize: 13,
    color: minimal ? "4A5870" : BRAND.sage,
    align: "right",
    rtlMode: true,
    margin: 0,
    lang: "ar-QA",
  });
}

function problemSlide(pptx: PptxGenJS, t: SlideTheme, c: PresentationContent, n: number, total: number) {
  const s = contentSlide(pptx, t, n, total, "The challenge", "The Banking Problem");
  const why = c.problem.whyItMatters.trim();
  const leftH = why ? 3.05 : 4.75;

  card(s, t, MARGIN, 1.85, 7.45, leftH);
  s.addShape("rect", { x: MARGIN, y: 1.85, w: 0.09, h: leftH, fill: { color: t.accent }, line: { color: t.accent, width: 0 } });
  label(s, t, "The problem", MARGIN + 0.4, 2.1, 6.5);
  s.addText(c.problem.problem || "—", base(t, { x: MARGIN + 0.4, y: 2.45, w: 6.75, h: leftH - 0.8, fontSize: sizeFor(c.problem.problem, [[110, 28], [170, 23], [220, 20]], 18), bold: true, fit: "shrink" }));

  if (why) {
    card(s, t, MARGIN, 5.1, 7.45, 1.5, { fill: t.dark ? BRAND.navy : t.bg === BRAND.white ? BRAND.cream : BRAND.white });
    label(s, t, "Why it matters", MARGIN + 0.4, 5.28, 6.5);
    s.addText(why, base(t, { x: MARGIN + 0.4, y: 5.6, w: 6.75, h: 0.9, fontSize: sizeFor(why, [[120, 16]], 14), fit: "shrink" }));
  }

  const rx = MARGIN + 7.75;
  const rw = CONTENT_W - 7.75;
  card(s, t, rx, 1.85, rw, 4.75, { fill: t.dark ? BRAND.blue : BRAND.navy, line: t.dark ? BRAND.blue : BRAND.navy });
  label(s, t, "Target user", rx + 0.35, 2.1, rw - 0.7, BRAND.orange);
  s.addText(c.problem.targetUser || "—", base(t, { x: rx + 0.35, y: 2.5, w: rw - 0.7, h: 3.8, fontSize: sizeFor(c.problem.targetUser, [[80, 26], [130, 21]], 18), color: BRAND.white, fit: "shrink" }));
}

function solutionSlide(pptx: PptxGenJS, t: SlideTheme, c: PresentationContent, n: number, total: number) {
  const s = contentSlide(pptx, t, n, total, "Our answer", "Our Solution");
  card(s, t, MARGIN, 1.85, CONTENT_W, 2.55);
  s.addShape("rect", { x: MARGIN, y: 1.85, w: 0.09, h: 2.55, fill: { color: t.accent }, line: { color: t.accent, width: 0 } });
  label(s, t, "What we built", MARGIN + 0.4, 2.1, 8);
  s.addText(c.solution.solution || "—", base(t, { x: MARGIN + 0.4, y: 2.45, w: CONTENT_W - 0.8, h: 1.8, fontSize: sizeFor(c.solution.solution, [[120, 28], [200, 23]], 19), bold: true, fit: "shrink" }));

  const fill = t.dark ? BRAND.blue : BRAND.navy;
  card(s, t, MARGIN, 4.65, CONTENT_W, 1.95, { fill, line: fill });
  label(s, t, "Why it is useful", MARGIN + 0.4, 4.88, 8, t.dark ? BRAND.lime : BRAND.orange);
  s.addText(c.solution.whyUseful || "—", base(t, { x: MARGIN + 0.4, y: 5.22, w: CONTENT_W - 0.8, h: 1.25, fontSize: sizeFor(c.solution.whyUseful, [[130, 22], [190, 18]], 15), color: BRAND.white, fit: "shrink" }));
}

function featuresSlide(pptx: PptxGenJS, t: SlideTheme, c: PresentationContent, highlight: number, n: number, total: number) {
  const s = contentSlide(pptx, t, n, total, "What it does", "Main Features");
  const gap = 0.3;
  const cw = (CONTENT_W - gap * 2) / 3;
  c.features.forEach((f, i) => {
    const x = MARGIN + i * (cw + gap);
    const hi = i === highlight;
    const y = 1.95;
    const h = 4.6;
    card(s, t, x, y, cw, h, hi ? { line: t.accent, lineW: 3 } : {});
    s.addShape("ellipse", { x: x + 0.35, y: y + 0.4, w: 0.7, h: 0.7, fill: { color: hi ? t.accent : t.dark ? BRAND.blue : BRAND.navy }, line: { color: hi ? t.accent : t.dark ? BRAND.blue : BRAND.navy, width: 0 } });
    s.addText(String(i + 1), base(t, { x: x + 0.35, y: y + 0.4, w: 0.7, h: 0.7, fontSize: 22, bold: true, align: "center", valign: "middle", color: hi ? t.accentText : BRAND.white }));
    if (hi) {
      s.addText("HIGHLIGHT", base(t, { x: x + cw - 1.75, y: y + 0.52, w: 1.45, h: 0.42, fontSize: 11, bold: true, align: "center", valign: "middle", color: t.accentText, fill: { color: t.accent }, charSpacing: 1.5 }));
    }
    s.addText(f.name || `Feature ${i + 1}`, base(t, { x: x + 0.35, y: y + 1.35, w: cw - 0.7, h: 1.0, fontSize: sizeFor(f.name, [[22, 22], [34, 19]], 17), bold: true, color: t.title, fit: "shrink" }));
    s.addShape("rect", { x: x + 0.35, y: y + 2.45, w: 0.45, h: 0.05, fill: { color: t.accent }, line: { color: t.accent, width: 0 } });
    if (f.description) {
      s.addText(f.description, base(t, { x: x + 0.35, y: y + 2.65, w: cw - 0.7, h: h - 2.95, fontSize: sizeFor(f.description, [[90, 17], [140, 15]], 13.5), color: t.dark ? BRAND.white : t.text, fit: "shrink" }));
    }
  });
}

function howSlide(pptx: PptxGenJS, t: SlideTheme, c: PresentationContent, n: number, total: number) {
  const s = contentSlide(pptx, t, n, total, "Under the hood", "How the Application Works");
  // Pages
  const pw = 3.85;
  card(s, t, MARGIN, 1.85, pw, 4.75);
  label(s, t, "Application pages", MARGIN + 0.35, 2.1, pw - 0.7);
  const pages = c.howItWorks.pages.length ? c.howItWorks.pages : ["(add your pages in Presentation Content)"];
  pages.slice(0, 4).forEach((p, i) => {
    const y = 2.55 + i * 0.98;
    s.addShape("ellipse", { x: MARGIN + 0.35, y: y + 0.08, w: 0.44, h: 0.44, fill: { color: t.dark ? BRAND.blue : BRAND.navy }, line: { color: t.dark ? BRAND.blue : BRAND.navy, width: 0 } });
    s.addText(String(i + 1), base(t, { x: MARGIN + 0.35, y: y + 0.08, w: 0.44, h: 0.44, fontSize: 13, bold: true, align: "center", valign: "middle", color: BRAND.white }));
    s.addText(p, base(t, { x: MARGIN + 0.95, y, w: pw - 1.25, h: 0.62, fontSize: sizeFor(p, [[24, 16], [40, 14]], 12), bold: true, valign: "middle", fit: "shrink" }));
  });

  // Frontend → API → Database
  const fx = MARGIN + pw + 0.35;
  const fw = W - MARGIN - fx;
  const bw = (fw - 0.45 * 2) / 3;
  const layers: [string, string, string][] = [
    ["Frontend", "React / Next.js", c.howItWorks.frontend],
    ["API", "Next.js Route Handlers", c.howItWorks.api],
    ["Database", "Neon PostgreSQL", c.howItWorks.database],
  ];
  layers.forEach(([name, tech, desc], i) => {
    const x = fx + i * (bw + 0.45);
    const fill = i === 1 ? t.accent : t.dark ? BRAND.blue : BRAND.navy;
    const fg = i === 1 ? t.accentText : BRAND.white;
    s.addShape("roundRect", { x, y: 1.85, w: bw, h: 1.25, rectRadius: 0.08, fill: { color: fill }, line: { color: fill, width: 0 } });
    s.addText(
      [
        { text: name, options: { fontSize: 20, bold: true, breakLine: true } },
        { text: tech, options: { fontSize: 11.5 } },
      ],
      base(t, { x: x + 0.1, y: 1.85, w: bw - 0.2, h: 1.25, align: "center", valign: "middle", color: fg }),
    );
    if (i < 2) {
      s.addText("→", base(t, { x: x + bw, y: 2.05, w: 0.45, h: 0.8, fontSize: 28, bold: true, align: "center", valign: "middle", color: t.dark ? BRAND.orange : BRAND.orangeDeep }));
    }
    card(s, t, x, 3.3, bw, 3.3);
    s.addText(desc || "—", base(t, { x: x + 0.2, y: 3.5, w: bw - 0.4, h: 2.9, fontSize: sizeFor(desc, [[90, 16], [150, 13.5]], 12), fit: "shrink" }));
  });
}

async function demoSlide(pptx: PptxGenJS, t: SlideTheme, c: PresentationContent, n: number, total: number) {
  const s = contentSlide(pptx, t, n, total, "See it live", "Live Demo");
  const url = c.demo.url.trim();
  const lw = 7.9;

  card(s, t, MARGIN, 1.85, lw, 1.1, { fill: t.dark ? BRAND.blue : BRAND.navy, line: t.dark ? BRAND.blue : BRAND.navy });
  label(s, t, "Live project", MARGIN + 0.35, 2.0, lw - 0.7, BRAND.orange);
  s.addText(
    url ? [{ text: url, options: { hyperlink: { url }, color: BRAND.white } }] : [{ text: "Live URL not added yet", options: { color: BRAND.white } }],
    base(t, { x: MARGIN + 0.35, y: 2.32, w: lw - 0.7, h: 0.5, fontSize: sizeFor(url, [[38, 20], [55, 16]], 13), bold: true, valign: "middle", fit: "shrink" }),
  );

  label(s, t, "What I will show", MARGIN, 3.2, lw);
  const steps = c.demo.steps.slice(0, 5);
  steps.forEach((step, i) => {
    const y = 3.58 + i * 0.62;
    s.addText(String(i + 1), base(t, { x: MARGIN, y, w: 0.42, h: 0.42, fontSize: 13, bold: true, align: "center", valign: "middle", color: t.accentText, fill: { color: t.accent } }));
    s.addText(step, base(t, { x: MARGIN + 0.6, y: y - 0.04, w: lw - 0.6, h: 0.52, fontSize: sizeFor(step, [[70, 15]], 13), valign: "middle", fit: "shrink" }));
  });

  // QR code
  const qx = MARGIN + lw + 0.5;
  const qw = W - MARGIN - qx;
  card(s, t, qx, 1.85, qw, 4.75, { fill: BRAND.white, line: t.dark ? BRAND.white : BRAND.sage });
  if (url) {
    const qr = await QRCode.toDataURL(url, { margin: 1, width: 720, errorCorrectionLevel: "M", color: { dark: `#${BRAND.navy}`, light: "#FFFFFF" } });
    const size = Math.min(qw - 0.9, 3.25);
    s.addImage({ data: qr.replace(/^data:/, ""), x: qx + (qw - size) / 2, y: 2.15, w: size, h: size, hyperlink: { url } });
    s.addText("Scan to open the app", base(t, { x: qx + 0.2, y: 2.25 + size, w: qw - 0.4, h: 0.45, fontSize: 15, bold: true, align: "center", color: BRAND.navy }));
  } else {
    s.addText("Add your Vercel URL in Session 3 to get a QR code here.", base(t, { x: qx + 0.3, y: 3.6, w: qw - 0.6, h: 1.2, fontSize: 14, align: "center", valign: "middle", color: BRAND.navy }));
  }
}

function aiSlide(pptx: PptxGenJS, t: SlideTheme, c: PresentationContent, n: number, total: number) {
  const s = contentSlide(pptx, t, n, total, "How I worked", "AI in My Development Process");
  const gap = 0.35;
  const cw = (CONTENT_W - gap) / 2;
  const cols: { name: string; role: string; items: string[]; color: string; fg: string }[] = [
    { name: "ChatGPT", role: "Think & plan", items: c.ai.chatgpt, color: BRAND.orange, fg: BRAND.navy },
    { name: "Codex", role: "Build & fix", items: c.ai.codex, color: BRAND.purple, fg: BRAND.white },
  ];
  // One font size for both columns, chosen by the fuller column (+ line-break allowance per bullet)
  const chars = Math.max(...cols.map((col) => col.items.slice(0, 4).join("").length + col.items.slice(0, 4).length * 25));
  cols.forEach((col, i) => {
    const x = MARGIN + i * (cw + gap);
    card(s, t, x, 1.85, cw, 4.2);
    s.addShape("roundRect", { x, y: 1.85, w: cw, h: 0.85, rectRadius: 0.08, fill: { color: col.color }, line: { color: col.color, width: 0 } });
    s.addText(
      [
        { text: col.name, options: { bold: true, fontSize: 22 } },
        { text: `   ${col.role}`, options: { fontSize: 14 } },
      ],
      base(t, { x: x + 0.35, y: 1.85, w: cw - 0.7, h: 0.85, valign: "middle", color: col.fg }),
    );
    const items = (col.items.length ? col.items : ["—"]).slice(0, 4);
    s.addText(
      items.map((it) => ({ text: it, options: { bullet: { indent: 18 }, breakLine: true, paraSpaceAfter: 8 } })),
      base(t, { x: x + 0.35, y: 2.95, w: cw - 0.7, h: 2.9, fontSize: sizeFor(" ".repeat(chars), [[210, 18], [290, 16], [350, 14]], 13), fit: "shrink" }),
    );
  });
  s.addText("THINK  →  DEFINE  →  ASK AI  →  DECIDE  →  BUILD  →  TEST  →  IMPROVE  →  PRESENT", base(t, { x: MARGIN, y: 6.22, w: CONTENT_W, h: 0.4, fontSize: 13, bold: true, align: "center", valign: "middle", color: t.dark ? BRAND.orange : t.title, charSpacing: 1 }));
}

// ---------------------------------------------------------------------------

export type PptxOptions = { style: string; highlight: number; author: string };

export async function generatePresentation(c: PresentationContent, opts: PptxOptions): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = opts.author || "QIIB Coding Club student";
  pptx.company = "CamelCode";
  pptx.title = `${c.title.projectName} — QIIB AI Banking Challenge`;
  pptx.theme = { headFontFace: FONT, bodyFontFace: FONT };

  const theme = themeFor(opts.style);
  const total = 7;
  titleSlide(pptx, theme, c, opts.style === "Minimal");
  problemSlide(pptx, theme, c, 2, total);
  solutionSlide(pptx, theme, c, 3, total);
  featuresSlide(pptx, theme, c, opts.highlight, 4, total);
  howSlide(pptx, theme, c, 5, total);
  await demoSlide(pptx, theme, c, 6, total);
  aiSlide(pptx, theme, c, 7, total);

  const out = await pptx.write({ outputType: "nodebuffer" });
  return out as Buffer;
}

/** QIIB_AI_Banking_<Project>_<Student>.pptx with unsafe characters removed. */
export function presentationFilename(projectName: string, studentName: string): string {
  const clean = (s: string) =>
    s
      .replace(/[^\p{L}\p{N}]+/gu, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40);
  const parts = ["QIIB_AI_Banking", clean(projectName) || "Project", clean(studentName) || "Student"];
  return `${parts.join("_")}.pptx`;
}
