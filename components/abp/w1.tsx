"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { abpText, getDesigns, getPages, getTheme, type AbpData } from "@/lib/abp/data";
import { designImageUrl, designStatus } from "@/lib/abp/designs";
import { describeIdeaIssue, emptyIdea, IDEA_LIMITS, importIdea, type AbpIdea } from "@/lib/abp/idea";
import {
  AUDIENCE_PRESETS,
  CATEGORY_IDS,
  CUSTOM_IDEA,
  CUSTOM_PALETTE,
  FONT_PREVIEW,
  FONT_STYLES,
  ideasFor,
  isCategoryId,
  LAYOUT_DEFAULT_COMPONENTS,
  LAYOUTS,
  PALETTE_IDS,
  PALETTES,
  RADIUS_PX,
  RADIUS_STYLES,
  THEME_MODES,
  UI_COMPONENTS,
  VISUAL_STYLES,
  type LayoutId,
  type UiComponentId,
} from "@/lib/abp/options";
import { describePageIssue, emptyPage, importPages, newPageId, PAGE_LIMITS, type AbpPage, type AbpPageLayout, type AbpPageLayouts, type AbpPagePlan } from "@/lib/abp/pages";
import { contrastRatio, defaultTheme, HEX, type AbpTheme } from "@/lib/abp/theme";
import { stepHrefById } from "@/lib/courses";
import { ChoiceGroup, TextArea, TextField } from "../FormField";
import { AddButton, Item, ListField, moveAt, removeAt, replaceAt } from "../FormBlocks";
import { useI18n } from "../I18nProvider";
import { AlertIcon, ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, CheckIcon } from "../icons";
import { HowTo, InfoCard } from "../InfoCard";
import { PromptCard } from "../PromptCard";
import { Rich } from "../Rich";
import { btn, card, input } from "../ui";
import { useAbpStep } from "../steps/StepContext";
import { AbpSummaryCard } from "./AbpSummaryCard";
import { DesignUploader } from "./DesignUploader";
import { LayoutPreview, ThemePreview } from "./previews";
import { DesignChangeNotice, DesignStatusBadge, EditLink, JsonImport } from "./shared";

/** Accessible radio "cards" with custom content (used where a picture explains the option). */
function CardRadio<T extends string>({
  legend,
  hint,
  options,
  value,
  onChange,
  columns = "grid-cols-2 sm:grid-cols-3",
}: {
  legend: string;
  hint?: string;
  options: { value: T; label: string; description?: string; visual?: React.ReactNode }[];
  value: string;
  onChange: (v: T) => void;
  columns?: string;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-navy">{legend}</legend>
      {hint && <p className="mb-2 text-sm text-navy-soft">{hint}</p>}
      <div className={`grid gap-2 ${columns}`}>
        {options.map((o) => {
          const checked = value === o.value;
          return (
            <label
              key={o.value}
              className={`relative flex cursor-pointer flex-col gap-2 rounded-control border-2 bg-white p-2.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue ${
                checked ? "border-orange bg-orange-soft" : "border-line hover:border-navy/30"
              }`}
            >
              <input type="radio" name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)} className="sr-only" />
              {o.visual}
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span aria-hidden="true" className={`flex size-4 shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-navy" : "border-navy/40"}`}>
                  {checked && <span className="size-2 rounded-full bg-navy" />}
                </span>
                {o.label}
              </span>
              {o.description && <span className="ps-6 text-xs text-navy-soft">{o.description}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

// 1.1 -----------------------------------------------------------------------
export function ChooseIdea() {
  const { m } = useI18n();
  const { text, set, setMany } = useAbpStep();
  const t = m.abp.choose;
  const category = text("ideaCategory");
  const choice = text("ideaChoice");
  const users = text("ideaUsers");

  const categories = CATEGORY_IDS.map((id) => ({ value: id, label: m.abp.categories[id].title, description: m.abp.categories[id].description }));
  const ideas = [
    ...ideasFor(category).map((id) => ({ value: id, label: m.abp.ideas[id].title, description: m.abp.ideas[id].description })),
    { value: CUSTOM_IDEA, label: m.abp.customIdea.title, description: m.abp.customIdea.description },
  ];

  const userParts = users
    .split(/\s*[,،]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  /** First click adds the audience to the text; a second click removes it again. */
  function toggleAudience(label: string) {
    const next = userParts.includes(label) ? userParts.filter((p) => p !== label) : [...userParts, label];
    set("ideaUsers", next.join(m.abp.choose.usersSeparator));
  }

  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <ChoiceGroup
        label={t.categoryLabel}
        required
        options={categories}
        value={category}
        onChange={(v) => setMany({ ideaCategory: v, ideaChoice: choice === CUSTOM_IDEA ? choice : "" })}
        columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      />
      <section className={`${card} space-y-4 p-4 sm:p-5`}>
        {isCategoryId(category) ? (
          <ChoiceGroup label={t.ideaLabel} hint={t.ideaHint} required options={ideas} value={choice} onChange={(v) => set("ideaChoice", v)} columns="sm:grid-cols-2" />
        ) : (
          <p className="text-sm text-navy-soft">
            <span className="block text-sm font-bold text-navy">{t.ideaLabel}</span>
            {t.pickCategoryFirst}
          </p>
        )}
        {choice === CUSTOM_IDEA && (
          <TextArea label={t.customLabel} required value={text("ideaCustom")} onChange={(v) => set("ideaCustom", v)} maxLength={600} rows={2} placeholder={t.customPlaceholder} />
        )}
        <TextArea label={t.problemLabel} hint={t.problemHint} value={text("ideaProblem")} onChange={(v) => set("ideaProblem", v)} maxLength={600} rows={2} placeholder={t.problemPlaceholder} />
        <div>
          <TextField label={t.usersLabel} hint={t.usersHint} required value={users} onChange={(v) => set("ideaUsers", v)} maxLength={400} placeholder={t.usersPlaceholder} />
          <ul className="mt-2 flex flex-wrap gap-2">
            {AUDIENCE_PRESETS.map((a) => {
              const label = m.abp.audiences[a];
              const on = userParts.includes(label);
              return (
                <li key={a}>
                  <button
                    type="button"
                    onClick={() => toggleAudience(label)}
                    aria-pressed={on}
                    className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 py-1 text-sm font-semibold ${on ? "border-navy bg-navy text-white" : "border-line bg-white hover:bg-sage-soft"}`}
                  >
                    {on && <CheckIcon className="size-3.5" />}
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <InfoCard tone="orange">
        <p>
          <Rich text={t.tip} />
        </p>
      </InfoCard>
    </>
  );
}

// 1.2 -----------------------------------------------------------------------
export function RefineIdea() {
  const { m, abp } = useI18n();
  const { data, values, set } = useAbpStep();
  const t = m.abp.idea;
  const idea = values.idea && typeof values.idea === "object" ? (values.idea as AbpIdea) : null;
  const category = abpText(data, "ideaCategory");
  const choice = abpText(data, "ideaChoice");
  const chosen =
    choice === CUSTOM_IDEA ? abpText(data, "ideaCustom") : choice && choice in m.abp.ideas ? m.abp.ideas[choice as keyof typeof m.abp.ideas].title : "";

  return (
    <>
      <InfoCard title={t.chosenTitle}>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {(
            [
              [t.category, isCategoryId(category) ? m.abp.categories[category].title : ""],
              [t.idea, chosen],
              [t.problem, abpText(data, "ideaProblem")],
              [t.users, abpText(data, "ideaUsers")],
            ] as [string, string][]
          ).map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="font-bold">{label}</dt>
              <dd dir="auto" className="break-words text-start">
                {value || <em className="text-navy-muted">{m.common.notSavedYet}</em>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-2">
          <EditLink stepId="abp-idea-choose" label={t.change} />
        </div>
      </InfoCard>
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard code="ABP-1A" title={t.promptATitle} description={t.promptADescription} prompt={abp.A1A(data)} tool="chatgpt" destination={m.abp.destinations.newChat} />
      <PromptCard code="ABP-1B" title={t.promptBTitle} description={t.promptBDescription} prompt={abp.A1B()} tool="chatgpt" destination={m.abp.destinations.sameChat} />
      <JsonImport
        title={t.importTitle}
        intro={t.importIntro}
        hasValue={Boolean(idea?.appName || idea?.problem)}
        run={importIdea}
        describe={(issue) => describeIdeaIssue(issue, m)}
        summary={(v) => t.importedSummary(v.appName, v.mainFeatures.length)}
        onImport={(v) => set("idea", { ...v, mainFeatures: [...v.mainFeatures, "", ""].slice(0, 3) })}
      />
      <section aria-labelledby="idea-form" className={`${card} space-y-4 p-4 sm:p-5`}>
        <div>
          <h2 id="idea-form" className="text-lg font-bold">
            {t.formTitle}
          </h2>
          <p className="mt-1 text-sm text-navy-soft">{idea ? t.formIntro : t.emptyIntro}</p>
        </div>
        {idea ? (
          <IdeaForm idea={idea} onChange={(next) => set("idea", next)} />
        ) : (
          <button type="button" className={btn.ghost} onClick={() => set("idea", emptyIdea())}>
            {m.abp.import.fillManually}
          </button>
        )}
      </section>
    </>
  );
}

function IdeaForm({ idea, onChange }: { idea: AbpIdea; onChange: (idea: AbpIdea) => void }) {
  const { m } = useI18n();
  const f = m.abp.idea.fields;
  const patch = (p: Partial<AbpIdea>) => onChange({ ...idea, ...p });
  const features = [0, 1, 2].map((i) => idea.mainFeatures[i] ?? "");
  return (
    <div className="space-y-4">
      <TextField label={f.appName} required value={idea.appName} onChange={(appName) => patch({ appName })} maxLength={IDEA_LIMITS.name} />
      <TextArea label={f.problem} required value={idea.problem} onChange={(problem) => patch({ problem })} maxLength={IDEA_LIMITS.text} rows={2} />
      <TextArea label={f.targetUsers} required value={idea.targetUsers} onChange={(targetUsers) => patch({ targetUsers })} maxLength={IDEA_LIMITS.text} rows={2} />
      <TextArea label={f.solution} required value={idea.solution} onChange={(solution) => patch({ solution })} maxLength={IDEA_LIMITS.text} rows={2} />
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-navy">{f.mainFeatures}</legend>
        <p className="text-sm text-navy-soft">{m.abp.idea.featureHint}</p>
        {features.map((value, i) => (
          <TextField
            key={i}
            label={m.abp.idea.feature(i + 1)}
            required={i === 0}
            value={value}
            onChange={(v) => patch({ mainFeatures: replaceAt(features, i, v) })}
            maxLength={IDEA_LIMITS.feature}
          />
        ))}
      </fieldset>
      <TextArea label={f.whyUseful} required value={idea.whyUseful} onChange={(whyUseful) => patch({ whyUseful })} maxLength={IDEA_LIMITS.text} rows={2} />
    </div>
  );
}

// 1.3 -----------------------------------------------------------------------
export function PlanPages() {
  const { m, abp } = useI18n();
  const { data, values, set } = useAbpStep();
  const t = m.abp.pages;
  const plan = values.pagePlan && typeof values.pagePlan === "object" ? (values.pagePlan as AbpPagePlan) : null;
  const pages = plan?.pages ?? [];
  const [formKey, setFormKey] = useState(0);
  const setPages = (next: AbpPage[]) => set("pagePlan", { pages: next });
  const ids = pages.map((p) => p.id);

  return (
    <>
      <AbpSummaryCard data={data} compact />
      <InfoCard tone="sage">
        <p>
          <Rich text={t.intro} />
        </p>
      </InfoCard>
      <DesignChangeNotice data={data} />
      <HowTo title={m.howTo} steps={t.howTo} />
      <PromptCard code="ABP-1C" title={t.promptCTitle} description={t.promptCDescription} prompt={abp.A1C(data)} tool="chatgpt" destination={m.abp.destinations.sameChat} />
      <PromptCard code="ABP-1D" title={t.promptDTitle} description={t.promptDDescription} prompt={abp.A1D()} tool="chatgpt" destination={m.abp.destinations.sameChat} />
      <JsonImport
        title={t.importTitle}
        intro={t.importIntro}
        hasValue={pages.length > 0}
        run={(raw) => importPages(raw, pages)}
        describe={(issue) => describePageIssue(issue, m)}
        summary={(v) => t.imported(v.pages.length)}
        onImport={(v) => {
          setPages(v.pages);
          setFormKey((k) => k + 1);
        }}
      />
      <section aria-labelledby="pages-form" className={`${card} space-y-4 p-4 sm:p-5`}>
        <div>
          <h2 id="pages-form" className="text-lg font-bold">
            {t.formTitle}
          </h2>
          {!pages.length && <p className="mt-1 text-sm text-navy-soft">{t.emptyIntro}</p>}
        </div>
        <div key={formKey} className="space-y-3">
          {pages.map((p, i) => {
            const setPage = (patch: Partial<AbpPage>) => setPages(replaceAt(pages, i, { ...p, ...patch }));
            return (
              <Item
                key={p.id}
                title={<bdi>{p.name ? `${t.pageN(i + 1)} · ${p.name}` : t.pageN(i + 1)}</bdi>}
                onRemove={() => setPages(removeAt(pages, i))}
                removeLabel={t.removePage}
                actions={
                  <>
                    <button type="button" className={`${btn.ghost} min-h-9 px-2.5 py-1.5`} onClick={() => setPages(moveAt(pages, i, -1))} disabled={i === 0} aria-label={`${t.moveUp}: ${t.pageN(i + 1)}`}>
                      <ArrowUpIcon className="size-4" />
                    </button>
                    <button
                      type="button"
                      className={`${btn.ghost} min-h-9 px-2.5 py-1.5`}
                      onClick={() => setPages(moveAt(pages, i, 1))}
                      disabled={i === pages.length - 1}
                      aria-label={`${t.moveDown}: ${t.pageN(i + 1)}`}
                    >
                      <ArrowDownIcon className="size-4" />
                    </button>
                  </>
                }
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label={t.pageName} required value={p.name} onChange={(name) => setPage({ name })} maxLength={PAGE_LIMITS.name} />
                  <TextArea label={t.purpose} required value={p.purpose} onChange={(purpose) => setPage({ purpose })} rows={2} maxLength={PAGE_LIMITS.text} />
                  <ListField label={t.importantContent} value={p.importantContent} onChange={(importantContent) => setPage({ importantContent })} />
                  <ListField label={t.features} value={p.features} onChange={(features) => setPage({ features })} />
                  <ListField label={t.userActions} value={p.userActions} onChange={(userActions) => setPage({ userActions })} />
                </div>
              </Item>
            );
          })}
        </div>
        {pages.length < PAGE_LIMITS.max ? <AddButton label={t.addPage} onClick={() => setPages([...pages, emptyPage(newPageId(ids))])} /> : <p className="text-sm text-navy-soft">{t.max}</p>}
      </section>
    </>
  );
}

// 1.4 -----------------------------------------------------------------------
const emptyLayout = (): AbpPageLayout => ({ layout: "", components: [], notes: "" });

export function LayoutBuilder() {
  const { m } = useI18n();
  const { data, values, set } = useAbpStep();
  const t = m.abp.layoutStep;
  const pages = getPages(data);
  const layouts = (values.pageLayouts && typeof values.pageLayouts === "object" ? values.pageLayouts : {}) as AbpPageLayouts;
  const theme = getTheme(data);

  if (!pages.length)
    return (
      <InfoCard tone="orange">
        <p>{t.noPages}</p>
      </InfoCard>
    );

  const update = (pageId: string, patch: Partial<AbpPageLayout>) => set("pageLayouts", { ...layouts, [pageId]: { ...emptyLayout(), ...layouts[pageId], ...patch } });

  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
      </InfoCard>
      <DesignChangeNotice data={data} />
      {pages.map((page, i) => {
        const l = { ...emptyLayout(), ...layouts[page.id] };
        const toggle = (c: UiComponentId, on: boolean) => update(page.id, { components: on ? [...new Set([...l.components, c])] : l.components.filter((x) => x !== c) });
        return (
          <section key={page.id} aria-labelledby={`layout-${page.id}`} className={`${card} space-y-5 p-4 sm:p-5`}>
            <h2 id={`layout-${page.id}`} className="text-lg font-bold">
              <bdi>
                {m.abp.pages.pageN(i + 1)} · {page.name}
              </bdi>
            </h2>
            <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
              <div className="space-y-5">
                <CardRadio<LayoutId>
                  legend={t.layoutLabel}
                  options={LAYOUTS.map((id) => ({
                    value: id,
                    label: m.abp.layouts[id].title,
                    description: m.abp.layouts[id].description,
                    visual: <LayoutPreview layout={id} components={LAYOUT_DEFAULT_COMPONENTS[id]} />,
                  }))}
                  value={l.layout}
                  onChange={(layout) => update(page.id, { layout, components: l.components.length ? l.components : LAYOUT_DEFAULT_COMPONENTS[layout] })}
                />
                <fieldset>
                  <legend className="mb-1.5 text-sm font-bold text-navy">
                    {t.componentsLabel} <span className="font-normal text-navy-soft">({t.selected(l.components.length)})</span>
                  </legend>
                  <p className="mb-2 text-sm text-navy-soft">{t.componentsHint}</p>
                  <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {UI_COMPONENTS.map((c) => {
                      const on = l.components.includes(c);
                      return (
                        <label
                          key={c}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-control border px-3 py-2 has-focus-visible:outline-3 has-focus-visible:outline-blue ${on ? "border-green bg-green-soft" : "border-line bg-white hover:bg-sage-soft"}`}
                        >
                          <input type="checkbox" className="peer sr-only" checked={on} onChange={(e) => toggle(c, e.target.checked)} />
                          <span aria-hidden="true" className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border-2 ${on ? "border-navy bg-navy text-white" : "border-navy/40 bg-white"}`}>
                            {on && <CheckIcon className="size-3.5" />}
                          </span>
                          <span>
                            <span className="block text-sm font-semibold">{m.abp.components[c].title}</span>
                            <span className="block text-xs text-navy-soft">{m.abp.components[c].description}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <TextArea label={t.notesLabel} value={l.notes} onChange={(notes) => update(page.id, { notes })} maxLength={400} rows={2} placeholder={t.notesPlaceholder} />
              </div>
              <div className="lg:sticky lg:top-4 lg:self-start">
                <p className="mb-1.5 text-sm font-bold">{t.preview}</p>
                <LayoutPreview layout={l.layout} components={l.components} theme={theme} title={page.name} large />
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

// 1.5 -----------------------------------------------------------------------
export function CustomizeDesign() {
  const { m } = useI18n();
  const { data, values, set } = useAbpStep();
  const t = m.abp.theme;
  const saved = values.appTheme && typeof values.appTheme === "object" ? (values.appTheme as AbpTheme) : null;
  const theme = saved ?? defaultTheme();
  const filled = useRef(false);

  // Start from a friendly palette so the preview works right away (saved as soon as it is set).
  useEffect(() => {
    if (filled.current || saved) return;
    filled.current = true;
    set("appTheme", defaultTheme());
  }, [saved, set]);

  const patch = (p: Partial<AbpTheme>) => set("appTheme", { ...theme, ...p });
  const pages = getPages(data);
  const layout = pages[0] ? (data.pageLayouts ?? {})[pages[0].id] : undefined;
  const appName = data.idea?.appName || m.abp.presentation.defaultAppName;
  const lowContrast = HEX.test(theme.primary) && HEX.test(theme.background) && contrastRatio(theme.primary, theme.background) < 2;

  const color = (key: "primary" | "secondary" | "background", label: string) => (
    <div>
      <label htmlFor={`color-${key}`} className="mb-1.5 block text-sm font-bold">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={HEX.test(theme[key]) ? theme[key] : "#000000"}
          onChange={(e) => patch({ [key]: e.target.value.toUpperCase(), paletteId: CUSTOM_PALETTE })}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-control border border-line bg-white p-1"
        />
        <input
          id={`color-${key}`}
          dir="ltr"
          className={`${input} font-mono uppercase`}
          value={theme[key]}
          maxLength={7}
          onChange={(e) => patch({ [key]: e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`, paletteId: CUSTOM_PALETTE })}
          aria-invalid={HEX.test(theme[key]) ? undefined : true}
        />
      </div>
    </div>
  );

  return (
    <>
      <InfoCard tone="sage">
        <p>
          <Rich text={t.intro} />
        </p>
      </InfoCard>
      <DesignChangeNotice data={data} />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className={`${card} space-y-6 p-4 sm:p-5`}>
          <CardRadio
            legend={t.paletteLabel}
            options={[...PALETTE_IDS, CUSTOM_PALETTE].map((id) => {
              const p = id === CUSTOM_PALETTE ? { primary: theme.primary, secondary: theme.secondary, background: theme.background } : PALETTES[id as keyof typeof PALETTES];
              return {
                value: id,
                label: m.abp.palettes[id] ?? id,
                visual: (
                  <span className="flex h-8 overflow-hidden rounded-control border border-line" aria-hidden="true">
                    <span className="flex-1" style={{ background: p.primary }} />
                    <span className="flex-1" style={{ background: p.secondary }} />
                    <span className="flex-1" style={{ background: p.background }} />
                  </span>
                ),
              };
            })}
            value={theme.paletteId}
            onChange={(id) => {
              if (id === CUSTOM_PALETTE) return patch({ paletteId: CUSTOM_PALETTE });
              const p = PALETTES[id as keyof typeof PALETTES];
              patch({ paletteId: id, primary: p.primary, secondary: p.secondary, background: p.background, mode: p.mode });
            }}
            columns="grid-cols-2 sm:grid-cols-3"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            {color("primary", t.primary)}
            {color("secondary", t.secondary)}
            {color("background", t.background)}
          </div>
          <p className="-mt-3 text-xs text-navy-soft">{t.colorHint}</p>
          {lowContrast && (
            <p role="status" className="flex items-start gap-2 rounded-control border-2 border-orange bg-orange-soft p-3 text-sm">
              <AlertIcon className="mt-0.5 size-4 shrink-0" /> {t.contrastWarning}
            </p>
          )}
          <ChoiceGroup
            label={t.modeLabel}
            options={THEME_MODES.map((v) => ({ value: v, label: m.abp.modes[v] }))}
            value={theme.mode}
            onChange={(v) => {
              const mode = v as AbpTheme["mode"];
              const darkBg = contrastRatio(theme.background, "#000000") < contrastRatio(theme.background, "#FFFFFF");
              const background = mode === "dark" && !darkBg ? "#0F172A" : mode === "light" && darkBg ? "#FFFFFF" : theme.background;
              patch({ mode, background, paletteId: background === theme.background ? theme.paletteId : CUSTOM_PALETTE });
            }}
            columns="grid-cols-2"
          />
          <CardRadio
            legend={t.fontLabel}
            options={FONT_STYLES.map((id) => ({
              value: id,
              label: m.abp.fonts[id].title,
              description: m.abp.fonts[id].description,
              visual: (
                <span className="block truncate text-lg" style={{ fontFamily: FONT_PREVIEW[id] }} dir="ltr" aria-hidden="true">
                  {t.sample}
                </span>
              ),
            }))}
            value={theme.font}
            onChange={(font) => patch({ font })}
          />
          <CardRadio
            legend={t.radiusLabel}
            options={RADIUS_STYLES.map((id) => ({
              value: id,
              label: m.abp.radii[id].title,
              description: m.abp.radii[id].description,
              visual: <span aria-hidden="true" className="block h-9 border-2 border-navy/50 bg-sage-soft" style={{ borderRadius: RADIUS_PX[id] }} />,
            }))}
            value={theme.radius}
            onChange={(radius) => patch({ radius })}
            columns="grid-cols-2 sm:grid-cols-4"
          />
          <ChoiceGroup
            label={t.styleLabel}
            options={VISUAL_STYLES.map((id) => ({ value: id, label: m.abp.styles[id].title, description: m.abp.styles[id].description }))}
            value={theme.style}
            onChange={(v) => patch({ style: v as AbpTheme["style"] })}
            columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          />
        </section>
        <aside className="space-y-3 lg:sticky lg:top-4 lg:self-start">
          <p className="text-sm font-bold">{t.preview}</p>
          <ThemePreview theme={theme} appName={appName} labels={{ button: t.previewButton, card: t.previewCard, text: t.previewText, accent: t.previewSecondary }} />
          {layout?.layout && <LayoutPreview layout={layout.layout} components={layout.components} theme={theme} title={appName} large />}
        </aside>
      </div>
    </>
  );
}

// 1.6 -----------------------------------------------------------------------
export function DesignPrompts() {
  const { m, abp } = useI18n();
  const { data } = useAbpStep();
  const t = m.abp.designPrompts;
  const pages = getPages(data);
  if (!pages.length)
    return (
      <InfoCard tone="orange">
        <p>{t.noPages}</p>
      </InfoCard>
    );
  return (
    <>
      <HowTo title={m.howTo} steps={t.howTo} />
      {pages.map((p, i) => (
        <div key={p.id} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <DesignStatusBadge status={designStatus(data, p.id)} />
          </div>
          <PromptCard
            code={`ABP-1E-${i + 1}`}
            title={t.pageTitle(i + 1, p.name)}
            description={t.pageDescription(i + 1)}
            prompt={abp.A1E(data, i)}
            tool="image"
            destination={i === 0 ? m.abp.destinations.imageChat : `${t.attachHint(pages[0].name)} ${m.abp.destinations.imageChat}`}
          />
        </div>
      ))}
      <Link href={stepHrefById("abp-design-upload")} className={btn.secondary}>
        {t.goUpload} <ArrowRightIcon className="size-4" />
      </Link>
    </>
  );
}

// 1.7 -----------------------------------------------------------------------
export function UploadDesigns() {
  const { m, abp } = useI18n();
  const { data, text, set } = useAbpStep();
  const t = m.abp.upload;
  const pages = getPages(data);
  const designs = getDesigns(data);
  if (!pages.length)
    return (
      <InfoCard tone="orange">
        <p>{t.noPages}</p>
      </InfoCard>
    );
  const statuses = pages.map((p) => designStatus(data, p.id));
  const approved = pages.filter((_, i) => statuses[i] === "approved" || statuses[i] === "review");

  return (
    <>
      <InfoCard tone="sage">
        <p>{t.intro}</p>
        <p className="mt-1 text-sm text-navy-soft">{t.order}</p>
      </InfoCard>
      {pages.map((p, i) => (
        <DesignUploader
          key={p.id}
          page={p}
          index={i}
          meta={designs[p.id] ?? null}
          status={statuses[i]}
          locked={i > 0 && statuses[i - 1] !== "approved" && statuses[i - 1] !== "review"}
          prompt={abp.A1E(data, i)}
        />
      ))}
      <section className={`${card} p-4 sm:p-5`} aria-labelledby="gallery">
        <h2 id="gallery" className="mb-3 text-lg font-bold">
          {t.gallery}
        </h2>
        {approved.length ? (
          <ul className="grid gap-3 sm:grid-cols-3">
            {approved.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-control border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={designImageUrl(p.id, designs[p.id])} alt={t.preview(p.name)} className="aspect-[16/10] w-full bg-white object-cover object-top" />
                <p dir="auto" className="truncate p-2 text-start text-sm font-semibold">
                  {p.name}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-navy-soft">{t.galleryEmpty}</p>
        )}
      </section>
      <TextArea label={t.notesLabel} hint={t.notesHint} value={text("designNotes")} onChange={(v) => set("designNotes", v)} maxLength={1000} rows={2} />
    </>
  );
}

/** Data helper shared by later workshops: has the student approved every page design? */
export function allDesignsApproved(d: AbpData): boolean {
  const pages = getPages(d);
  return pages.length > 0 && pages.every((p) => ["approved", "review"].includes(designStatus(d, p.id)));
}
