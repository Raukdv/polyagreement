"use client";

import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  CUSTOM_RELATIONSHIP_TYPES_MAX,
  RELATIONSHIP_TYPE_GROUPS,
  RELATIONSHIP_TYPE_LABEL_MAX,
  RELATIONSHIP_TYPES_MAX,
  type RelationshipType,
  type SpaceKind,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = Dictionary["spaces"]["relationshipTypes"];

type Props = {
  /** The space kind chosen in the form: its groups go first. */
  kind: SpaceKind;
  defaults?: { types: RelationshipType[]; custom: string[] };
  copy: Copy;
  /** Called with the chosen tags after each change (e.g. for a summary). */
  onChange?: (value: { types: RelationshipType[]; custom: string[] }) => void;
};

/** Lowercase without accents, for the tag search. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

/**
 * Relationship types of a space, as toggle chips. Sent as repeated
 * "relationshipTypes" and "customRelationshipTypes" fields.
 */
export function RelationshipTypesField({ kind, defaults, copy, onChange }: Props) {
  const [types, setTypes] = useState<RelationshipType[]>(defaults?.types ?? []);
  const [custom, setCustom] = useState<string[]>(defaults?.custom ?? []);
  const [draft, setDraft] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");
  const customId = useId();
  const searchId = useId();
  const listId = useId();

  const total = types.length + custom.length;
  const full = total >= RELATIONSHIP_TYPES_MAX;
  const canAddCustom = !full && custom.length < CUSTOM_RELATIONSHIP_TYPES_MAX;

  const own = RELATIONSHIP_TYPE_GROUPS.filter((g) => g.kind === kind);
  const others = RELATIONSHIP_TYPE_GROUPS.filter((g) => g.kind !== kind);
  const searching = query.trim().length > 0;
  // A search looks in every group; otherwise chosen tags from other kinds stay visible when collapsed.
  const visible = searching
    ? [...own, ...others]
        .map((g) => ({ ...g, keys: g.keys.filter((key) => fold(copy.labels[key]).includes(fold(query.trim()))) }))
        .filter((g) => g.keys.length > 0)
    : showAll
      ? [...own, ...others]
      : own;
  const hiddenChosen =
    showAll || searching ? [] : types.filter((t) => others.some((g) => (g.keys as readonly string[]).includes(t)));

  const update = (nextTypes: RelationshipType[], nextCustom: string[]) => {
    setTypes(nextTypes);
    setCustom(nextCustom);
    onChange?.({ types: nextTypes, custom: nextCustom });
  };

  const toggle = (key: RelationshipType) =>
    update(types.includes(key) ? types.filter((k) => k !== key) : full ? types : [...types, key], custom);

  const addCustom = () => {
    const label = draft.replace(/\s+/g, " ").trim().slice(0, RELATIONSHIP_TYPE_LABEL_MAX);
    if (!label || !canAddCustom) return;
    if (!custom.some((c) => c.toLocaleLowerCase() === label.toLocaleLowerCase())) update(types, [...custom, label]);
    setDraft("");
  };

  const chip = (selected: boolean, disabled: boolean) =>
    cn(
      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
      selected
        ? "border-primary bg-primary/10 text-primary"
        : disabled
          ? "cursor-not-allowed text-muted-foreground/60"
          : "text-muted-foreground hover:border-foreground/30 hover:text-foreground",
    );

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-0.5 text-sm font-medium">{copy.label}</legend>
      <p className="-mt-1 text-xs text-muted-foreground">
        {copy.hint.replace("{max}", String(RELATIONSHIP_TYPES_MAX))}{" "}
        <span className={cn("font-medium", full ? "text-primary" : "text-foreground")}>
          {copy.chosen.replace("{n}", String(total)).replace("{max}", String(RELATIONSHIP_TYPES_MAX))}
        </span>
      </p>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <label htmlFor={searchId} className="sr-only">
          {copy.search}
        </label>
        <Input
          id={searchId}
          type="search"
          value={query}
          placeholder={copy.search}
          className="h-8 pl-8"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter must not submit the form from the search box.
            if (event.key === "Enter") event.preventDefault();
          }}
        />
      </div>

      {types.map((key) => (
        <input key={key} type="hidden" name="relationshipTypes" value={key} />
      ))}
      {custom.map((label) => (
        <input key={label} type="hidden" name="customRelationshipTypes" value={label} />
      ))}

      <div id={listId} className="flex flex-col gap-2.5">
        {visible.map((group) => (
          <div key={group.group} className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-muted-foreground">{copy.groups[group.group]}</p>
            <div className="flex flex-wrap gap-1.5">
              {group.keys.map((key) => {
                const selected = types.includes(key);
                const disabled = !selected && full;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selected}
                    disabled={disabled}
                    onClick={() => toggle(key)}
                    className={chip(selected, disabled)}
                  >
                    {selected && <Check className="size-3" aria-hidden />}
                    {copy.labels[key]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {searching && visible.length === 0 && <p className="text-xs text-muted-foreground">{copy.noResults}</p>}
        {hiddenChosen.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {hiddenChosen.map((key) => (
              <button key={key} type="button" aria-pressed onClick={() => toggle(key)} className={chip(true, false)}>
                <Check className="size-3" aria-hidden />
                {copy.labels[key]}
              </button>
            ))}
          </div>
        )}
      </div>

      {!searching && (
      <button
        type="button"
        aria-expanded={showAll}
        aria-controls={listId}
        onClick={() => setShowAll((v) => !v)}
        className="flex w-fit items-center gap-1 rounded-md text-xs font-medium text-muted-foreground transition outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {showAll ? copy.less : copy.more}
        <ChevronDown className={cn("size-3.5 transition-transform", showAll && "rotate-180")} aria-hidden />
      </button>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={customId} className="text-xs font-medium text-muted-foreground">
          {copy.customLabel}
        </label>
        {custom.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {custom.map((label) => {
              const removeLabel = copy.remove.replace("{label}", label);
              return (
                <span
                  key={label}
                  className="inline-flex items-center gap-1 rounded-full border border-primary bg-primary/10 py-0.5 pr-0.5 pl-2.5 text-xs text-primary"
                >
                  {label}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="relative size-5 rounded-full after:absolute after:-inset-1 after:content-['']"
                    aria-label={removeLabel}
                    title={removeLabel}
                    onClick={() => update(types, custom.filter((c) => c !== label))}
                  >
                    <X aria-hidden />
                  </Button>
                </span>
              );
            })}
          </div>
        )}
        <div className="flex gap-2">
          <Input
            id={customId}
            value={draft}
            maxLength={RELATIONSHIP_TYPE_LABEL_MAX}
            disabled={!canAddCustom}
            placeholder={copy.customPlaceholder}
            className="h-8"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter adds the tag instead of submitting the form.
              if (event.key === "Enter") {
                event.preventDefault();
                addCustom();
              }
            }}
          />
          <Button type="button" variant="outline" size="sm" disabled={!canAddCustom || !draft.trim()} onClick={addCustom}>
            <Plus aria-hidden />
            {copy.add}
          </Button>
        </div>
        {full && (
          <p className="text-xs text-muted-foreground">
            {copy.limit
              .replace("{max}", String(RELATIONSHIP_TYPES_MAX))
              .replace("{custom}", String(CUSTOM_RELATIONSHIP_TYPES_MAX))}
          </p>
        )}
      </div>
    </fieldset>
  );
}
