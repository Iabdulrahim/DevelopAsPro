/**
 * Session 4 — Present & Compete.
 * Slide content, the practice guide and judge questions are generated in lib/presentation/.
 * This module holds the optional ChatGPT rehearsal prompt.
 */
import { val, type ProjectData } from "@/lib/project-data";
import { projectContext, tidy } from "./common";

/** S4-A — Optional: rehearse with ChatGPT acting as a competition judge. */
export function promptS4A(d: ProjectData): string {
  const url = val(d, "vercelUrl");
  return tidy(`I am presenting my project in the final of the QIIB AI Banking Challenge.

PROJECT

${projectContext(d)}

Technical approach:
Frontend (React / Next.js) → API (Next.js Route Handlers) → Database (Neon PostgreSQL)
${url ? `\nLive project:\n${url}\n` : ""}
The judges score out of 30:
- Project Idea & Banking Solution (10)
- Application Implementation & Quality (10)
- Presentation & Explanation (10)

Act as a friendly but serious competition judge.

Ask me ONE question at a time about my project, like a real judge would.
Wait for my answer before asking the next question.
After each answer, give me short feedback: what was clear, and how to make the answer stronger.
Ask 5 questions in total, then give me an overall tip for my presentation.

Do not rewrite my project or suggest new features.`);
}
