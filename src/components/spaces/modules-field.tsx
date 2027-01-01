"use client";

import { Check, OctagonPause } from "lucide-react";
import { useState } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import type { Dictionary } from "@/i18n/get-dictionary";
import { RAINBOW } from "@/lib/rainbow";
import { AGREEMENT_CATEGORIES, allowsSafeWords, type AgreementCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SpaceModules = { categories: AgreementCategory[]; safeWords: boolean };

type PresetKey = keyof Dictionary["spaces"]["modules"]["presetLabels"];

/** Shortcuts: they set the categories; safe words stay as they are unless they can't apply. */
const PRESETS: { key: PresetKey; categories: AgreementCategory[] }[] = [
  { key: "all", categories: [...AGREEMENT_CATEGORIES] },
  { key: "agreements", categories: ["negotiable", "non_negotiable"] },
  { key: "boundaries", categories: ["boundary"] },
  { key: "principles", categories: ["base"] },
];

const same = (a: readonly AgreementCategory[], b: readonly AgreementCategory[]) =>
  a.length === b.length && a.every((c) => b.includes(c));

/**
 * Which categories (and safe words) a space uses. Renders the form fields
 * `categories` (repeated) and `safeWords` ("on") as hidden inputs, so the
 * visible checkboxes can refuse to leave the space with none.
 */
export function ModulesField({
  copy,
  categoryCopy,
  defaults,
  hidden,
  onChange,
}: {
  copy: Dictionary["spaces"]["modules"];
  categoryCopy: Dictionary["agreements"]["categories"];
  defaults?: SpaceModules;
  /** What the space keeps in what is off (edit form only). */
  hidden?: { counts: Partial<Record<AgreementCategory, number>>; safeWords: number };
  onChange?: (value: SpaceModules) => void;
}) {
  const [value, setValue] = useState<SpaceModules>(
    defaults ?? { categories: [...AGREEMENT_CATEGORIES], safeWords: true },
  );
  const canSafeWords = allowsSafeWords(value.categories);
  const safeWordsOn = value.safeWords && canSafeWords;

  // `value.safeWords` is the wish: it comes back on when a category that uses them does.
  const update = (categories: AgreementCategory[], safeWords: boolean) => {
    const ordered = AGREEMENT_CATEGORIES.filter((c) => categories.includes(c));
    setValue({ categories: ordered, safeWords });
    onChange?.({ categories: ordered, safeWords: safeWords && allowsSafeWords(ordered) });
  };
  const toggle = (category: AgreementCategory) => {
    const on = value.categories.includes(category);
    if (on && value.categories.length === 1) return;
    update(on ? value.categories.filter((c) => c !== category) : [...value.categories, category], value.safeWords);
  };
  const keptLabel = (count: number | undefined) =>
    count ? (count === 1 ? copy.keptOne : copy.kept.replace("{count}", String(count))) : null;

  return (
    <div className="flex flex-col gap-4">
      {value.categories.map((category) => (
        <input key={category} type="hidden" name="categories" value={category} />
      ))}
      {safeWordsOn && <input type="hidden" name="safeWords" value="on" />}

      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-medium text-muted-foreground">{copy.presets}</p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => {
            const active = same(preset.categories, value.categories);
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={active}
                onClick={() => update(preset.categories, preset.key === "all" ? true : value.safeWords)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "border-primary bg-primary/10 text-primary" : "bg-card hover:bg-muted",
                )}
              >
                {active && <Check className="size-3" aria-hidden />}
                {copy.presetLabels[preset.key]}
              </button>
            );
          })}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">{copy.label}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {AGREEMENT_CATEGORIES.map((category) => {
            const meta = CATEGORY_META[category];
            const Icon = meta.icon;
            const on = value.categories.includes(category);
            const last = on && value.categories.length === 1;
            const kept = on ? null : keptLabel(hidden?.counts[category]);
            return (
              <label
                key={category}
                title={last ? copy.lastOne : undefined}
                className={cn(
                  "flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors has-checked:border-primary/60 has-checked:bg-primary/5",
                  last ? "cursor-not-allowed" : "cursor-pointer",
                )}
              >
                <input
                  type="checkbox"
                  checked={on}
                  aria-disabled={last || undefined}
                  onChange={() => toggle(category)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", meta.chip)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{categoryCopy[category].label}</span>
                  <span className="block text-xs text-muted-foreground">{categoryCopy[category].hint}</span>
                  {kept && (
                    <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {kept}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        {value.categories.length === 1 && <p className="text-xs text-muted-foreground">{copy.lastOne}</p>}
      </fieldset>

      <label
        className={cn(
          "flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors has-checked:border-primary/60 has-checked:bg-primary/5",
          canSafeWords ? "cursor-pointer" : "cursor-not-allowed opacity-70",
        )}
      >
        <input
          type="checkbox"
          checked={safeWordsOn}
          disabled={!canSafeWords}
          onChange={(event) => update(value.categories, event.target.checked)}
          className="mt-1 size-4 shrink-0 accent-primary"
        />
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", RAINBOW.teal.chip)}>
          <OctagonPause className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{copy.safeWords}</span>
          <span className="block text-xs text-muted-foreground">
            {canSafeWords ? copy.safeWordsHint : copy.safeWordsNeed}
          </span>
          {!safeWordsOn && keptLabel(hidden?.safeWords) && (
            <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {keptLabel(hidden?.safeWords)}
            </span>
          )}
        </span>
      </label>

      <p className="text-xs text-muted-foreground">{copy.hint}</p>
    </div>
  );
}
