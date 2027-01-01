"use client";

import { ArrowLeft, ArrowRight, BookOpen, Briefcase, Check, Heart, Shapes } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { ModulesField, type SpaceModules } from "@/components/spaces/modules-field";
import { RelationshipTypesField } from "@/components/spaces/relationship-types-field";
import { TemplatePicker } from "@/components/templates/template-picker";
import { SubmitButton } from "@/components/submit-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateView } from "@/content/templates";
import { suggestTemplates, type TemplateGroup } from "@/content/templates/catalog";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createSpace, updateSpace } from "@/lib/actions/spaces";
import {
  AGREEMENT_CATEGORIES,
  SPACE_KINDS,
  initialActionState,
  type AgreementCategory,
  type RelationshipType,
  type SpaceKind,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type SpaceValues = {
  name: string;
  description: string | null;
  kind: SpaceKind;
  relationship_types: RelationshipType[];
  custom_relationship_types: string[];
  categories: AgreementCategory[];
  safeWordsEnabled: boolean;
  /** What the space keeps in what is off. */
  hiddenCounts: Partial<Record<AgreementCategory, number>>;
  hiddenSafeWords: number;
};

function SpaceFields({
  copy,
  categoryCopy,
  defaults,
}: {
  copy: Dictionary["spaces"];
  categoryCopy: Dictionary["agreements"]["categories"];
  defaults: SpaceValues;
}) {
  const nameId = useId();
  const descriptionId = useId();
  const [kind, setKind] = useState<SpaceKind>(defaults?.kind ?? SPACE_KINDS[0]);

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={nameId}>{copy.name}</Label>
        <Input
          id={nameId}
          name="name"
          required
          maxLength={120}
          defaultValue={defaults?.name}
          placeholder={copy.namePlaceholders[kind]}
          className="h-10"
        />
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{copy.kind}</legend>
        <div className="grid grid-cols-3 gap-2">
          {SPACE_KINDS.map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={value === kind}
                onChange={() => setKind(value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border text-sm transition-colors",
                  "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                  "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                )}
              >
                {copy.kinds[value]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <RelationshipTypesField
        kind={kind}
        defaults={
          defaults ? { types: defaults.relationship_types, custom: defaults.custom_relationship_types } : undefined
        }
        copy={copy.relationshipTypes}
      />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={descriptionId}>{copy.description}</Label>
        <Textarea
          id={descriptionId}
          name="description"
          maxLength={1000}
          rows={3}
          defaultValue={defaults?.description ?? ""}
          placeholder={copy.descriptionPlaceholder}
        />
      </div>

      <ModulesField
        copy={copy.modules}
        categoryCopy={categoryCopy}
        defaults={{ categories: defaults.categories, safeWords: defaults.safeWordsEnabled }}
        hidden={{ counts: defaults.hiddenCounts, safeWords: defaults.hiddenSafeWords }}
      />
    </>
  );
}

const KIND_ICON = { relationship: Heart, professional: Briefcase, other: Shapes } as const;
/** Guide section that fits each kind of space. */
const KIND_GUIDE = { relationship: "enm", professional: "professional", other: "agreements" } as const;

/**
 * New space in five steps (name and type → tags → categories → description →
 * optional template). Every step lives in the same form, so the last one sends
 * everything; steps that are out of view are only hidden.
 */
export function NewSpaceWizard({
  lang,
  copy,
  common,
  templates,
  templateGroups,
  templateCopy,
}: {
  lang: Locale;
  copy: Dictionary["spaces"];
  common: Dictionary["common"];
  templates: TemplateView[];
  templateGroups: Record<TemplateGroup, string>;
  templateCopy: { templates: Dictionary["templates"]; categories: Dictionary["agreements"]["categories"] };
}) {
  const t = copy.wizard;
  const tt = templateCopy.templates;
  const [templateCount, setTemplateCount] = useState(0);
  const [state, action] = useActionState(createSpace, initialActionState);
  useActionToast(state);

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);
  const [kind, setKind] = useState<SpaceKind>(SPACE_KINDS[0]);
  const [tags, setTags] = useState<{ types: RelationshipType[]; custom: string[] }>({ types: [], custom: [] });
  const [modules, setModules] = useState<SpaceModules>({ categories: [...AGREEMENT_CATEGORIES], safeWords: true });
  const nameId = useId();
  const nameErrorId = useId();
  const descriptionId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the step title when the step changes (not on the first render).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const last = t.steps.length - 1;
  const next = () => {
    if (step === 0 && !name.trim()) {
      setNameError(true);
      nameRef.current?.focus();
      return;
    }
    setStep((s) => Math.min(s + 1, last));
  };
  const tagLabels = [...tags.types.map((key) => copy.relationshipTypes.labels[key]), ...tags.custom];
  // Templates only offer agreements of the categories in use.
  const shownTemplates = templates
    .map((tpl) => ({ ...tpl, items: tpl.items.filter((item) => modules.categories.includes(item.category)) }))
    .filter((tpl) => tpl.items.length > 0);
  const suggested = suggestTemplates(kind, tags.types).filter((id) => shownTemplates.some((tpl) => tpl.id === id));
  const moduleLabels = [
    ...modules.categories.map((c) => templateCopy.categories[c].label),
    ...(modules.safeWords ? [copy.modules.safeWords] : []),
  ];

  return (
    <form
      action={action}
      onSubmit={(event) => {
        // Enter in an early step goes to the next one instead of creating the space.
        if (step < last) {
          event.preventDefault();
          next();
        }
      }}
      className="flex flex-col gap-6"
    >
      <input type="hidden" name="lang" value={lang} />

      <ol data-tour="wizardProgress" className="grid grid-cols-5 gap-2" aria-label={t.progress}>
        {t.steps.map((label, index) => {
          const done = index < step;
          const current = index === step;
          return (
            <li key={label} aria-current={current ? "step" : undefined} className="flex flex-col gap-1.5">
              <span className={cn("h-1.5 rounded-full transition-colors", index <= step ? "bg-primary" : "bg-muted")} />
              <span
                className={cn(
                  "flex items-center gap-1 text-xs max-sm:sr-only",
                  current ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {done && <Check className="size-3 text-primary" aria-hidden />}
                <span className="truncate">{label}</span>
              </span>
            </li>
          );
        })}
      </ol>

      <div>
        <p className="text-xs text-muted-foreground">
          {t.stepOf.replace("{n}", String(step + 1)).replace("{total}", String(t.steps.length))}
        </p>
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold outline-none">
          {t.titles[step]}
        </h2>
        <p className="text-sm text-muted-foreground">{t.hints[step]}</p>
      </div>

      {/* Step 1: name and type */}
      <div hidden={step !== 0} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={nameId}>{copy.name}</Label>
          <Input
            ref={nameRef}
            id={nameId}
            name="name"
            required
            maxLength={120}
            value={name}
            aria-invalid={nameError || undefined}
            aria-describedby={nameError ? nameErrorId : undefined}
            onChange={(event) => {
              setName(event.target.value);
              if (event.target.value.trim()) setNameError(false);
            }}
            placeholder={copy.namePlaceholders[kind]}
            className="h-10"
          />
          {nameError && (
            <p id={nameErrorId} className="text-xs text-destructive">
              {t.nameRequired}
            </p>
          )}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">{copy.kind}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {SPACE_KINDS.map((value) => {
              const Icon = KIND_ICON[value];
              return (
                <label key={value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="kind"
                    value={value}
                    checked={value === kind}
                    onChange={() => setKind(value)}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "flex h-full flex-col gap-1 rounded-xl border p-3 transition-colors",
                      "peer-checked:border-primary peer-checked:bg-primary/5",
                      "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <Icon className="size-4 text-primary" aria-hidden />
                      {copy.kinds[value]}
                    </span>
                    <span className="text-xs text-muted-foreground">{t.kindHints[value]}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <Link
          href={`/${lang}/guide#${KIND_GUIDE[kind]}`}
          target="_blank"
          className="mt-2 inline-flex items-center gap-1 py-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          <BookOpen className="size-3.5" aria-hidden />
          {t.guideHint}
        </Link>
      </div>

      {/* Step 2: tags (optional) */}
      <div hidden={step !== 1}>
        <RelationshipTypesField kind={kind} copy={copy.relationshipTypes} onChange={setTags} />
      </div>

      {/* Step 3: categories */}
      <div hidden={step !== 2}>
        <ModulesField
          copy={copy.modules}
          categoryCopy={templateCopy.categories}
          onChange={(value) => {
            setModules(value);
            // The template picker starts over with the new categories.
            setTemplateCount(0);
          }}
        />
      </div>

      {/* Step 4: description and summary */}
      <div hidden={step !== 3} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={descriptionId}>
            {copy.description} <span className="font-normal text-muted-foreground">({common.optional})</span>
          </Label>
          <Textarea
            id={descriptionId}
            name="description"
            maxLength={1000}
            rows={4}
            placeholder={copy.descriptionPlaceholder}
          />
        </div>

        <dl className="grid gap-2 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">{copy.name}</dt>
          <dd className="font-medium break-words">{name.trim()}</dd>
          <dt className="text-muted-foreground">{copy.kind}</dt>
          <dd>{copy.kinds[kind]}</dd>
          <dt className="text-muted-foreground">{t.tags}</dt>
          <dd className="flex flex-wrap gap-1">
            {tagLabels.length === 0 ? (
              <span className="text-muted-foreground">{t.noTags}</span>
            ) : (
              tagLabels.map((label) => (
                <span key={label} className="rounded-full border bg-card px-2 py-0.5 text-xs">
                  {label}
                </span>
              ))
            )}
          </dd>
          <dt className="text-muted-foreground">{t.modules}</dt>
          <dd className="flex flex-wrap gap-1">
            {moduleLabels.map((label) => (
              <span key={label} className="rounded-full border bg-card px-2 py-0.5 text-xs">
                {label}
              </span>
            ))}
          </dd>
        </dl>
      </div>

      {/* Step 5: template (optional) */}
      <div hidden={step !== 4}>
        <TemplatePicker
          key={modules.categories.join()}
          templates={shownTemplates}
          groups={templateGroups}
          suggested={suggested}
          noneHint={tt.noneHint}
          onCountChange={setTemplateCount}
          copy={templateCopy}
        />
      </div>

      <div className="flex items-center justify-between gap-2 border-t pt-4">
        {step === 0 ? (
          <Link href={`/${lang}/spaces`} className={buttonVariants({ variant: "ghost" })}>
            {common.cancel}
          </Link>
        ) : (
          <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(s - 1, 0))}>
            <ArrowLeft aria-hidden />
            {t.back}
          </Button>
        )}
        {step < last ? (
          <Button type="button" onClick={next}>
            {step === 1 && tagLabels.length === 0 ? t.skip : t.next}
            <ArrowRight aria-hidden />
          </Button>
        ) : (
          <SubmitButton>
            {templateCount === 0
              ? copy.createButton
              : templateCount === 1
                ? tt.createWithOne
                : tt.createWith.replace("{n}", String(templateCount))}
          </SubmitButton>
        )}
      </div>
    </form>
  );
}

export function EditSpaceForm({
  lang,
  spaceId,
  defaults,
  copy,
  categoryCopy,
  common,
  onDone,
}: {
  lang: Locale;
  spaceId: string;
  defaults: SpaceValues;
  copy: Dictionary["spaces"];
  categoryCopy: Dictionary["agreements"]["categories"];
  common: Dictionary["common"];
  onDone: () => void;
}) {
  const [state, action] = useActionState(updateSpace, initialActionState);
  useActionToast(state, onDone);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <SpaceFields copy={copy} categoryCopy={categoryCopy} defaults={defaults} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          {common.cancel}
        </Button>
        <SubmitButton>{common.save}</SubmitButton>
      </div>
    </form>
  );
}
