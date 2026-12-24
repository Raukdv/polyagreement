"use client";

import { ArrowLeft, ChevronDown } from "lucide-react";
import { useState } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { Button } from "@/components/ui/button";
import type { TemplateGroup, TemplateId } from "@/content/templates/catalog";
import { TEMPLATE_GROUPS } from "@/content/templates/catalog";
import type { TemplateView } from "@/content/templates";
import type { Dictionary } from "@/i18n/get-dictionary";
import { AGREEMENT_CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { templates: Dictionary["templates"]; categories: Dictionary["agreements"]["categories"] };

const normalize = (text: string) => text.replace(/\s+/g, " ").trim().toLocaleLowerCase();

/**
 * Pick a template, then untick the agreements you don't want. Renders form
 * fields only (`templateId` and repeated `templateItems`): the surrounding
 * form decides what submitting does. Nothing chosen → no fields at all.
 */
export function TemplatePicker({
  templates,
  groups,
  suggested,
  existingTitles = [],
  noneHint,
  onCountChange,
  copy,
}: {
  templates: TemplateView[];
  groups: Record<TemplateGroup, string>;
  suggested: TemplateId[];
  /** Titles already in the space: those agreements start unticked. */
  existingTitles?: string[];
  /** Shown while no template is chosen (the wizard can go on without one). */
  noneHint?: string;
  onCountChange?: (count: number) => void;
  copy: Copy;
}) {
  const t = copy.templates;
  const [selectedId, setSelectedId] = useState<TemplateId | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(suggested.length === 0);
  const existing = new Set(existingTitles.map(normalize));
  const selected = templates.find((tpl) => tpl.id === selectedId) ?? null;

  const update = (id: TemplateId | null, keys: Set<string>) => {
    setSelectedId(id);
    setChecked(keys);
    onCountChange?.(id ? keys.size : 0);
  };
  const choose = (tpl: TemplateView) =>
    update(tpl.id, new Set(tpl.items.filter((item) => !existing.has(normalize(item.title))).map((item) => item.key)));
  const toggle = (key: string) => {
    const next = new Set(checked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    update(selectedId, next);
  };

  if (selected) {
    return (
      <div data-tour="templatesChecklist" className="flex flex-col gap-4">
        <input type="hidden" name="templateId" value={selected.id} />
        {[...checked].map((key) => (
          <input key={key} type="hidden" name="templateItems" value={key} />
        ))}

        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-medium">{selected.name}</h3>
            <p className="text-sm text-muted-foreground">{selected.summary}</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => update(null, new Set())}>
            <ArrowLeft aria-hidden />
            {t.change}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{t.checklistHint}</p>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => update(selected.id, new Set(selected.items.map((item) => item.key)))}
            >
              {t.checkAll}
            </Button>
            <Button type="button" variant="outline" size="xs" onClick={() => update(selected.id, new Set())}>
              {t.uncheckAll}
            </Button>
          </div>
        </div>

        {AGREEMENT_CATEGORIES.map((category) => {
          const items = selected.items.filter((item) => item.category === category);
          if (items.length === 0) return null;
          const meta = CATEGORY_META[category];
          const Icon = meta.icon;
          return (
            <fieldset key={category} className="flex flex-col gap-2">
              <legend className={cn("mb-1 flex items-center gap-1.5 text-sm font-medium", meta.ink)}>
                <span className={cn("flex size-6 items-center justify-center rounded-md", meta.chip)}>
                  <Icon className="size-3.5" aria-hidden />
                </span>
                {copy.categories[category].label}
              </legend>
              {items.map((item) => {
                const already = existing.has(normalize(item.title));
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 transition-colors has-checked:border-primary/60 has-checked:bg-primary/5"
                  >
                    <input
                      type="checkbox"
                      checked={checked.has(item.key)}
                      onChange={() => toggle(item.key)}
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{item.title}</span>
                      <span className="block text-xs text-muted-foreground">{item.details}</span>
                      {already && (
                        <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          {t.already}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          );
        })}

        <p className="text-xs text-muted-foreground">{t.ownership}</p>
      </div>
    );
  }

  const suggestedViews = suggested
    .map((id) => templates.find((tpl) => tpl.id === id))
    .filter((tpl): tpl is TemplateView => Boolean(tpl));
  const rest = templates.filter((tpl) => !suggested.includes(tpl.id));

  return (
    <div data-tour="templatesList" className="flex flex-col gap-4">
      {suggestedViews.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{t.suggested}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {suggestedViews.map((tpl) => (
              <TemplateCard key={tpl.id} tpl={tpl} countLabel={t.itemsCount} onChoose={() => choose(tpl)} />
            ))}
          </div>
        </section>
      )}

      {suggestedViews.length > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-fit"
          aria-expanded={showAll}
          onClick={() => setShowAll((open) => !open)}
        >
          <ChevronDown className={cn("transition-transform", showAll && "rotate-180")} aria-hidden />
          {showAll ? t.hideAll : t.showAll}
        </Button>
      )}

      {showAll &&
        TEMPLATE_GROUPS.map((group) => {
          const list = rest.filter((tpl) => tpl.group === group);
          if (list.length === 0) return null;
          return (
            <section key={group} className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">{groups[group]}</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {list.map((tpl) => (
                  <TemplateCard key={tpl.id} tpl={tpl} countLabel={t.itemsCount} onChoose={() => choose(tpl)} />
                ))}
              </div>
            </section>
          );
        })}

      {noneHint && <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">{noneHint}</p>}
    </div>
  );
}

function TemplateCard({ tpl, countLabel, onChoose }: { tpl: TemplateView; countLabel: string; onChoose: () => void }) {
  return (
    <button
      type="button"
      onClick={onChoose}
      className="flex h-full flex-col gap-1 rounded-xl border bg-card p-3 text-left transition outline-none hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="text-sm font-medium">{tpl.name}</span>
      <span className="text-xs text-muted-foreground">{tpl.summary}</span>
      <span className="mt-auto flex items-center gap-1 pt-1 text-xs text-muted-foreground">
        {AGREEMENT_CATEGORIES.map((category) =>
          tpl.items.some((item) => item.category === category) ? (
            <span
              key={category}
              aria-hidden
              className="size-2 rounded-full"
              style={{ background: `var(--color-rb-${CATEGORY_META[category].hue}-400)` }}
            />
          ) : null,
        )}
        <span className="ml-1">{countLabel.replace("{n}", String(tpl.items.length))}</span>
      </span>
    </button>
  );
}
