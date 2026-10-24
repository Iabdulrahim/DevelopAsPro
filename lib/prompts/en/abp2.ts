/**
 * ABP Workshop 2 — Build Your App Interface. Prompts ABP-2A (Codex frontend) and ABP-2B (Codex fixes).
 */
import { abpText, getLayouts, getPages, type AbpData } from "@/lib/abp/data";
import { appName, componentName, ideaContext, layoutName, pageRoutes, pagesContext, themeContext, tidy } from "./abp-common";

/** ABP-2A — Codex: build the frontend from the blueprint and approved designs. */
export function promptA2A(d: AbpData): string {
  const routes = pageRoutes(d);
  const pages = getPages(d);
  const layouts = getLayouts(d);
  const components = [...new Set(pages.flatMap((p) => layouts[p.id]?.components ?? []))].map(componentName);
  const notes = abpText(d, "designNotes");
  return tidy(`You are helping a student (13–16 years old) build the FRONTEND of their own web app, "${appName(d)}", for the ABP course.
Work in THIS repository — the student's own Next.js app.

BEFORE YOU START
1. Inspect the repository and read AGENTS.md / README.md if they exist. Keep the existing setup.
2. If the folder design/ exists, read design/PROJECT_BLUEPRINT.md and look at EVERY image in design/ — these are the student's APPROVED UI designs.

THE APP
${ideaContext(d)}

PAGES TO BUILD (exactly these — no other pages)
${pagesContext(d, { routes: true, designs: true })}

VISUAL DESIGN
${themeContext(d)}
- Match the approved design images as closely as you reasonably can: layout, spacing, colours, fonts, corners, cards and buttons.
${notes ? `- The student's design notes: ${notes}` : ""}

YOUR TASK
Build the frontend only:
- Next.js App Router + React + TypeScript, using the styling the project already has (Tailwind CSS if it is installed, otherwise CSS Modules).
- One route per page: ${routes.join(", ") || "/"}. A shared layout so the navigation appears on every page.
- Reusable components in a components/ folder${components.length ? ` (for example: ${components.join(", ")})` : ""}, reused on every page instead of copy-pasting.
- Temporary SAMPLE DATA in one file (for example lib/sample-data.ts) so the pages look real. Mark it clearly as sample data — Workshops 3–4 replace it with a real database.
- Buttons and forms should react (for example add an item to the sample list in memory or show a message).
- Responsive: it must work on a phone.
- Accessible: real <button> elements, labels for inputs, good colour contrast, alt text for images.

DO NOT
- add a database, API routes, logins, payments or other features that are not listed;
- add pages that are not listed;
- add big new libraries without a clear reason.

WHEN YOU FINISH
- Run the app (npm run dev) and fix any errors; run npm run build if you can.
- List the files you created and explain the structure in simple words.
- Tell me which details of the designs you could not match exactly.`);
}

/** ABP-2B — Codex: fix differences between the frontend and the approved designs. */
export function promptA2B(d: AbpData): string {
  return tidy(`I compared my app "${appName(d)}" with my approved UI designs (in the design/ folder, if present). Please fix these points:

${abpText(d, "frontendIssues") || "(write the differences in App Studio first)"}

THE DESIGN I WANT
${themeContext(d)}

PAGES
${getPages(d)
  .map((p, i) => {
    const layout = getLayouts(d)[p.id]?.layout;
    return `${i + 1}. ${p.name}${layout ? ` — ${layoutName(layout)}` : ""}`;
  })
  .join("\n")}

RULES
- Fix ONLY the points above. Do not add new features or pages.
- Keep using the shared components — fix a component once instead of each page separately.
- Keep it responsive and accessible.
- Run the app afterwards and check that nothing else broke.
- Explain each change in one simple sentence.`);
}
