"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState, type ReactNode } from "react";
import { STATUS_TONES } from "@/components/agreements/agreement-status";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { AGREEMENT_CATEGORIES, agreementHref, categorySlug, type AgreementCategory, type AgreementStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One agreement as the search sees it (built on the server from what the viewer may read). */
export type SearchItem = {
  id: string;
  category: AgreementCategory;
  title: string;
  description: string | null;
  /** "What I need and how" (not on principles). */
  needs: string | null;
  /** Bodies of the notes the viewer can read. */
  notes: string[];
  /** "m:<userId>" for the author and people involved, "x:<externalId>" for external people. */
  people: string[];
  status: AgreementStatus | null;
  /** Proposed and still waiting for the viewer's "I agree". */
  needsMe: boolean;
  /** Its review date arrived and it has not been checked again yet. */
  reviewDue: boolean;
  /** "c:<catalogKey>" or "t:<customTagId>" (principles only). */
  values: string[];
};

export type SearchOption = { value: string; label: string };

type Copy = Dictionary["search"];
type StatusFilter = AgreementStatus | "mine" | "due" | "";

const STATUS_FILTERS: Exclude<StatusFilter, "">[] = ["mine", "due", "proposed", "accepted", "review"];
const PARAMS = { q: "q", person: "person", status: "status", value: "value" } as const;

/** Lower case without accents, so "dialogo" finds "Diálogo". */
function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Start and end of the first match of `query` (already folded) in `text`, in `text` indices. */
function findMatch(text: string, query: string): [number, number] | null {
  // Fold char by char to keep a map back to the original positions.
  let folded = "";
  const origin: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const part = fold(text[i]);
    for (let j = 0; j < part.length; j++) origin.push(i);
    folded += part;
  }
  const at = folded.indexOf(query);
  if (at < 0) return null;
  return [origin[at], origin[at + query.length - 1] + 1];
}

function Highlight({ text, query }: { text: string; query: string }) {
  const match = query ? findMatch(text, query) : null;
  if (!match) return <>{text}</>;
  const [start, end] = match;
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded-sm bg-rb-yellow-100 px-0.5 text-inherit">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

/** A short piece of `text` around the match, with ellipses where it was cut. */
function snippet(text: string, query: string, room = 50): string {
  const match = findMatch(text, query);
  if (!match) return text.slice(0, room * 2);
  const start = Math.max(0, match[0] - room);
  const end = Math.min(text.length, match[1] + room);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

/**
 * Search and filters over every agreement of the space the viewer can read.
 * With nothing typed or chosen it shows `children` (the category cards);
 * otherwise a list of matches grouped by category. Filters live in the URL
 * (?q=&person=&status=&value=) so coming back from an agreement keeps them.
 */
export function SpaceSearch({
  lang,
  spaceId,
  items,
  members,
  externals,
  values,
  copy,
  statusLabels,
  categoryLabels,
  children,
}: {
  lang: Locale;
  spaceId: string;
  items: SearchItem[];
  members: SearchOption[];
  externals: SearchOption[];
  values: SearchOption[];
  copy: Copy;
  statusLabels: Dictionary["history"]["status"];
  categoryLabels: Record<AgreementCategory, string>;
  children: ReactNode;
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState(() => params.get(PARAMS.q) ?? "");
  const [person, setPerson] = useState(() => params.get(PARAMS.person) ?? "");
  const [status, setStatus] = useState<StatusFilter>(() => {
    const value = params.get(PARAMS.status) ?? "";
    return (STATUS_FILTERS as string[]).includes(value) ? (value as StatusFilter) : "";
  });
  const [value, setValue] = useState(() => params.get(PARAMS.value) ?? "");
  const ids = { query: useId(), person: useId(), status: useId(), value: useId(), results: useId() };

  // Keep the URL in step without a navigation (Next integrates replaceState).
  function sync(next: Partial<Record<keyof typeof PARAMS, string>>) {
    const url = new URL(window.location.href);
    for (const [key, val] of Object.entries(next)) {
      const name = PARAMS[key as keyof typeof PARAMS];
      if (val) url.searchParams.set(name, val);
      else url.searchParams.delete(name);
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }

  const folded = fold(query.trim());
  const active = folded !== "" || person !== "" || status !== "" || value !== "";

  const results = useMemo(() => {
    if (!active) return [];
    return items
      .filter((item) => {
        if (person && !item.people.includes(person)) return false;
        if (status === "mine") {
          if (!item.needsMe) return false;
        } else if (status === "due") {
          if (!item.reviewDue) return false;
        } else if (status && item.status !== status) return false;
        if (value && !item.values.includes(value)) return false;
        return true;
      })
      .map((item) => {
        if (!folded) return { item, where: "title" as const, text: null };
        if (fold(item.title).includes(folded)) return { item, where: "title" as const, text: null };
        if (item.description && fold(item.description).includes(folded)) {
          return { item, where: "details" as const, text: snippet(item.description, folded) };
        }
        if (item.needs && fold(item.needs).includes(folded)) {
          return { item, where: "needs" as const, text: snippet(item.needs, folded) };
        }
        const note = item.notes.find((body) => fold(body).includes(folded));
        return note ? { item, where: "note" as const, text: snippet(note, folded) } : null;
      })
      .filter((hit) => hit !== null);
  }, [active, items, person, status, value, folded]);

  function clear() {
    setQuery("");
    setPerson("");
    setStatus("");
    setValue("");
    sync({ q: "", person: "", status: "", value: "" });
  }

  const selectClass =
    "h-8 min-w-0 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";
  const countLabel = results.length === 1 ? copy.resultsOne : copy.results.replace("{count}", String(results.length));

  return (
    <div className="flex flex-col gap-4">
      <search data-tour="spaceSearch" aria-label={copy.label} className="flex flex-col gap-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <label htmlFor={ids.query} className="sr-only">
            {copy.label}
          </label>
          <input
            id={ids.query}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              sync({ q: e.target.value.trim() });
            }}
            placeholder={copy.placeholder}
            aria-controls={active ? ids.results : undefined}
            autoComplete="off"
            enterKeyHint="search"
            className="h-9 w-full min-w-0 rounded-lg border border-input bg-card pr-2.5 pl-8 text-base shadow-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={ids.person} className="sr-only">
            {copy.person}
          </label>
          <select
            id={ids.person}
            value={person}
            onChange={(e) => {
              setPerson(e.target.value);
              sync({ person: e.target.value });
            }}
            className={cn(selectClass, "flex-1 basis-36", person && "border-rb-violet-300 bg-rb-violet-50")}
          >
            <option value="">{copy.personAll}</option>
            <optgroup label={copy.membersGroup}>
              {members.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
            {externals.length > 0 && (
              <optgroup label={copy.externalsGroup}>
                {externals.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <label htmlFor={ids.status} className="sr-only">
            {copy.status}
          </label>
          <select
            id={ids.status}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as StatusFilter);
              sync({ status: e.target.value });
            }}
            className={cn(selectClass, "flex-1 basis-36", status && "border-rb-violet-300 bg-rb-violet-50")}
          >
            <option value="">{copy.statusAll}</option>
            {STATUS_FILTERS.map((option) => (
              <option key={option} value={option}>
                {option === "mine" ? copy.mine : option === "due" ? copy.due : statusLabels[option]}
              </option>
            ))}
          </select>
          {values.length > 0 && (
            <>
              <label htmlFor={ids.value} className="sr-only">
                {copy.value}
              </label>
              <select
                id={ids.value}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  sync({ value: e.target.value });
                }}
                className={cn(selectClass, "flex-1 basis-36", value && "border-rb-violet-300 bg-rb-violet-50")}
              >
                <option value="">{copy.valueAll}</option>
                {values.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </search>

      {!active ? (
        children
      ) : (
        <section id={ids.results} aria-label={copy.resultsLabel} className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground" role="status">
              {countLabel}
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={clear}>
              <X aria-hidden />
              {copy.clear}
            </Button>
          </div>

          {results.length === 0 ? (
            <p className="rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
              {copy.none}
            </p>
          ) : (
            AGREEMENT_CATEGORIES.map((category) => {
              const hits = results.filter((hit) => hit.item.category === category);
              if (hits.length === 0) return null;
              const meta = CATEGORY_META[category];
              const Icon = meta.icon;
              const href = `/${lang}/spaces/${spaceId}/${categorySlug(category)}`;
              return (
                <div key={category} className="rounded-2xl border bg-card p-4 shadow-sm">
                  <h3 className="mb-2 flex items-center gap-2 text-sm font-medium">
                    <span className={cn("flex size-7 items-center justify-center rounded-lg", meta.chip)}>
                      <Icon className="size-4" aria-hidden />
                    </span>
                    {categoryLabels[category]}
                    <span className="text-muted-foreground">· {hits.length}</span>
                  </h3>
                  <ul className="flex flex-col gap-0.5">
                    {hits.map(({ item, where, text }) => {
                      const tone = item.status ? STATUS_TONES[item.status] : null;
                      return (
                        <li key={item.id}>
                          <Link
                            href={agreementHref(`/${lang}/spaces/${spaceId}`, category, item.id)}
                            className="-mx-1.5 flex items-start gap-2 rounded-lg px-1.5 py-1.5 text-sm transition outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            <span className={cn("mt-[0.45rem] size-1.5 shrink-0 rounded-full", meta.dot)} aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block break-words">
                                <Highlight text={item.title} query={where === "title" ? folded : ""} />
                              </span>
                              {text && (
                                <span className="mt-0.5 block text-xs break-words text-muted-foreground">
                                  {where === "note" && <span className="font-medium">{copy.inNote}: </span>}
                                  {where === "needs" && <span className="font-medium">{copy.inNeeds}: </span>}
                                  <Highlight text={text} query={folded} />
                                </span>
                              )}
                            </span>
                            {item.reviewDue && (
                              <span className="mt-0.5 shrink-0 rounded-full bg-rb-orange-100 px-1.5 py-px text-[0.7rem] font-medium text-rb-orange-800">
                                {copy.due}
                              </span>
                            )}
                            {tone && item.status && (
                              <span
                                className={cn(
                                  "mt-0.5 shrink-0 rounded-full px-1.5 py-px text-[0.7rem] font-medium",
                                  tone.className,
                                )}
                              >
                                {statusLabels[item.status]}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </section>
      )}
    </div>
  );
}
