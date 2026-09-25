"use client";

import Link from "next/link";
import { useState } from "react";
import { BANKING_PROBLEMS, CARD_STYLES, CHECKLISTS, DESIGN_STYLES, DESIGN_THEMES, chosenProblemText } from "@/lib/course";
import { extractApis, extractPages, extractTables, parseIdea, structurePlan } from "@/lib/parsers";
import { MISSING } from "@/lib/prompts/common";
import { promptS1A, promptS1B, promptS1C, promptS1D, promptS1E, promptS1F, promptS1G } from "@/lib/prompts/session1";
import { val } from "@/lib/project-data";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { CheckIcon, WandIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { ProjectSummaryCard } from "../ProjectSummaryCard";
import { PromptCard } from "../PromptCard";
import { btn } from "../ui";
import { useStep } from "./StepContext";

const SAME_CHAT = "Paste this into the SAME ChatGPT conversation you used in Step 1.2.";

// 1.1 -----------------------------------------------------------------------
export function ChooseProblem() {
  const { text, set } = useStep();
  const choice = text("problemChoice");
  return (
    <>
      <ChoiceGroup
        label="Which banking problem do you want to solve?"
        hint="Pick the one you find most interesting. You will discuss and improve it with ChatGPT in the next step."
        required
        options={BANKING_PROBLEMS.map((p) => ({ value: p.id, label: p.title, description: p.description }))}
        value={choice}
        onChange={(v) => set("problemChoice", v)}
        columns="sm:grid-cols-2 lg:grid-cols-3"
      />
      {choice === "other" && (
        <TextArea
          label="Describe your own banking problem"
          hint="One or two sentences: who has the problem and what is difficult for them?"
          required
          value={text("customProblem")}
          onChange={(v) => set("customProblem", v)}
          maxLength={600}
          rows={3}
          placeholder="e.g. Young employees find it hard to split shared bills with friends and keep track of who paid."
        />
      )}
      <InfoCard tone="sage">
        <p>
          <strong>Tip:</strong> It doesn&apos;t need to be perfect. A small, clear problem is better than a big one — you
          only have four sessions to plan, build, test and present.
        </p>
      </InfoCard>
    </>
  );
}

// 1.2 -----------------------------------------------------------------------
export function DiscussProblem() {
  const { data } = useStep();
  const prompt = promptS1A(data);
  return (
    <>
      <InfoCard title="Your chosen problem">
        <p className="break-words">{chosenProblemText(data) || <em>No problem chosen yet.</em>}</p>
        <Link href="/session/1/choose-problem" className="mt-2 inline-block text-sm font-semibold text-blue hover:underline">
          Change problem
        </Link>
      </InfoCard>
      <HowTo
        steps={[
          <>Open ChatGPT and start a <strong>new conversation</strong>.</>,
          <>Copy the prompt below and paste it into the chat.</>,
          <>Answer ChatGPT&apos;s questions. Discuss the problem, target user, solution and 3 features until you are satisfied.</>,
          <>
            <strong>Keep this conversation open.</strong> You will use the same chat in Steps 1.3, 2.1 and 2.2.
          </>,
        ]}
      />
      <PromptCard
        code="S1-A"
        title="Discuss the Problem"
        description="Asks ChatGPT to be your thinking partner — to discuss and improve your idea, not to decide everything for you."
        prompt={prompt}
        tool="chatgpt"
        destination="Paste this into a NEW ChatGPT conversation. Keep that conversation for the next steps."
        missingContext={prompt.includes(MISSING)}
      />
    </>
  );
}

// 1.3 -----------------------------------------------------------------------
const IDEA_FIELDS = [
  { key: "projectName", label: "Project Name", max: 80, rows: 0, hint: "Short and memorable." },
  { key: "bankingProblem", label: "Banking Problem", max: 2000, rows: 3 },
  { key: "targetUser", label: "Target User", max: 1000, rows: 2 },
  { key: "solution", label: "Proposed Solution", max: 2000, rows: 3 },
  { key: "feature1", label: "Main Feature 1", max: 800, rows: 2, hint: "Name + one short explanation." },
  { key: "feature2", label: "Main Feature 2", max: 800, rows: 2, hint: "Name + one short explanation." },
  { key: "feature3", label: "Main Feature 3", max: 800, rows: 2, hint: "Name + one short explanation." },
  { key: "whyUseful", label: "Why Is It Useful?", max: 1500, rows: 3 },
] as const;

export function FinalIdea() {
  const { text, setMany, set } = useStep();
  const [paste, setPaste] = useState("");
  const [fillMessage, setFillMessage] = useState<string | null>(null);

  function autoFill() {
    const parsed = parseIdea(paste);
    const count = Object.keys(parsed).length;
    if (!count) {
      setFillMessage("We couldn't recognise the format. Make sure you pasted ChatGPT's full “PROJECT IDEA” answer, or fill the fields by hand.");
      return;
    }
    setMany(parsed);
    setFillMessage(`Filled ${count} of 8 fields. Please read them and fix anything that isn't right.`);
  }

  return (
    <>
      <PromptCard
        code="S1-B"
        title="Structure the Final Idea"
        description="Turns the decisions from your discussion into a clean, structured project idea."
        prompt={promptS1B()}
        tool="chatgpt"
        destination={SAME_CHAT}
      />

      <InfoCard title="Save ChatGPT's answer">
        <p className="mb-3 text-navy-soft">
          Paste ChatGPT&apos;s whole answer here and press <strong>Fill the fields</strong> — or type each field yourself below.
        </p>
        <TextArea
          label="ChatGPT's answer (optional helper)"
          value={paste}
          onChange={setPaste}
          rows={5}
          placeholder={"PROJECT IDEA\n\nBanking Problem:\n…"}
        />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button type="button" className={btn.secondary} onClick={autoFill} disabled={!paste.trim()}>
            <WandIcon className="size-4" /> Fill the fields
          </button>
          {fillMessage && (
            <p role="status" className="text-sm font-medium">
              {fillMessage}
            </p>
          )}
        </div>
      </InfoCard>

      <section aria-labelledby="idea-heading" className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <h2 id="idea-heading" className="text-lg font-bold">
          Your final project idea
        </h2>
        {IDEA_FIELDS.map((f) =>
          f.rows === 0 ? (
            <TextField key={f.key} label={f.label} hint={f.hint} required value={text(f.key)} onChange={(v) => set(f.key, v)} maxLength={f.max} />
          ) : (
            <TextArea
              key={f.key}
              label={f.label}
              hint={"hint" in f ? f.hint : undefined}
              required
              value={text(f.key)}
              onChange={(v) => set(f.key, v)}
              maxLength={f.max}
              rows={f.rows}
            />
          ),
        )}
      </section>
    </>
  );
}

// 2.1 -----------------------------------------------------------------------
export function DiscussPlan() {
  const { data } = useStep();
  const prompt = promptS1C(data);
  return (
    <>
      <ProjectSummaryCard data={data} editHref="/session/1/final-idea" title="Your saved idea" />
      <HowTo
        steps={[
          <>Copy the prompt below. It already contains your full final idea.</>,
          <>Paste it into your ChatGPT conversation.</>,
          <>Discuss the 3–4 pages, the data, the database tables, the APIs and the build order.</>,
          <>If ChatGPT suggests simplifying, decide together — keep the project small and complete.</>,
        ]}
      />
      <PromptCard
        code="S1-C"
        title="Discuss the Project Plan"
        description="Plans a simple full-stack MVP with no more than 3–4 pages, using your saved idea."
        prompt={prompt}
        tool="chatgpt"
        destination="Paste this into the same ChatGPT conversation (the prompt includes your whole idea, so a new chat also works)."
        missingContext={prompt.includes(MISSING)}
      />
    </>
  );
}

// 2.2 -----------------------------------------------------------------------
export function ProjectPlan() {
  const { text, set, setMany } = useStep();
  const plan = text("projectPlan");
  const pages = extractPages(plan);
  const tables = extractTables(plan);
  const apis = extractApis(plan);
  const [open, setOpen] = useState(Boolean(text("planPages") || text("planTables")));

  return (
    <>
      <PromptCard
        code="S1-D"
        title="Generate Structured Final Project Plan"
        description="Asks ChatGPT for your FINAL PROJECT PLAN in one exact structure that later prompts can reuse."
        prompt={promptS1D()}
        tool="chatgpt"
        destination="Paste this into the same ChatGPT conversation where you discussed the plan (Step 2.1)."
      />
      <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextArea
          label="Your FINAL PROJECT PLAN"
          hint="Paste ChatGPT's complete answer, starting with “# PROJECT PLAN”."
          required
          value={plan}
          onChange={(v) => set("projectPlan", v)}
          maxLength={30000}
          rows={16}
          placeholder={"# PROJECT PLAN\n\n## Project\nProject Name: …"}
        />
        {plan.length > 80 && (
          <p role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-control bg-sage-soft px-3 py-2 text-sm">
            <span className="font-bold">We found in your plan:</span>
            <span>
              <CheckIcon className="mr-1 inline size-4" />
              {pages.length} page{pages.length === 1 ? "" : "s"}
              {pages.length ? ` (${pages.map((p) => p.name).join(", ")})` : ""}
            </span>
            <span>
              <CheckIcon className="mr-1 inline size-4" />
              {tables.length} table{tables.length === 1 ? "" : "s"}
            </span>
            <span>
              <CheckIcon className="mr-1 inline size-4" />
              {apis.length} API endpoint{apis.length === 1 ? "" : "s"}
            </span>
          </p>
        )}
        {plan.length > 80 && pages.length > 4 && (
          <p className="text-sm font-semibold text-danger">
            Your plan has more than 4 pages. Ask ChatGPT to simplify it to 3–4 pages so you can finish in time.
          </p>
        )}
      </section>

      <details
        open={open}
        onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
        className="rounded-card border border-line bg-white p-4 shadow-card sm:p-5"
      >
        <summary className="cursor-pointer text-lg font-bold">Optional: quick summary of your plan</summary>
        <p className="mt-2 text-sm text-navy-soft">
          These short lists are used on your final presentation. Press <strong>Auto-fill from my plan</strong> — you don&apos;t need
          to type them again.
        </p>
        <button
          type="button"
          className={`${btn.secondary} mt-3`}
          disabled={plan.length < 80}
          onClick={() => setMany(structurePlan(plan))}
        >
          <WandIcon className="size-4" /> Auto-fill from my plan
        </button>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <TextArea label="Pages (one per line)" value={text("planPages")} onChange={(v) => set("planPages", v)} rows={4} maxLength={5000} />
          <TextArea label="Data needed" value={text("planData")} onChange={(v) => set("planData", v)} rows={4} maxLength={5000} />
          <TextArea label="Database tables (one per line)" value={text("planTables")} onChange={(v) => set("planTables", v)} rows={4} maxLength={5000} />
          <TextArea label="API endpoints (one per line)" value={text("planApis")} onChange={(v) => set("planApis", v)} rows={4} maxLength={5000} />
        </div>
      </details>
    </>
  );
}

// 2.3 -----------------------------------------------------------------------
export function Design() {
  const { text, set, data } = useStep();
  const [showFinal, setShowFinal] = useState(Boolean(val(data, "uiSpec")));
  const promptE = promptS1E(data);

  return (
    <>
      <section aria-labelledby="prefs" className="space-y-5 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <h2 id="prefs" className="text-lg font-bold">
          Part A · Your design preferences
        </h2>
        <ChoiceGroup
          label="Application appearance"
          required
          options={DESIGN_STYLES.map((s) => ({ value: s, label: s }))}
          value={text("designStyle")}
          onChange={(v) => set("designStyle", v)}
          columns="grid-cols-2 sm:grid-cols-3"
        />
        {text("designStyle") === "Custom" && (
          <TextField
            label="Describe your custom style"
            value={text("designStyleCustom")}
            onChange={(v) => set("designStyleCustom", v)}
            maxLength={300}
            placeholder="e.g. Calm and friendly, inspired by Qatari desert colours"
          />
        )}
        <ChoiceGroup
          label="Theme"
          required
          options={DESIGN_THEMES.map((s) => ({ value: s, label: s }))}
          value={text("designTheme")}
          onChange={(v) => set("designTheme", v)}
          columns="grid-cols-2 sm:grid-cols-3"
        />
        <TextField
          label="Preferred colors (optional)"
          value={text("designColors")}
          onChange={(v) => set("designColors", v)}
          maxLength={200}
          placeholder="e.g. dark green and gold"
        />
        <ChoiceGroup
          label="Card style"
          required
          options={CARD_STYLES.map((s) => ({ value: s, label: s }))}
          value={text("designCardStyle")}
          onChange={(v) => set("designCardStyle", v)}
          columns="grid-cols-2 lg:grid-cols-4"
        />
        <TextArea
          label="Dashboard priority"
          hint="What should the user see first on the main page?"
          value={text("designDashboardPriority")}
          onChange={(v) => set("designDashboardPriority", v)}
          maxLength={600}
          rows={2}
        />
        <TextArea
          label="Special design request (optional)"
          value={text("designSpecialRequest")}
          onChange={(v) => set("designSpecialRequest", v)}
          maxLength={600}
          rows={2}
        />
      </section>

      <PromptCard
        code="S1-E"
        title="Design Your UI"
        description="Sends your idea, full project plan and design preferences, and asks for a practical UI design specification. It updates as you change your preferences."
        prompt={promptE}
        tool="chatgpt"
        destination="Paste this into your ChatGPT conversation. Discuss and refine the design until you are happy with it."
        missingContext={promptE.includes(MISSING)}
      />

      <section aria-labelledby="final-ui" className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <h2 id="final-ui" className="text-lg font-bold">
          Part B · Final UI specification
        </h2>
        {!showFinal ? (
          <div>
            <p className="mb-3 text-navy-soft">When you have finished discussing the design with ChatGPT:</p>
            <button type="button" className={btn.secondary} onClick={() => setShowFinal(true)}>
              <WandIcon className="size-4" /> Structure Final UI Specification
            </button>
          </div>
        ) : (
          <>
            <PromptCard
              code="S1-F"
              title="Structure Final UI Specification"
              description="Asks ChatGPT for the final UI specification only — detailed enough for Codex to build without more questions."
              prompt={promptS1F()}
              tool="chatgpt"
              destination="Paste this into the same ChatGPT conversation where you discussed the UI."
            />
            <TextArea
              label="Your FINAL UI DESIGN SPECIFICATION"
              hint="Paste ChatGPT's complete answer, starting with “# UI DESIGN SPECIFICATION”."
              required
              value={text("uiSpec")}
              onChange={(v) => set("uiSpec", v)}
              maxLength={30000}
              rows={14}
            />
          </>
        )}
      </section>
    </>
  );
}

// 3 -------------------------------------------------------------------------
export function BuildFrontend() {
  const { data, list, set } = useStep();
  const prompt = promptS1G(data);
  const includes: [string, boolean][] = [
    ["Final idea", Boolean(val(data, "projectName") && val(data, "feature1"))],
    ["Project plan", val(data, "projectPlan").length > 80],
    ["UI design specification", val(data, "uiSpec").length > 80],
  ];
  return (
    <>
      <InfoCard title="This Codex prompt already includes">
        <ul className="flex flex-wrap gap-2">
          {includes.map(([label, ok]) => (
            <li
              key={label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${
                ok ? "border-green bg-green-soft" : "border-danger text-danger"
              }`}
            >
              {ok ? <CheckIcon className="size-4" /> : "✕"} {label}
              {!ok && " (missing)"}
            </li>
          ))}
        </ul>
      </InfoCard>
      <HowTo
        steps={[
          <>Open your project repository in Codex.</>,
          <>
            Press <strong>Copy to Codex</strong> and paste the prompt as one task.
          </>,
          <>Wait for Codex to finish, then run the app and click through every page.</>,
          <>If something is broken, ask Codex to fix that one problem. Then tick the checklist below.</>,
        ]}
      />
      <PromptCard
        code="S1-G"
        title="Build the Frontend"
        description="Builds every planned page with mock data, working navigation and your UI design — without any backend yet."
        prompt={prompt}
        tool="codex"
        destination="Paste this into Codex, inside your project repository."
        missingContext={prompt.includes(MISSING)}
      />
      <Checklist
        legend="Frontend checklist"
        description="Tick each item once you have checked it in your running app."
        items={CHECKLISTS.frontend}
        value={list("frontendChecklist")}
        onChange={(v) => set("frontendChecklist", v)}
      />
    </>
  );
}
