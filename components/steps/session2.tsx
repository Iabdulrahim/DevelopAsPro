"use client";

import Link from "next/link";
import { CHECKLISTS } from "@/lib/course";
import { extractApis, extractTables, getSection, splitFeature } from "@/lib/parsers";
import { MISSING } from "@/lib/prompts/common";
import { featureSplit, promptS2A, promptS2B, promptS2C, promptS2D } from "@/lib/prompts/session2";
import { val } from "@/lib/project-data";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea } from "../FormField";
import { ArrowRightIcon, CheckIcon, ExternalIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { useStep } from "./StepContext";

function featureOptions(data: Parameters<typeof val>[0]) {
  return (["feature1", "feature2", "feature3"] as const).map((k, i) => {
    const f = splitFeature(val(data, k));
    return { value: String(i + 1), label: `Feature ${i + 1}: ${f.name || "(not saved)"}`, description: f.description || undefined };
  });
}

function PlanBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="min-w-0 rounded-control border border-line bg-cream p-3">
      <h3 className="mb-1.5 text-sm font-bold uppercase tracking-wide text-navy-muted">{title}</h3>
      {text ? (
        <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">{text}</pre>
      ) : (
        <p className="text-sm italic text-navy-muted">Not found in your saved plan.</p>
      )}
    </div>
  );
}

// 1 -------------------------------------------------------------------------
export function ReviewPlan() {
  const { data, text, set } = useStep();
  const plan = val(data, "projectPlan");
  const prompt = promptS2A(data);
  return (
    <>
      <InfoCard title="Your saved technical plan (from Session 1)">
        <div className="grid gap-3 lg:grid-cols-3">
          <PlanBlock title="Data needed" text={getSection(plan, /^data needed$/i) || val(data, "planData")} />
          <PlanBlock title="Database plan" text={getSection(plan, /^database plan$/i) || val(data, "planTables")} />
          <PlanBlock title="API plan" text={getSection(plan, /^api plan$/i) || val(data, "planApis")} />
        </div>
        <Link href="/session/1/project-plan" className="mt-3 inline-block text-sm font-semibold text-blue hover:underline">
          View or edit the full project plan
        </Link>
      </InfoCard>
      <HowTo
        steps={[
          <>Start a <strong>new ChatGPT conversation</strong> for the backend stage.</>,
          <>Paste the prompt below. It contains your project and full plan.</>,
          <>Discuss which tables and APIs are really needed and what can be simplified.</>,
          <>Keep this conversation — you will use it again in Step 2.</>,
        ]}
      />
      <PromptCard
        code="S2-A"
        title="Review the Technical Plan"
        description="Reviews ONLY the database and API parts of your plan using the course stack: Next.js Route Handlers + Neon PostgreSQL."
        prompt={prompt}
        tool="chatgpt"
        destination="Paste this into a NEW ChatGPT conversation for Session 2. Keep it for the next step."
        missingContext={prompt.includes(MISSING)}
      />
      <TextArea
        label="Notes: what did you decide to change? (optional)"
        hint="For example: “Merged the goals and savings tables into one.”"
        value={text("backendNotes")}
        onChange={(v) => set("backendNotes", v)}
        maxLength={5000}
        rows={3}
      />
    </>
  );
}

// 2 -------------------------------------------------------------------------
export function BackendPlan() {
  const { text, set } = useStep();
  const plan = text("backendPlan");
  const tables = extractTables(plan);
  const apis = extractApis(plan);
  return (
    <>
      <PromptCard
        code="S2-B"
        title="Structure Final Backend Plan"
        description="Asks ChatGPT for your FINAL BACKEND PLAN: tables, APIs, feature data flows and the implementation order."
        prompt={promptS2B()}
        tool="chatgpt"
        destination="Paste this into the same ChatGPT conversation you used in Step 1 of this session."
      />
      <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextArea
          label="Your FINAL BACKEND PLAN"
          hint="Paste ChatGPT's complete answer, starting with “# FINAL BACKEND PLAN”."
          required
          value={plan}
          onChange={(v) => set("backendPlan", v)}
          maxLength={30000}
          rows={16}
        />
        {plan.length > 80 && (
          <p role="status" className="flex flex-wrap gap-x-4 gap-y-1 rounded-control bg-sage-soft px-3 py-2 text-sm">
            <span className="font-bold">We found:</span>
            <span>
              <CheckIcon className="mr-1 inline size-4" />
              {tables.length} table{tables.length === 1 ? "" : "s"}
              {tables.length ? ` (${tables.join(", ")})` : ""}
            </span>
            <span>
              <CheckIcon className="mr-1 inline size-4" />
              {apis.length} API endpoint{apis.length === 1 ? "" : "s"}
            </span>
          </p>
        )}
      </section>
    </>
  );
}

// 3 -------------------------------------------------------------------------
export function ImplementBackend() {
  const { data, list, set } = useStep();
  const prompt = promptS2C(data);
  return (
    <>
      <HowTo
        title="Before you start: connect Neon"
        steps={[
          <>
            Create a free database at{" "}
            <a href="https://console.neon.tech/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-blue hover:underline">
              console.neon.tech <ExternalIcon className="size-3.5" />
            </a>
            .
          </>,
          <>
            Click <strong>Connect</strong> and copy the connection string (it starts with <code>postgresql://</code>).
          </>,
          <>
            In your project, create a file <code>.env.local</code> with <code>DATABASE_URL=&quot;…your connection string…&quot;</code>.
            Never put this value in your code or on GitHub.
          </>,
          <>
            Then press <strong>Copy to Codex</strong> and paste the prompt into Codex.
          </>,
        ]}
      />
      <PromptCard
        code="S2-C"
        title="Implement Database + APIs"
        description="Gives Codex your idea, project plan and backend plan. Codex must make ONE feature work end-to-end before the others."
        prompt={prompt}
        tool="codex"
        destination="Paste this into Codex, inside your project repository."
        missingContext={prompt.includes(MISSING)}
      />
      <Checklist
        legend="Backend checklist"
        items={CHECKLISTS.backendBuild}
        value={list("backendBuildChecklist")}
        onChange={(v) => set("backendBuildChecklist", v)}
      />
    </>
  );
}

// 4 -------------------------------------------------------------------------
const FLOW = ["Frontend", "API", "Database", "API response", "Frontend display"];

export function FirstFeature() {
  const { data, text, list, set } = useStep();
  return (
    <>
      <InfoCard title="The full-stack data flow">
        <ol className="flex flex-wrap items-center gap-2" aria-label="Data flow">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-control bg-navy px-3 py-1.5 text-sm font-semibold text-white">{f}</span>
              {i < FLOW.length - 1 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
      </InfoCard>
      <ChoiceGroup
        label="Which feature did you complete first?"
        required
        options={featureOptions(data)}
        value={text("firstFeature")}
        onChange={(v) => set("firstFeature", v)}
        columns="md:grid-cols-3"
      />
      <Checklist
        legend="End-to-end check"
        description="Test the feature in your running app and tick each part of the flow that works."
        items={CHECKLISTS.firstFeature}
        value={list("firstFeatureChecklist")}
        onChange={(v) => set("firstFeatureChecklist", v)}
      />
    </>
  );
}

// 5 -------------------------------------------------------------------------
export function RemainingFeatures() {
  const { data, list, set } = useStep();
  const prompt = promptS2D(data);
  const { completed } = featureSplit(data);
  const names = featureOptions(data).map((o) => o.label.replace(/^Feature \d: /, ""));
  const items = CHECKLISTS.session2.map((item) => {
    const m = item.id.match(/^f(\d)$/);
    return m ? { ...item, label: `${item.label} — ${names[Number(m[1]) - 1]}` } : item;
  });
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <strong>Working first feature:</strong> {completed}
        </p>
      </InfoCard>
      <PromptCard
        code="S2-D"
        title="Complete Remaining Features"
        description="Asks Codex to finish the other core features by reusing the database connection and API pattern that already works."
        prompt={prompt}
        tool="codex"
        destination="Paste this into Codex, inside your project repository."
        missingContext={prompt.includes(MISSING)}
      />
      <Checklist
        legend="End of Session 2 checklist"
        items={items}
        value={list("session2Checklist")}
        onChange={(v) => set("session2Checklist", v)}
      />
    </>
  );
}
