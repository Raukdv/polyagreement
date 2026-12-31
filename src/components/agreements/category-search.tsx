"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  SEARCH_PARAMS,
  STATUS_FILTERS,
  fold,
  searchActive,
  searchItems,
  statusFromParam,
  syncSearchParams,
  type SearchHit,
  type SearchItem,
  type SearchOption,
  type StatusFilter,
} from "@/lib/search";
import { cn } from "@/lib/utils";

type Filter = {
  /** The typed text, folded; "" when nothing is typed. */
  query: string;
  /** Matches by agreement id; null when no filter is set (everything shows). */
  hits: Map<string, SearchHit> | null;
  labels: { details: string; needs: string; note: string };
};

const CategoryFilterContext = createContext<Filter | null>(null);

/**
 * For one agreement card: whether the category search hides it, and where it
 * matched when the match is not in the title (so the card can say so).
 */
export function useCategoryMatch(id: string): {
  hidden: boolean;
  query: string;
  match: { label: string; text: string } | null;
} {
  const filter = useContext(CategoryFilterContext);
  if (!filter?.hits) return { hidden: false, query: "", match: null };
  const hit = filter.hits.get(id);
  if (!hit) return { hidden: true, query: filter.query, match: null };
  const label = hit.where === "details" ? filter.labels.details : hit.where === "needs" ? filter.labels.needs : filter.labels.note;
  return { hidden: false, query: filter.query, match: hit.text ? { label, text: hit.text } : null };
}

/**
 * Search and filters over the agreements listed on a category page. The cards
 * stay rendered (and keep their state); the ones that do not match are hidden.
 * Filters live in the URL (?q=&person=&status=), like the space search.
 */
export function CategorySearch({
  items,
  members,
  showStatus,
  copy,
  statusLabels,
  filters,
  children,
}: {
  items: SearchItem[];
  members: SearchOption[];
  /** Principles have no status to filter by. */
  showStatus: boolean;
  copy: Dictionary["search"];
  statusLabels: Dictionary["history"]["status"];
  /** The page's own filters (chips), shown under the search. */
  filters?: ReactNode;
  children: ReactNode;
}) {
  const params = useSearchParams();
  const [query, setQuery] = useState(() => params.get(SEARCH_PARAMS.q) ?? "");
  const [person, setPerson] = useState(() => params.get(SEARCH_PARAMS.person) ?? "");
  const [status, setStatus] = useState<StatusFilter>(() =>
    showStatus ? statusFromParam(params.get(SEARCH_PARAMS.status)) : "",
  );
  const ids = { query: useId(), person: useId(), status: useId(), count: useId() };

  const folded = fold(query.trim());
  const active = searchActive({ query: folded, person, status, value: "" });
  const hits = useMemo(
    () =>
      active
        ? new Map(searchItems(items, { query: folded, person, status, value: "" }).map((hit) => [hit.item.id, hit]))
        : null,
    [active, items, folded, person, status],
  );
  const filter = useMemo<Filter>(
    () => ({
      query: folded,
      hits,
      labels: { details: copy.inDetails, needs: copy.inNeeds, note: copy.inNote },
    }),
    [folded, hits, copy.inDetails, copy.inNeeds, copy.inNote],
  );

  function clear() {
    setQuery("");
    setPerson("");
    setStatus("");
    syncSearchParams({ q: "", person: "", status: "" });
  }

  const count = hits?.size ?? 0;
  const countLabel = count === 1 ? copy.resultsOne : copy.results.replace("{count}", String(count));
  const selectClass =
    "h-8 min-w-0 flex-1 basis-36 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <>
      <search data-tour="categorySearch" aria-label={copy.categoryLabel} className="flex flex-col gap-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <label htmlFor={ids.query} className="sr-only">
            {copy.categoryLabel}
          </label>
          <input
            id={ids.query}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              syncSearchParams({ q: e.target.value.trim() });
            }}
            placeholder={copy.placeholder}
            aria-describedby={active ? ids.count : undefined}
            autoComplete="off"
            enterKeyHint="search"
            className="h-9 w-full min-w-0 rounded-lg border border-input bg-card pr-2.5 pl-8 text-base shadow-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
        </div>
        {(members.length > 1 || showStatus) && (
          <div className="flex flex-wrap items-center gap-2">
            {members.length > 1 && (
              <>
                <label htmlFor={ids.person} className="sr-only">
                  {copy.person}
                </label>
                <select
                  id={ids.person}
                  value={person}
                  onChange={(e) => {
                    setPerson(e.target.value);
                    syncSearchParams({ person: e.target.value });
                  }}
                  className={cn(selectClass, person && "border-rb-violet-300 bg-rb-violet-50")}
                >
                  <option value="">{copy.personAll}</option>
                  {members.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </>
            )}
            {showStatus && (
              <>
                <label htmlFor={ids.status} className="sr-only">
                  {copy.status}
                </label>
                <select
                  id={ids.status}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as StatusFilter);
                    syncSearchParams({ status: e.target.value });
                  }}
                  className={cn(selectClass, status && "border-rb-violet-300 bg-rb-violet-50")}
                >
                  <option value="">{copy.statusAll}</option>
                  {STATUS_FILTERS.map((option) => (
                    <option key={option} value={option}>
                      {option === "mine" ? copy.mine : option === "due" ? copy.due : statusLabels[option]}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        )}
      </search>

      {filters}

      {active && (
        <div className="flex items-center justify-between gap-2">
          <p id={ids.count} className="text-sm text-muted-foreground" role="status">
            {countLabel}
          </p>
          <Button type="button" variant="ghost" size="sm" onClick={clear}>
            <X aria-hidden />
            {copy.clear}
          </Button>
        </div>
      )}
      {active && count === 0 && (
        <p className="rounded-2xl border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          {copy.none}
        </p>
      )}

      <CategoryFilterContext value={filter}>{children}</CategoryFilterContext>
    </>
  );
}
