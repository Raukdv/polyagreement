import { agreementParties, agreementStatus, type Agreement, type AgreementCategory, type AgreementStatus } from "@/lib/types";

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

export type StatusFilter = AgreementStatus | "mine" | "due" | "";

export const STATUS_FILTERS: Exclude<StatusFilter, "">[] = ["mine", "due", "proposed", "accepted", "review"];

/** Where a match was found: the title, or a piece of another text. */
export type SearchHit = {
  item: SearchItem;
  where: "title" | "details" | "needs" | "note";
  /** A short piece around the match (null for the title, or with no text typed). */
  text: string | null;
};

export type SearchFilters = {
  /** Already folded (see `fold`). */
  query: string;
  person: string;
  status: StatusFilter;
  value: string;
};

/** Lower case without accents, so "dialogo" finds "Diálogo". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Start and end of the first match of `query` (already folded) in `text`, in `text` indices. */
export function findMatch(text: string, query: string): [number, number] | null {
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

/** A short piece of `text` around the match, with ellipses where it was cut. */
export function snippet(text: string, query: string, room = 50): string {
  const match = findMatch(text, query);
  if (!match) return text.slice(0, room * 2);
  const start = Math.max(0, match[0] - room);
  const end = Math.min(text.length, match[1] + room);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

/** Whether any filter is set. */
export function searchActive(filters: SearchFilters): boolean {
  return filters.query !== "" || filters.person !== "" || filters.status !== "" || filters.value !== "";
}

/** The items that pass every filter, each with where the text matched. */
export function searchItems(items: SearchItem[], filters: SearchFilters): SearchHit[] {
  const { query, person, status, value } = filters;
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
    .map((item): SearchHit | null => {
      if (!query) return { item, where: "title", text: null };
      if (fold(item.title).includes(query)) return { item, where: "title", text: null };
      if (item.description && fold(item.description).includes(query)) {
        return { item, where: "details", text: snippet(item.description, query) };
      }
      if (item.needs && fold(item.needs).includes(query)) {
        return { item, where: "needs", text: snippet(item.needs, query) };
      }
      const note = item.notes.find((body) => fold(body).includes(query));
      return note ? { item, where: "note", text: snippet(note, query) } : null;
    })
    .filter((hit) => hit !== null);
}

/** One space note as the search sees it: its text on one line and its people ("m:<userId>"). */
export type NoteSearchItem = { id: string; text: string; people: string[] };

export type NoteHit = { item: NoteSearchItem; text: string };

/**
 * Notes that match the words and the person filter. Notes have no status or
 * value, so those filters leave them out.
 */
export function searchNotes(notes: NoteSearchItem[], filters: SearchFilters): NoteHit[] {
  const { query, person, status, value } = filters;
  if (status || value || (!query && !person)) return [];
  return notes.flatMap((item) => {
    if (person && !item.people.includes(person)) return [];
    if (!query) return [{ item, text: item.text.slice(0, 140) }];
    return fold(item.text).includes(query) ? [{ item, text: snippet(item.text, query, 60) }] : [];
  });
}

/** What the search needs from one agreement: only what the viewer can already read (RLS). */
export function toSearchItem(agreement: Agreement, userId: string): SearchItem {
  const status = agreementStatus(agreement);
  const parties = agreementParties(agreement);
  return {
    id: agreement.id,
    category: agreement.category,
    title: agreement.title,
    description: agreement.description,
    needs: agreement.needs,
    notes: agreement.notes.map((n) => n.body),
    people: [...parties.map((id) => `m:${id}`), ...agreement.externalIds.map((id) => `x:${id}`)],
    status,
    needsMe: status === "proposed" && parties.includes(userId) && !agreement.confirmedBy.includes(userId),
    reviewDue: agreement.reviewPending,
    values: agreement.valueTags.map((t) => (t.catalog_key ? `c:${t.catalog_key}` : `t:${t.custom_tag_id}`)),
  };
}

/** Read the filters from the URL (?q=&person=&status=&value=). */
export const SEARCH_PARAMS = { q: "q", person: "person", status: "status", value: "value" } as const;

export function statusFromParam(value: string | null): StatusFilter {
  return value && (STATUS_FILTERS as string[]).includes(value) ? (value as StatusFilter) : "";
}

/** Keep the URL in step without a navigation (Next integrates replaceState into the router). */
export function syncSearchParams(next: Partial<Record<keyof typeof SEARCH_PARAMS, string>>) {
  const url = new URL(window.location.href);
  for (const [key, val] of Object.entries(next)) {
    const name = SEARCH_PARAMS[key as keyof typeof SEARCH_PARAMS];
    if (val) url.searchParams.set(name, val);
    else url.searchParams.delete(name);
  }
  window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}
