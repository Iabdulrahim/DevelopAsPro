/**
 * ABP Workshop 1 — From Idea to App Design (App Builder). Prompts ABP-1A … ABP-1E.
 */
import type { AbpData } from "@/lib/abp/data";
import { getIdea, getLayouts, getPages, getTheme } from "@/lib/abp/data";
import { IDEA_JSON_TEMPLATE } from "@/lib/abp/idea";
import { FONT_SUGGESTIONS, RADIUS_PX } from "@/lib/abp/options";
import { PAGES_JSON_TEMPLATE } from "@/lib/abp/pages";
import { abp as t } from "@/messages/abp.en";
import { componentName, ideaContext, layoutName, MISSING, startingPoint, STUDENT_NOTE, tidy, val } from "./abp-common";

/** ABP-1A — discuss the idea (new ChatGPT conversation). */
export function promptA1A(d: AbpData): string {
  return tidy(`${STUDENT_NOTE}

I want to build my own small web app. Here is my starting point:

${startingPoint(d)}

Please help me turn this into a clear, small app idea. Work like a friendly coach:

1. Ask me 3–5 short questions, one at a time, about who will use the app and what they need most.
2. Help me describe the problem in one or two sentences.
3. Suggest a simple solution and 1 to 3 main features (not more).
4. Suggest 2–3 short, catchy app names I can choose from.
5. Warn me if the idea is too big for a beginner project, and help me make it smaller.

Rules:
- The app is a small web app built with Next.js. It will have 1 to 3 pages and a simple database.
- No logins, payments, chat between users, AI features or maps unless it is truly essential.
- Do not design pages or write code yet — we only decide the idea now.
- Let me make the decisions. Give options, explain them simply, and wait for my answers.`);
}

/** ABP-1B — the final idea as strict JSON (same conversation). */
export function promptA1B(): string {
  return `Thank you! Now sum up the FINAL app idea we agreed on.

Answer with ONLY one JSON object.
Put the JSON inside ONE code block that starts with \`\`\`json and ends with \`\`\`, so I can press the code block's "Copy code" button and copy only the JSON.
Write nothing outside the code block — no text before or after it.
Inside the code block: plain JSON only — no Markdown, straight double quotes (") only (no “ ” or « »), no comments and no trailing commas.
Use EXACTLY these keys (keep the keys in English) and fill in every value:

${IDEA_JSON_TEMPLATE}

Rules:
- "appName": the app name I chose (short).
- "problem": the problem in 1–2 sentences.
- "targetUsers": who will use the app.
- "solution": what the app does, in 1–2 sentences.
- "mainFeatures": 1 to 3 short features, e.g. "Add tasks with a due date". Remove empty items.
- "whyUseful": why it helps the users, in 1–2 sentences.
- Use plain text values (no Markdown).`;
}

/** ABP-1C — plan the pages (same conversation). */
export function promptA1C(d: AbpData): string {
  return tidy(`Great. Now help me plan the PAGES of my app.

My app idea:
${ideaContext(d)}

Suggest the pages my app needs — between 1 and 3 pages. Use fewer pages if my idea is simple.
For each page, tell me:
- the page name;
- what the page is for;
- the important content it shows;
- which of my main features appear on it;
- what the user can do on the page (buttons, forms, actions).

Rules:
- Every main feature must be on at least one page.
- Do not plan database tables or APIs yet — that comes in later workshops.
- Explain your suggestion simply and ask me if I want to change anything before we finalise.`);
}

/** ABP-1D — the final pages as strict JSON (same conversation). */
export function promptA1D(): string {
  return `Now output the FINAL page plan we agreed on.

Answer with ONLY one JSON object.
Put the JSON inside ONE code block that starts with \`\`\`json and ends with \`\`\`, so I can press the code block's "Copy code" button and copy only the JSON.
Write nothing outside the code block — no text before or after it.
Inside the code block: plain JSON only — no Markdown, straight double quotes (") only (no “ ” or « »), no comments and no trailing commas.
Use EXACTLY these keys (keep the keys in English). Put 1 to 3 page objects in "pages":

${PAGES_JSON_TEMPLATE}

Rules:
- "pages": 1, 2 or 3 pages, in the order a user visits them (the first page is the start page).
- "name": a short page name, e.g. "Home" or "Add Task".
- "purpose": what the page is for, in one sentence.
- "importantContent", "features", "userActions": short items as arrays of strings.
- Use plain text values (no Markdown). Do not add any other keys.`;
}

/** ABP-1E — UI design image prompt for one page (ChatGPT image generation). */
export function promptA1E(d: AbpData, pageIndex: number): string {
  const pages = getPages(d);
  const page = pages[pageIndex];
  if (!page) return MISSING;
  const idea = getIdea(d);
  const layout = getLayouts(d)[page.id];
  const theme = getTheme(d);
  const first = pages[0];
  const list = (items: string[]) => (items.length ? items.map((i) => `- ${i}`).join("\n") : "- (choose sensible content for this page)");
  const components = layout?.components.length
    ? layout.components.map((c) => `- ${componentName(c)}: ${t.components[c].description}`).join("\n")
    : "- (choose simple, standard components)";

  const consistency =
    pageIndex === 0
      ? `CONSISTENCY
This is the FIRST page of the app. It sets the visual style for every other page, so design a clear, reusable navigation bar/header, button style and card style that later pages can reuse.`
      : `CONSISTENCY (very important)
I have attached the image of my APPROVED design for page 1, "${first?.name || "Page 1"}". Use it as the visual reference.
Keep EXACTLY the same navigation bar, logo/app name position, colours, fonts, corner style, spacing, card and button style, so this page clearly belongs to the same app. Only the page content changes.`;

  return tidy(`Create a high-quality UI design mockup image of ONE screen of a web app.

THE APP
App name: ${val(idea?.appName)}
What it does: ${val(idea?.solution)}
Who it is for: ${val(idea?.targetUsers)}

THIS PAGE (page ${pageIndex + 1} of ${pages.length})
Page name: ${val(page.name)}
Purpose: ${val(page.purpose)}

LAYOUT
${layout?.layout ? `${layoutName(layout.layout)} — ${t.layouts[layout.layout].description}` : "A simple, clear layout that fits the page purpose."}
${layout?.notes ? `Extra notes: ${layout.notes}` : ""}

UI COMPONENTS TO SHOW
${components}

CONTENT THAT MUST BE VISIBLE
${list(page.importantContent)}

FEATURES ON THIS PAGE
${list(page.features)}

WHAT THE USER CAN DO (show as clear buttons and controls)
${list(page.userActions)}

VISUAL STYLE
- Overall style: ${theme?.style ? `${t.styles[theme.style].title} — ${t.styles[theme.style].description}` : "clean and modern"}
- Colour palette: primary ${theme?.primary ?? "(choose)"} for main buttons and active items, accent ${theme?.secondary ?? "(choose)"} for highlights and badges, background ${theme?.background ?? "(choose)"}. ${theme ? `${t.modes[theme.mode]} mode.` : ""} Text must have strong contrast and be easy to read.
- Typography: ${theme?.font ? `${t.fonts[theme.font].title} (similar to ${FONT_SUGGESTIONS[theme.font]})` : "a clean sans-serif font"} with a clear hierarchy: one big page title, smaller section headings, readable body text.
- Corners: ${theme?.radius ? `${t.radii[theme.radius].title} — about ${RADIUS_PX[theme.radius]}px radius on cards, inputs and buttons` : "slightly rounded"}.

${consistency}

RESPONSIVE / MOBILE
Design it as a desktop web page in a 16:10 browser window, but keep the layout simple enough to work on a phone: clear sections, large buttons (at least 44px tall), no tiny text, no crowded areas.

CONTENT DETAILS
Use short, realistic example content in English for this app (realistic titles, names, dates and numbers). No "lorem ipsum". All text must be spelled correctly and readable.

OUTPUT
One polished, modern, flat UI screenshot of the whole page. No device frame, no hands, no perspective, no watermark, no extra explanation.`);
}
