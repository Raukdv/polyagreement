"use client";

import { useState } from "react";
import { NoteCard } from "@/components/notes/note-card";
import { NoteForm } from "@/components/notes/note-form";
import type { NoteAgreement, NotePerson } from "@/components/notes/note-style";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { SpaceNote } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "all" | "pinned" | "forMe" | "mine";
const FILTERS: Filter[] = ["all", "pinned", "forMe", "mine"];

type Copy = { notes: Dictionary["spaceNotes"]; common: Dictionary["common"]; someone: string };

/**
 * The notes of a space as a sticky-note board: a box to write one, filters,
 * then pinned notes and the rest (newest first), in columns.
 */
export function NotesBoard({
  lang,
  spaceId,
  notes,
  people,
  agreements,
  currentUserId,
  isOwner,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  notes: SpaceNote[];
  people: NotePerson[];
  agreements: NoteAgreement[];
  currentUserId: string;
  isOwner: boolean;
  copy: Copy;
}) {
  const t = copy.notes;
  const [filter, setFilter] = useState<Filter>("all");

  const matches = (note: SpaceNote) =>
    filter === "pinned"
      ? note.pinned
      : filter === "forMe"
        ? note.participantIds.includes(currentUserId)
        : filter === "mine"
          ? note.authorId === currentUserId
          : true;
  const count = (f: Filter) =>
    f === "all"
      ? notes.length
      : f === "pinned"
        ? notes.filter((n) => n.pinned).length
        : f === "forMe"
          ? notes.filter((n) => n.participantIds.includes(currentUserId)).length
          : notes.filter((n) => n.authorId === currentUserId).length;
  const shown = notes.filter(matches);
  const pinned = shown.filter((n) => n.pinned);
  const rest = shown.filter((n) => !n.pinned);
  const card = (note: SpaceNote) => (
    <NoteCard
      key={note.id}
      lang={lang}
      note={note}
      people={people}
      agreements={agreements}
      currentUserId={currentUserId}
      isOwner={isOwner}
      copy={copy}
    />
  );
  const columns = "columns-1 gap-3 sm:columns-2 xl:columns-3";

  return (
    <div className="flex flex-col gap-5">
      <section data-tour="notesNew" aria-label={t.new} className="max-w-2xl">
        <NoteForm
          lang={lang}
          target={{ spaceId }}
          people={people}
          agreements={agreements}
          currentUserId={currentUserId}
          copy={copy}
        />
      </section>

      {notes.length > 0 && (
        <nav data-tour="notesFilters" aria-label={t.filterLabel} className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                filter === f ? "border-primary bg-primary/10 font-medium text-primary" : "bg-card hover:bg-muted",
              )}
            >
              {t.filters[f]}
              <span className="text-xs opacity-70 tabular-nums">{count(f)}</span>
            </button>
          ))}
        </nav>
      )}

      <div data-tour="notesBoard" className="flex flex-col gap-4">
        {notes.length === 0 ? (
          <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            {t.empty}
          </p>
        ) : shown.length === 0 ? (
          <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            {t.emptyFilter}
          </p>
        ) : (
          <>
            {pinned.length > 0 && (
              <section aria-labelledby="notes-pinned" className="flex flex-col gap-2">
                <h2 id="notes-pinned" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {t.pinnedSection}
                </h2>
                <div className={columns}>{pinned.map(card)}</div>
              </section>
            )}
            {rest.length > 0 && (
              <section aria-label={t.othersSection} className="flex flex-col gap-2">
                {pinned.length > 0 && (
                  <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {t.othersSection}
                  </h2>
                )}
                <div className={columns}>{rest.map(card)}</div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
