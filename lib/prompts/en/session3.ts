/**
 * Session 3 — Test, Improve & Launch.
 * Prompts S3-A and S3-B.
 */
import type { ProjectData } from "@/lib/project-data";
import { projectContext, tidy, v } from "./common";

/** S3-A — Codex: fix peer-testing feedback in priority order. */
export function promptS3A(d: ProjectData): string {
  return tidy(`I completed peer testing on my banking application.

PROJECT

${projectContext(d)}

PEER FEEDBACK

BUG:
${v(d, "peerBug")}

CONFUSING:
${v(d, "peerConfusing")}

IMPROVEMENT:
${v(d, "peerImprovement")}

Review the current repository and working implementation BEFORE changing anything.

Priority order:

1. Fix the bug.
2. Improve the confusing UX.
3. Implement the suggested improvement ONLY if it is small, useful, and does not endanger the working application.

Rules:

- preserve existing working functionality;
- do not redesign unrelated pages;
- do not introduce new technologies;
- do not expand project scope;
- test the changed flows;
- run relevant build/type/lint checks;
- update PROGRESS.md.

At the end explain briefly:
- what was fixed;
- what changed;
- whether the improvement was implemented;
- what was intentionally left unchanged.`);
}

/** S3-B — Codex: one small final improvement. */
export function promptS3B(d: ProjectData): string {
  return tidy(`My banking application is already working.

I want to make ONE final improvement before launch:

${v(d, "finalImprovement")}

Review the project before implementing it.

Implement this only if it can be added cleanly without breaking existing features.

Rules:
- keep the change small;
- preserve the project scope;
- preserve the working database/API flows;
- do not redesign unrelated pages;
- do not introduce new frameworks;
- test after the change;
- update PROGRESS.md.

If the requested improvement would destabilize the project or requires a major architecture change, do not implement it. Explain why and suggest the smallest safe alternative.`);
}
