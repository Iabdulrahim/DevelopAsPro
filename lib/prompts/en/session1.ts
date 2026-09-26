/**
 * Session 1 — Think, Plan & Build the UI.
 * Prompts S1-A … S1-G. Each receives the student's saved data and returns the full prompt.
 */
import { chosenProblemText } from "@/lib/course";
import { en as messages } from "@/messages/en";
import { val, type ProjectData } from "@/lib/project-data";
import { bankingProblem, MISSING, numberedFeatures, projectName, tidy, v } from "./common";

/** S1-A — Discuss the problem (new ChatGPT conversation). */
export function promptS1A(d: ProjectData): string {
  const problem = chosenProblemText(d, messages) || MISSING;
  return tidy(`You are helping me as a thinking partner for the QIIB AI Banking Challenge.

I chose the following banking problem:

"${problem}"

Help me DISCUSS and IMPROVE the idea with me rather than immediately deciding everything for me.

We need to agree on:

1. Banking Problem
2. Target User
3. Proposed Solution
4. Three Main Features
5. Why the solution is useful

Keep the project realistic for a student building a small Full-Stack application during a short coding course.

Ask useful questions when necessary.
Challenge weak ideas when appropriate.
Keep the scope small.
Do not design the application pages yet.
Do not write code.

Continue discussing the idea with me until I am satisfied.

When I later ask you to structure the final idea, use the decisions we made during this same conversation.`);
}

/** S1-B — Structure the final idea (same conversation). */
export function promptS1B(): string {
  return `Based ONLY on the final decisions we agreed on during our discussion, structure my final project idea.

Do not introduce new ideas unless they are necessary to make the project coherent.

Return exactly this structure:

PROJECT IDEA

Banking Problem:
[short final description]

Target User:
[short final description]

Proposed Solution:
[short final description]

Main Feature 1:
[name + one short explanation]

Main Feature 2:
[name + one short explanation]

Main Feature 3:
[name + one short explanation]

Why Is It Useful?
[short explanation]

Suggested Project Name:
[short memorable application name]

Keep the answer concise and clear.
Do not write code.
Do not plan pages yet.`;
}

/** S1-C — Discuss the project plan (uses the saved final idea). */
export function promptS1C(d: ProjectData): string {
  return tidy(`I am building a project for the QIIB AI Banking Challenge.

Here is my FINAL agreed project idea:

Project Name:
${projectName(d)}

Banking Problem:
${bankingProblem(d)}

Target User:
${v(d, "targetUser")}

Proposed Solution:
${v(d, "solution")}

Three Main Features:
${numberedFeatures(d)}

Why It Is Useful:
${v(d, "whyUseful")}

Help me design a SIMPLE Full-Stack MVP for this project.

The project should contain NO MORE THAN 3–4 application pages.

Help me decide:

1. The 3–4 application pages.
2. The purpose of each page.
3. Which of my main features belong on each page.
4. What data must be stored.
5. Suggested database tables and their important fields.
6. Required API endpoints.
7. A simple development order for building the project.

Important:
- Keep the project achievable during this course.
- Avoid unnecessary authentication, complicated architecture, or advanced features.
- Preserve the three main features where reasonably possible.
- Prefer a small complete project over a large incomplete project.
- Do NOT write application code yet.

Discuss the plan with me.
If something should be simplified, explain why and ask me before changing the core idea.`);
}

/** S1-D — Final structured project plan (same conversation). */
export function promptS1D(): string {
  return `Based on everything we finalized in this conversation, create my FINAL PROJECT PLAN.

Do not change decisions that we already agreed on.

Use EXACTLY the following structure:

# PROJECT PLAN

## Project
Project Name:
Project Purpose:
Target User:

## Main Features
1.
2.
3.

## Application Pages

### Page 1
Name:
Purpose:
Features on this page:
Important information shown:

### Page 2
Name:
Purpose:
Features on this page:
Important information shown:

### Page 3
Name:
Purpose:
Features on this page:
Important information shown:

### Page 4
Only include this section if we agreed that a fourth page is needed.

Name:
Purpose:
Features on this page:
Important information shown:

## Data Needed
List each important piece of data the application needs.

## Database Plan

For each table use:

Table Name:
Purpose:
Important Fields:

Keep the database as simple as possible.

## API Plan

For every required endpoint use:

Method:
Route:
Purpose:
Input:
Output:

## Development Plan

Create a short numbered implementation order.

## Scope Rules

State:
- what MUST be completed;
- what is OPTIONAL;
- what should NOT be added unless extra time remains.

Do not write code.`;
}

function designStyle(d: ProjectData): string {
  const style = val(d, "designStyle");
  if (style === "Custom") return val(d, "designStyleCustom") || "Custom (described in my special design request)";
  return style || "Let AI suggest";
}

/** S1-E — UI design discussion with the student's preferences. */
export function promptS1E(d: ProjectData): string {
  return tidy(`I already finalized the functionality of my banking application.

DO NOT change the product idea or add new features.

PROJECT INFORMATION

Project Name:
${projectName(d)}

Problem:
${bankingProblem(d)}

Target User:
${v(d, "targetUser")}

Solution:
${v(d, "solution")}

Main Features:
${numberedFeatures(d)}

FINAL PROJECT PLAN:
${v(d, "projectPlan")}

MY DESIGN PREFERENCES

Style:
${designStyle(d)}

Theme:
${val(d, "designTheme") || "Let AI suggest"}

Preferred Colors:
${val(d, "designColors") || "No preference — suggest suitable colors"}

Card Style:
${val(d, "designCardStyle") || "Let AI suggest"}

Dashboard Priority:
${val(d, "designDashboardPriority") || "No specific priority — suggest what matters most for my target user"}

Special Design Request:
${val(d, "designSpecialRequest") || "None"}

Help me design the UI before I build it.

Create a detailed but practical UI DESIGN SPECIFICATION.

Use this structure:

# UI DESIGN SPECIFICATION

## Global Design
- overall visual direction
- theme
- colors
- typography direction
- spacing
- cards
- buttons
- forms

## Navigation
Describe how users move between the planned pages.

## Page Designs

For EACH planned page provide:

Page Name:
Goal:
Page layout:
Main sections from top to bottom:
Important cards/components:
Buttons/actions:
Information displayed:

## Responsive Behavior
Briefly explain how the layout should adapt to smaller screens.

## Important UX Rules
Provide only useful rules relevant to this project.

Keep the UI achievable.
Do not add application features that were not included in the project plan.
Do not write code yet.`);
}

/** S1-F — Final UI specification (same conversation). */
export function promptS1F(): string {
  return `Based on the UI decisions we finalized in this conversation, output the FINAL UI DESIGN SPECIFICATION only.

Do not introduce new features.

Use the same structured format from the previous UI specification.

Make it detailed enough that a coding agent can implement the design without asking additional design questions.

Do not write code.`;
}

/** S1-G — Codex: build the complete frontend. */
export function promptS1G(d: ProjectData): string {
  return tidy(`You are implementing the FRONTEND for my banking application.

Before editing anything:

1. Read the repository.
2. Read AGENTS.md if it exists.
3. Read existing project instructions.
4. Inspect the existing application structure.
5. Do not replace working infrastructure unnecessarily.

PROJECT IDEA

Project Name:
${projectName(d)}

Problem:
${bankingProblem(d)}

Target User:
${v(d, "targetUser")}

Solution:
${v(d, "solution")}

Main Features:
${numberedFeatures(d)}

PROJECT PLAN

${v(d, "projectPlan")}

FINAL UI DESIGN SPECIFICATION

${v(d, "uiSpec")}

YOUR TASK

Implement the complete FRONTEND/UI described above.

IMPORTANT RULES:

- Build all planned application pages.
- Make navigation work.
- Implement the visual UI completely.
- Use temporary/mock data where data is necessary.
- The application should LOOK and FEEL functional.
- Do NOT connect a real database yet.
- Do NOT implement real API persistence yet.
- Do NOT change the agreed project scope.
- Do NOT invent additional pages unless technically required.
- Keep components clean and reusable where useful.
- Preserve the existing project structure.
- Preserve existing repository design rules.
- Make the interface responsive.
- Make buttons/forms visually functional even if their backend actions are still mocked.
- Avoid unnecessary dependencies.
- Run the application and fix frontend errors.
- Update PROGRESS.md after completion if the repository contains one.

Before finishing, verify:
- every planned page exists;
- navigation works;
- the three main features are represented in the UI;
- no required page is missing;
- there are no obvious runtime errors.`);
}
