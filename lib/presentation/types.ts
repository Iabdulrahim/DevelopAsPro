/** Editable presentation content (Session 4, step 2). Stored in project_data.presContent. */
export type PresentationContent = {
  title: { projectName: string; tagline: string; studentName: string };
  problem: { problem: string; targetUser: string; whyItMatters: string };
  solution: { solution: string; whyUseful: string };
  features: { name: string; description: string }[]; // always 3
  howItWorks: { pages: string[]; frontend: string; api: string; database: string };
  demo: { url: string; steps: string[] };
  ai: { chatgpt: string[]; codex: string[] };
};

export const PRESENTATION_STYLES = ["Professional", "Modern", "Minimal", "Technology", "Banking"] as const;
export const TECH_LEVELS = ["Simple", "Balanced", "More Technical"] as const;

export type PresentationStyle = (typeof PRESENTATION_STYLES)[number];
export type TechLevel = (typeof TECH_LEVELS)[number];
