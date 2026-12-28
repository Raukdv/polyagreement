"use client";

import { ChevronDown, Eye, Lock, MessageSquareText, Pencil, Trash2 } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { PersonAvatar } from "@/components/person-avatar";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createNote, deleteNote, updateNote } from "@/lib/actions/notes";
import { displayName, initialActionState, type AgreementNote } from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { notes: Dictionary["notes"]; common: Dictionary["common"] };

type Props = {
  lang: Locale;
  agreementId: string;
  /** Principles: the whole space reads their notes. */
  wholeSpace: boolean;
  notes: AgreementNote[];
  currentUserId: string;
  isOwner: boolean;
  copy: Copy;
};

/** Collapsible list of independent notes attached to one agreement. */
export function AgreementNotes({ lang, agreementId, wholeSpace, notes, currentUserId, isOwner, copy }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="mt-2 border-t pt-2">
      <Button
        variant="ghost"
        size="xs"
        className="-ml-1.5 text-muted-foreground"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <MessageSquareText aria-hidden />
        {copy.notes.title} · {notes.length}
        <ChevronDown aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </Button>

      {open && (
        <div id={panelId} className="mt-2 flex flex-col gap-2">
          {notes.length > 0 && (
            <ul className="flex flex-col gap-2">
              {notes.map((note) => {
                const isAuthor = note.author_id === currentUserId;
                return (
                  <NoteItem
                    key={note.id}
                    lang={lang}
                    note={note}
                    canEdit={isAuthor}
                    canDelete={isAuthor || (isOwner && !note.is_private)}
                    copy={copy}
                  />
                );
              })}
            </ul>
          )}
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Eye className="mt-px size-3.5 shrink-0" aria-hidden />
            {wholeSpace ? copy.notes.visibleSpace : copy.notes.visibleInvolved}
          </p>
          <AddNoteForm lang={lang} agreementId={agreementId} copy={copy} />
        </div>
      )}
    </div>
  );
}

function NoteItem({
  lang,
  note,
  canEdit,
  canDelete,
  copy,
}: {
  lang: Locale;
  note: AgreementNote;
  canEdit: boolean;
  canDelete: boolean;
  copy: Copy;
}) {
  const [editing, setEditing] = useState(false);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(new Date(note.created_at));
  const edited = note.updated_at !== note.created_at;

  return (
    <li className="rounded-lg bg-muted/60 px-3 py-2">
      {editing ? (
        <EditNoteForm lang={lang} note={note} copy={copy} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm whitespace-pre-line break-words">{note.body}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <PersonAvatar userId={note.author_id} avatar={note.author?.avatar} photo={note.author?.photo_path} className="size-4" />
                {displayName(note.author)}
              </span>
              <span aria-hidden>·</span>
              <time dateTime={note.created_at}>{date}</time>
              {edited && <span>({copy.notes.edited})</span>}
              {note.is_private && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-background px-1.5 py-px">
                  <Lock className="size-3" aria-hidden />
                  {copy.notes.privateBadge}
                </span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 gap-0.5">
            {canEdit && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={copy.common.edit}
                title={copy.common.edit}
                onClick={() => setEditing(true)}
              >
                <Pencil aria-hidden />
              </Button>
            )}
            {canDelete && (
              <ConfirmAction
                action={deleteNote}
                fields={{ lang, noteId: note.id }}
                title={copy.notes.deleteTitle}
                description={copy.notes.deleteDescription}
                confirmLabel={copy.common.delete}
                cancelLabel={copy.common.cancel}
                trigger={
                  <Button variant="ghost" size="icon-xs" aria-label={copy.common.delete} title={copy.common.delete}>
                    <Trash2 aria-hidden />
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function AddNoteForm({ lang, agreementId, copy }: { lang: Locale; agreementId: string; copy: Copy }) {
  const formRef = useRef<HTMLFormElement>(null);
  const privateId = useId();
  const [state, action] = useActionState(createNote, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreementId} />
      <Textarea
        name="body"
        required
        maxLength={4000}
        rows={2}
        placeholder={copy.notes.placeholder}
        aria-label={copy.notes.field}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={privateId} className="flex items-center gap-2 text-xs text-muted-foreground" title={copy.notes.privateHint}>
          <input id={privateId} type="checkbox" name="isPrivate" className="size-4 accent-primary" />
          <Lock className="size-3" aria-hidden />
          {copy.notes.private}
        </label>
        <SubmitButton size="sm">{copy.notes.add}</SubmitButton>
      </div>
    </form>
  );
}

function EditNoteForm({
  lang,
  note,
  copy,
  onDone,
}: {
  lang: Locale;
  note: AgreementNote;
  copy: Copy;
  onDone: () => void;
}) {
  const [state, action] = useActionState(updateNote, initialActionState);
  useActionToast(state, onDone);

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="noteId" value={note.id} />
      <Textarea
        name="body"
        required
        maxLength={4000}
        rows={3}
        defaultValue={note.body}
        aria-label={copy.notes.field}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm">{copy.common.save}</SubmitButton>
      </div>
    </form>
  );
}
