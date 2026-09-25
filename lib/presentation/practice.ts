/**
 * Personalised practice guide and likely judge questions for THIS student's project.
 * Pure module.
 */
import { val, type ProjectData } from "../project-data";
import { effectiveContent, highlightIndex, phrase, projectTables, shorten } from "./content";

export type PracticeItem = { title: string; detail: string };
export type JudgeQuestion = { question: string; hint: string };

export function practiceGuide(d: ProjectData): PracticeItem[] {
  const c = effectiveContent(d);
  const hi = c.features[highlightIndex(d)];
  const tables = projectTables(d);
  return [
    { title: "Introduce your project", detail: `“I'm ${c.title.studentName || "…"} and I built ${c.title.projectName}.”${c.title.tagline ? ` Say your tagline: “${c.title.tagline}”.` : ""}` },
    { title: "Explain the banking problem", detail: shorten(c.problem.problem, 160) || "Describe the problem in one or two sentences." },
    { title: "Explain your target user", detail: shorten(c.problem.targetUser, 140) || "Who has this problem?" },
    { title: "Explain your solution", detail: shorten(c.solution.solution, 160) || "What does your app do?" },
    { title: "Demonstrate your strongest feature", detail: `Show ${hi.name} live${c.demo.url ? ` on ${c.demo.url}` : ""}. Do the main action slowly and explain what happens.` },
    {
      title: "Explain Frontend → API → Database simply",
      detail: `The page sends a request to a Next.js API route, which reads or saves data in Neon PostgreSQL${tables.length ? ` (tables: ${tables.slice(0, 3).join(", ")})` : ""}, then the page shows the result.`,
    },
    { title: "Explain how ChatGPT helped you plan", detail: "Idea discussion, project plan, and the UI design specification — and which decisions you made yourself." },
    { title: "Explain how Codex helped you build and fix", detail: "Frontend, database + APIs, then bug fixes from testing and peer feedback." },
    { title: "Finish with why the solution is useful", detail: shorten(c.solution.whyUseful, 160) || "End with the value for your user." },
  ];
}

export function judgeQuestions(d: ProjectData): JudgeQuestion[] {
  const c = effectiveContent(d);
  const hi = c.features[highlightIndex(d)];
  const first = c.features[0];
  const tables = projectTables(d);
  const target = phrase(val(d, "targetUser") || "your users", 60);
  const improvement = val(d, "peerImprovement") || val(d, "finalImprovement");

  const questions: JudgeQuestion[] = [
    {
      question: "Why did you choose this banking problem?",
      hint: `Say it in one sentence${c.problem.problem ? ` (“${phrase(c.problem.problem, 90)}”)` : ""}, then explain why it matters to ${target}.`,
    },
    {
      question: `Why is ${phrase(hi.name, 50)} the most important feature for ${target}?`,
      hint: hi.description ? `Connect it to the problem: ${shorten(hi.description, 110)}` : "Connect the feature directly to the problem it solves.",
    },
    {
      question: "Where is your data stored, and what does it look like?",
      hint: tables.length
        ? `In Neon PostgreSQL. Name your tables (${tables.slice(0, 4).join(", ")}) and one important field of each.`
        : "In Neon PostgreSQL. Name your tables and one important field of each.",
    },
    {
      question: `What happens when a user uses ${phrase(first.name, 50)}?`,
      hint: "Walk through it: the page sends a request → the API route → the database → the API returns data → the page updates.",
    },
    {
      question: "Which parts did AI do, and which decisions did you make yourself?",
      hint: "ChatGPT helped you discuss and plan; Codex helped implement and debug. Give one decision that was yours.",
    },
    {
      question: "What would you improve with more time?",
      hint: improvement ? `You could mention: ${shorten(improvement, 110)}` : "Pick one realistic, small improvement and explain why it helps the user.",
    },
  ];
  return questions;
}
