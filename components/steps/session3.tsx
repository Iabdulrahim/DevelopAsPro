"use client";

import Link from "next/link";
import { CHECKLISTS } from "@/lib/course";
import { MISSING } from "@/lib/prompts/common";
import { promptS3A, promptS3B } from "@/lib/prompts/session3";
import { val } from "@/lib/project-data";
import { isValidProjectUrl, normaliseProjectUrl } from "@/lib/validation";
import { Checklist } from "../Checklist";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { ArrowRightIcon, CheckIcon, ExternalIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { btn } from "../ui";
import { useStep } from "./StepContext";

// 1 -------------------------------------------------------------------------
export function SelfTest() {
  const { list, set, text } = useStep();
  const passed = list("selfTest").length;
  const total = CHECKLISTS.selfTest.length;
  return (
    <>
      <InfoCard tone="sage">
        <p>
          <strong>BREAK IT → FIX IT → IMPROVE IT → DEPLOY IT.</strong> Open your running app and really try to break it:
          empty forms, refreshing, long text, a small window. Tick every check that <strong>passes</strong>.
        </p>
      </InfoCard>
      <Checklist legend="Self-test checklist" items={CHECKLISTS.selfTest} value={list("selfTest")} onChange={(v) => set("selfTest", v)} />
      <TextArea
        label="What failed or felt wrong?"
        hint={
          passed < total
            ? `${total - passed} check${total - passed === 1 ? "" : "s"} not passing yet — write a short note for each one.`
            : "Everything passed. Add any small issues you noticed (optional)."
        }
        required={passed < total}
        value={text("selfTestNotes")}
        onChange={(v) => set("selfTestNotes", v)}
        maxLength={2000}
        rows={4}
      />
    </>
  );
}

// 2 -------------------------------------------------------------------------
export function PeerTest() {
  const { text, set } = useStep();
  return (
    <>
      <HowTo
        title="How to peer test"
        steps={[
          <>Swap laptops with a classmate for about 5 minutes.</>,
          <>They try every page and all three main features — without your help.</>,
          <>Ask them for ONE bug, ONE confusing thing and ONE improvement. Keep each answer short.</>,
        ]}
      />
      <section className="space-y-4 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextArea
          label="BUG — What did not work correctly?"
          required
          value={text("peerBug")}
          onChange={(v) => set("peerBug", v)}
          maxLength={300}
          rows={2}
          placeholder="e.g. Adding a goal with no amount shows a blank card."
        />
        <TextArea
          label="CONFUSING — What was unclear or difficult to understand?"
          required
          value={text("peerConfusing")}
          onChange={(v) => set("peerConfusing", v)}
          maxLength={300}
          rows={2}
          placeholder="e.g. It wasn't clear which button saves the budget."
        />
        <TextArea
          label="IMPROVEMENT — Suggest one useful improvement."
          required
          value={text("peerImprovement")}
          onChange={(v) => set("peerImprovement", v)}
          maxLength={300}
          rows={2}
          placeholder="e.g. Show a progress bar for each saving goal."
        />
      </section>
    </>
  );
}

// 3 -------------------------------------------------------------------------
export function Fix() {
  const { data, list, set } = useStep();
  const prompt = promptS3A(data);
  const feedback: [string, string][] = [
    ["Bug", val(data, "peerBug")],
    ["Confusing", val(data, "peerConfusing")],
    ["Improvement", val(data, "peerImprovement")],
  ];
  return (
    <>
      <InfoCard title="Your peer feedback">
        <dl className="grid gap-3 md:grid-cols-3">
          {feedback.map(([label, value], i) => (
            <div key={label} className="min-w-0 rounded-control bg-sage-soft p-3">
              <dt className="text-xs font-bold uppercase tracking-wide text-navy-muted">
                Priority {i + 1} · {label}
              </dt>
              <dd className="mt-1 break-words text-sm">{value || <em>Not saved yet</em>}</dd>
            </div>
          ))}
        </dl>
        <Link href="/session/3/peer-test" className="mt-3 inline-block text-sm font-semibold text-blue hover:underline">
          Edit feedback
        </Link>
      </InfoCard>
      <PromptCard
        code="S3-A"
        title="Fix Peer-Testing Feedback"
        description="Codex fixes the bug first, then the confusing UX, and only adds the improvement if it is small and safe."
        prompt={prompt}
        tool="codex"
        destination="Paste this into Codex, inside your project repository."
        missingContext={prompt.includes(MISSING)}
      />
      <Checklist legend="Fixes checklist" items={CHECKLISTS.fix} value={list("fixChecklist")} onChange={(v) => set("fixChecklist", v)} />
    </>
  );
}

// 4 -------------------------------------------------------------------------
export function FinalImprovement() {
  const { data, text, set } = useStep();
  const status = text("finalImprovementStatus");
  const hasIdea = Boolean(text("finalImprovement").trim());
  return (
    <>
      <InfoCard tone="sage">
        <p>
          This step is <strong>optional</strong>. Only choose something small that can&apos;t break your working app — or skip
          it and go straight to launch.
        </p>
      </InfoCard>
      <TextArea
        label="Your ONE final improvement"
        hint="Describe it in one or two sentences."
        value={text("finalImprovement")}
        onChange={(v) => {
          set("finalImprovement", v);
          if (status === "skipped" && v.trim()) set("finalImprovementStatus", "planned");
        }}
        maxLength={800}
        rows={3}
        placeholder="e.g. Show a friendly message when the user has no transactions yet."
      />
      {hasIdea && status !== "skipped" && (
        <PromptCard
          code="S3-B"
          title="Final Improvement"
          description="Codex implements your improvement only if it is small and safe, otherwise it suggests a safer alternative."
          prompt={promptS3B(data)}
          tool="codex"
          destination="Paste this into Codex, inside your project repository."
        />
      )}
      <ChoiceGroup
        label="Status"
        options={[
          { value: "planned", label: "Working on it", description: "I gave the prompt to Codex." },
          { value: "done", label: "Done", description: "Implemented and tested." },
          { value: "skipped", label: "Skip this step", description: "No final improvement — my app is ready." },
        ]}
        value={status}
        onChange={(v) => set("finalImprovementStatus", v)}
      />
    </>
  );
}

// 5 -------------------------------------------------------------------------
export function Launch() {
  const { text, list, set } = useStep();
  const raw = text("vercelUrl");
  const url = normaliseProjectUrl(raw);
  const valid = isValidProjectUrl(url);
  return (
    <>
      <InfoCard title="GitHub → Vercel → Live URL">
        <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold" aria-label="Deployment path">
          {["GitHub", "Vercel", "Live URL"].map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="rounded-control bg-navy px-3 py-1.5 text-white">{s}</span>
              {i < 2 && <ArrowRightIcon className="size-4 text-orange-deep" />}
            </li>
          ))}
        </ol>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          <li>
            Push your project to GitHub (
            <a href="https://github.com/new" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue hover:underline">
              create a repository
            </a>
            ). Make sure <code>.env.local</code> is <strong>not</strong> pushed.
          </li>
          <li>
            On{" "}
            <a href="https://vercel.com/new" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue hover:underline">
              vercel.com/new
            </a>{" "}
            import the repository (framework: Next.js).
          </li>
          <li>
            Add <code>DATABASE_URL</code> in the Vercel project → Settings → Environment Variables, then redeploy.
          </li>
          <li>Open the live URL and test your main features online.</li>
        </ul>
      </InfoCard>
      <Checklist legend="Deployment checklist" items={CHECKLISTS.deploy} value={list("deployChecklist")} onChange={(v) => set("deployChecklist", v)} />

      <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-card sm:p-5">
        <TextField
          label="Final Vercel URL"
          hint="Copy it from your Vercel dashboard, for example https://my-banking-app.vercel.app"
          required
          type="url"
          inputMode="url"
          value={raw}
          onChange={(v) => set("vercelUrl", v)}
          maxLength={300}
          placeholder="https://your-project.vercel.app"
          error={raw.trim() && !valid ? "This doesn't look like a complete web address. It should look like https://your-project.vercel.app" : undefined}
        />
        {valid && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <CheckIcon className="size-4" /> Valid URL
            </p>
            <a href={url} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
              Open my live app <ExternalIcon className="size-4" />
            </a>
          </div>
        )}
      </section>

      <Checklist legend="Final launch checklist" items={CHECKLISTS.launch} value={list("launchChecklist")} onChange={(v) => set("launchChecklist", v)} />
    </>
  );
}
