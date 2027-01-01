"use client";

import { Check, Lock, Pin, SquareCheck, Users, X } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { NOTE_STYLE, type NoteAgreement, type NotePerson } from "@/components/notes/note-style";
import { PersonAvatar } from "@/components/person-avatar";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createSpaceNote, updateSpaceNote } from "@/lib/actions/space-notes";
import {
  NOTE_COLORS,
  SPACE_NOTE_LINKS_MAX,
  SPACE_NOTE_MAX,
  initialActionState,
  type AgreementVisibility,
  type NoteColor,
  type SpaceNote,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { notes: Dictionary["spaceNotes"]; common: Dictionary["common"] };

/**
 * Write or edit a space note: text (with "[ ]" boxes), colour, who sees it,
 * people added (they get a notice), linked agreements and pin.
 */
export function NoteForm({
  lang,
  target,
  people,
  agreements,
  currentUserId,
  copy,
  onDone,
}: {
  lang: Locale;
  /** New note in a space, or an existing note to edit. */
  target: { spaceId: string } | { note: SpaceNote };
  /** Everyone in the space (the author is left out of the list). */
  people: NotePerson[];
  agreements: NoteAgreement[];
  currentUserId: string;
  copy: Copy;
  onDone?: () => void;
}) {
  const note = "note" in target ? target.note : null;
  const [state, action] = useActionState(note ? updateSpaceNote : createSpaceNote, initialActionState);
  // A new note starts over after saving (new key); an edit closes.
  const [round, setRound] = useState(0);
  useActionToast(state, () => {
    if (note) onDone?.();
    else setRound((r) => r + 1);
  });

  return (
    <NoteFields
      key={round}
      lang={lang}
      action={action}
      note={note}
      spaceId={"spaceId" in target ? target.spaceId : null}
      people={people.filter((p) => p.id !== (note?.authorId ?? currentUserId))}
      agreements={agreements}
      compact={!note}
      copy={copy}
      onCancel={onDone}
    />
  );
}

function NoteFields({
  lang,
  action,
  note,
  spaceId,
  people,
  agreements,
  compact,
  copy,
  onCancel,
}: {
  lang: Locale;
  action: (formData: FormData) => void;
  note: SpaceNote | null;
  spaceId: string | null;
  people: NotePerson[];
  agreements: NoteAgreement[];
  /** New note: the options open once the text box is used. */
  compact: boolean;
  copy: Copy;
  onCancel?: () => void;
}) {
  const t = copy.notes;
  const ids = { body: useId(), hint: useId(), pick: useId() };
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState(note?.body ?? "");
  const [open, setOpen] = useState(!compact);
  const [color, setColor] = useState<NoteColor>(note?.color ?? "yellow");
  const [visibility, setVisibility] = useState<AgreementVisibility>(note?.visibility ?? "space");
  const [chosen, setChosen] = useState<string[]>(note?.participantIds ?? []);
  const visibleIds = new Set(agreements.map((a) => a.id));
  const [links, setLinks] = useState<string[]>((note?.agreementIds ?? []).filter((id) => visibleIds.has(id)));

  // Start a box on the current line (or a new one under it) and keep typing.
  const addItem = () => {
    const el = textRef.current;
    const at = el?.selectionStart ?? body.length;
    const lineStart = body.lastIndexOf("\n", at - 1) + 1;
    const lineEmpty = body.slice(lineStart, at).trim() === "" && (body[at] === undefined || body[at] === "\n");
    const insert = lineEmpty ? "[ ] " : `\n[ ] `;
    const from = lineEmpty ? lineStart : at;
    const next = body.slice(0, from) + insert + body.slice(at);
    setBody(next);
    setOpen(true);
    requestAnimationFrame(() => {
      const caret = from + insert.length;
      el?.focus();
      el?.setSelectionRange(caret, caret);
    });
  };

  const style = NOTE_STYLE[color];
  const available = agreements.filter((a) => !links.includes(a.id));

  return (
    <form action={action} className={cn("flex flex-col gap-3 rounded-2xl border p-3 shadow-sm transition-colors", style.card)}>
      <input type="hidden" name="lang" value={lang} />
      {note ? <input type="hidden" name="noteId" value={note.id} /> : <input type="hidden" name="spaceId" value={spaceId ?? ""} />}
      {agreements.map((a) => (
        <input key={a.id} type="hidden" name="visibleAgreements" value={a.id} />
      ))}

      <label htmlFor={ids.body} className="sr-only">
        {t.bodyLabel}
      </label>
      <textarea
        ref={textRef}
        id={ids.body}
        name="body"
        required
        maxLength={SPACE_NOTE_MAX}
        rows={open ? 5 : 2}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onFocus={() => setOpen(true)}
        placeholder={t.placeholder}
        aria-describedby={ids.hint}
        className="w-full resize-y rounded-lg border border-foreground/10 bg-background/70 px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id={ids.hint} className="text-xs text-muted-foreground">
          {t.checklistHint}
        </p>
        <Button type="button" variant="outline" size="xs" className="bg-background/70" onClick={addItem}>
          <SquareCheck aria-hidden />
          {t.addItem}
        </Button>
      </div>

      {open && (
        <>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-xs font-medium">{t.color}</legend>
            <div className="flex flex-wrap gap-2">
              {NOTE_COLORS.map((value) => (
                <label key={value} className="cursor-pointer" title={t.colors[value]}>
                  <input
                    type="radio"
                    name="color"
                    value={value}
                    checked={color === value}
                    onChange={() => setColor(value)}
                    className="peer sr-only"
                  />
                  <span className="sr-only">{t.colors[value]}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full border-2 border-transparent transition",
                      "peer-checked:border-foreground/60 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                      NOTE_STYLE[value].swatch,
                    )}
                  >
                    {color === value && <Check className="size-3.5" />}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-xs font-medium">{t.visibility}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(["space", "involved"] as const).map((value) => {
                const Icon = value === "space" ? Users : Lock;
                return (
                  <label key={value} className="cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value={value}
                      checked={visibility === value}
                      onChange={() => setVisibility(value)}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        "flex items-center gap-2 rounded-lg border bg-background/70 px-3 py-2 text-sm transition-colors",
                        "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                        "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      {value === "space" ? t.visibilitySpace : t.visibilityInvolved}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-xs font-medium">{t.people}</legend>
            {people.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t.noPeople}</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {people.map((person) => (
                    <label key={person.id} className="cursor-pointer">
                      <input
                        type="checkbox"
                        name="people"
                        value={person.id}
                        checked={chosen.includes(person.id)}
                        onChange={(e) =>
                          setChosen((list) =>
                            e.target.checked ? [...list, person.id] : list.filter((id) => id !== person.id),
                          )
                        }
                        className="peer sr-only"
                      />
                      <span
                        className={cn(
                          "flex items-center gap-1.5 rounded-full border bg-background/70 py-0.5 pr-2.5 pl-0.5 text-xs transition-colors",
                          "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                          "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                        )}
                      >
                        <PersonAvatar userId={person.id} avatar={person.avatar} photo={person.photo} className="size-5" />
                        {person.name}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t.peopleHint}</p>
              </>
            )}
          </fieldset>

          {agreements.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={ids.pick} className="text-xs font-medium">
                {t.agreements}
              </label>
              {links.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {links.map((id) => {
                    const agreement = agreements.find((a) => a.id === id);
                    if (!agreement) return null;
                    return (
                      <li
                        key={id}
                        className="flex max-w-full items-center gap-1.5 rounded-full border bg-background/70 py-0.5 pr-0.5 pl-2 text-xs"
                      >
                        <input type="hidden" name="agreements" value={id} />
                        <span className={cn("size-1.5 shrink-0 rounded-full", agreement.dot)} aria-hidden />
                        <span className="truncate">{agreement.title}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="size-5 rounded-full"
                          aria-label={t.removeAgreement.replace("{title}", agreement.title)}
                          onClick={() => setLinks((list) => list.filter((x) => x !== id))}
                        >
                          <X aria-hidden />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {links.length < SPACE_NOTE_LINKS_MAX ? (
                <select
                  id={ids.pick}
                  value=""
                  onChange={(e) => e.target.value && setLinks((list) => [...list, e.target.value])}
                  className="h-8 min-w-0 rounded-lg border border-input bg-background/70 px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">{t.agreementsPick}</option>
                  {available.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.categoryLabel} · {a.title}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t.agreementsMax.replace("{max}", String(SPACE_NOTE_LINKS_MAX))}
                </p>
              )}
            </div>
          )}

          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="pinned"
              defaultChecked={note?.pinned ?? false}
              className={cn("size-4", style.accent)}
            />
            <Pin className="size-3.5" aria-hidden />
            {t.pinned}
          </label>
        </>
      )}

      {(open || note) && (
        <div className="flex justify-end gap-2">
          {onCancel ? (
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              {copy.common.cancel}
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setBody("");
                setOpen(false);
              }}
            >
              {copy.common.cancel}
            </Button>
          )}
          <SubmitButton size="sm">{note ? copy.common.save : t.save}</SubmitButton>
        </div>
      )}
    </form>
  );
}
