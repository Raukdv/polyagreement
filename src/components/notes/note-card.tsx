"use client";

import {
  Check,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Palette,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmAction } from "@/components/confirm-action";
import { NoteForm } from "@/components/notes/note-form";
import { NOTE_STYLE, type NoteAgreement, type NotePerson } from "@/components/notes/note-style";
import { PersonAvatar } from "@/components/person-avatar";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  addSpaceNoteReply,
  deleteSpaceNote,
  deleteSpaceNoteReply,
  leaveSpaceNote,
  styleSpaceNote,
  toggleSpaceNoteItem,
} from "@/lib/actions/space-notes";
import { noteProgress, parseNoteBody, type NoteLine } from "@/lib/note-body";
import { NOTE_COLORS, SPACE_NOTE_REPLY_MAX, initialActionState, type ActionState, type SpaceNote } from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { notes: Dictionary["spaceNotes"]; common: Dictionary["common"]; someone: string };

type Props = {
  lang: Locale;
  note: SpaceNote;
  people: NotePerson[];
  agreements: NoteAgreement[];
  currentUserId: string;
  isOwner: boolean;
  copy: Copy;
};

/** Run a note action outside a form and toast its result. */
function useNoteAction() {
  const [pending, start] = useTransition();
  const run = (
    action: (prev: ActionState, formData: FormData) => Promise<ActionState>,
    fields: Record<string, string>,
    before?: () => void,
  ) =>
    start(async () => {
      before?.();
      const formData = new FormData();
      for (const [key, value] of Object.entries(fields)) formData.set(key, value);
      const result = await action(initialActionState, formData);
      if (result.status === "error" && result.message) toast.error(result.message);
      else if (result.status === "success" && result.message) toast.success(result.message);
    });
  return { pending, run };
}

/** One sticky note: text with tickable boxes, people, linked agreements and replies. */
export function NoteCard({ lang, note, people, agreements, currentUserId, isOwner, copy }: Props) {
  const t = copy.notes;
  const [editing, setEditing] = useState(false);
  const isAuthor = note.authorId === currentUserId;
  const isParticipant = note.participantIds.includes(currentUserId);
  const canDelete = isAuthor || (isOwner && note.visibility === "space");
  const style = NOTE_STYLE[note.color];
  const nameOf = (id: string) =>
    id === currentUserId ? t.you : (people.find((p) => p.id === id)?.name ?? copy.someone);
  const author = people.find((p) => p.id === note.authorId);
  const linked = note.agreementIds.flatMap((id) => agreements.filter((a) => a.id === id));
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
  const { pending, run } = useNoteAction();

  if (editing) {
    return (
      <div id={`note-${note.id}`} className="mb-3 break-inside-avoid scroll-mt-24">
        <NoteForm
          lang={lang}
          target={{ note }}
          people={people}
          agreements={agreements}
          currentUserId={currentUserId}
          copy={copy}
          onDone={() => setEditing(false)}
        />
      </div>
    );
  }

  const names = note.participantIds.map(nameOf);
  const audience =
    note.visibility === "space"
      ? names.length > 0
        ? { icon: UserPlus, label: t.withPeople.replace("{names}", names.join(", ")) }
        : { icon: Users, label: t.forSpace }
      : names.length > 0
        ? { icon: Lock, label: t.onlyPeople.replace("{names}", [nameOf(note.authorId), ...names].join(", ")) }
        : { icon: Lock, label: t.onlyAuthor };
  const AudienceIcon = audience.icon;

  return (
    <article
      id={`note-${note.id}`}
      aria-busy={pending || undefined}
      className={cn(
        "group/note relative mb-3 flex break-inside-avoid scroll-mt-24 flex-col gap-2.5 rounded-2xl border p-3.5 shadow-sm transition",
        "target:ring-3 target:ring-primary/60 hover:shadow-md",
        style.card,
      )}
    >
      <header className="flex items-start gap-2">
        <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-foreground/70">
          {note.pinned && (
            <span className="inline-flex shrink-0 items-center" title={t.pinnedSection}>
              <Pin className="size-3.5 fill-current" aria-hidden />
              <span className="sr-only">{t.pinnedSection}</span>
            </span>
          )}
          <AudienceIcon className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate" title={audience.label}>
            {audience.label}
          </span>
        </p>
        <div className="-mt-1 -mr-1 flex shrink-0 items-center">
          {isAuthor && (
            <>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={pending}
                aria-label={note.pinned ? t.unpin : t.pin}
                title={note.pinned ? t.unpin : t.pin}
                onClick={() => run(styleSpaceNote, { lang, noteId: note.id, pinned: note.pinned ? "off" : "on" })}
              >
                {note.pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
              </Button>
              <Popover>
                <PopoverTrigger
                  render={
                    <Button variant="ghost" size="icon-xs" aria-label={t.changeColor} title={t.changeColor}>
                      <Palette aria-hidden />
                    </Button>
                  }
                />
                <PopoverContent className="w-auto p-2" side="bottom" align="end">
                  <div className="flex gap-1.5" role="group" aria-label={t.changeColor}>
                    {NOTE_COLORS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={note.color === value}
                        aria-label={t.colors[value]}
                        title={t.colors[value]}
                        disabled={pending}
                        onClick={() => run(styleSpaceNote, { lang, noteId: note.id, color: value })}
                        className={cn(
                          "flex size-7 items-center justify-center rounded-full border-2 border-transparent outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          note.color === value && "border-foreground/60",
                          NOTE_STYLE[value].swatch,
                        )}
                      >
                        {note.color === value && <Check className="size-3.5" aria-hidden />}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={copy.common.edit}
                title={copy.common.edit}
                onClick={() => setEditing(true)}
              >
                <Pencil aria-hidden />
              </Button>
            </>
          )}
          {isParticipant && (
            <ConfirmAction
              action={leaveSpaceNote}
              fields={{ lang, noteId: note.id }}
              title={t.leaveTitle}
              description={t.leaveDescription}
              confirmLabel={t.leave}
              cancelLabel={copy.common.cancel}
              trigger={
                <Button variant="ghost" size="icon-xs" aria-label={t.leave} title={t.leave}>
                  <LogOut aria-hidden />
                </Button>
              }
            />
          )}
          {canDelete && (
            <ConfirmAction
              action={deleteSpaceNote}
              fields={{ lang, noteId: note.id }}
              title={t.deleteTitle}
              description={t.deleteDescription}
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
      </header>

      <NoteBody lang={lang} note={note} copy={copy} />

      {linked.length > 0 && (
        <ul aria-label={t.linkedAgreements} className="flex flex-wrap gap-1.5">
          {linked.map((agreement) => (
            <li key={agreement.id} className="max-w-full">
              <Link
                href={agreement.href}
                className="flex max-w-full items-center gap-1.5 rounded-full border border-foreground/10 bg-background/70 px-2 py-0.5 text-xs transition outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Link2 className="size-3 shrink-0 text-muted-foreground" aria-hidden />
                <span className={cn("size-1.5 shrink-0 rounded-full", agreement.dot)} aria-hidden />
                <span className="truncate">{agreement.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <footer className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-foreground/70">
        <PersonAvatar userId={note.authorId} avatar={author?.avatar} photo={author?.photo} className="size-5" />
        <span className="font-medium text-foreground/80">{nameOf(note.authorId)}</span>
        <span aria-hidden>·</span>
        <time dateTime={note.createdAt}>{date.format(new Date(note.createdAt))}</time>
        {note.editedAt && <span>({t.edited})</span>}
      </footer>

      <NoteReplies lang={lang} note={note} people={people} currentUserId={currentUserId} nameOf={nameOf} copy={copy} />
    </article>
  );
}

/** Text lines as paragraphs and "[ ]" lines as boxes anyone who sees the note can tick. */
function NoteBody({ lang, note, copy }: { lang: Locale; note: SpaceNote; copy: Copy }) {
  const t = copy.notes;
  const lines = parseNoteBody(note.body);
  const [shown, setShown] = useOptimistic(lines, (state: NoteLine[], change: { line: number; checked: boolean }) =>
    state.map((l) => (l.kind === "item" && l.line === change.line ? { ...l, checked: change.checked } : l)),
  );
  const { run } = useNoteAction();
  const progress = noteProgress(shown);

  // Consecutive text lines stay together in one paragraph.
  const blocks: ({ kind: "text"; text: string; key: number } | (NoteLine & { kind: "item" }))[] = [];
  shown.forEach((line, index) => {
    const last = blocks.at(-1);
    if (line.kind === "item") blocks.push(line);
    else if (last?.kind === "text") last.text += `\n${line.text}`;
    else blocks.push({ kind: "text", text: line.text, key: index });
  });

  return (
    <div className="flex flex-col gap-1">
      {blocks.map((block) =>
        block.kind === "text" ? (
          block.text.trim() ? (
            <p key={`t${block.key}`} className="text-sm whitespace-pre-wrap break-words">
              {block.text.replace(/^\n+|\n+$/g, "")}
            </p>
          ) : null
        ) : (
          <label key={`i${block.line}`} className="flex cursor-pointer items-start gap-2 rounded-md py-0.5 text-sm">
            <input
              type="checkbox"
              checked={block.checked}
              aria-label={t.itemLabel.replace("{text}", block.text)}
              onChange={(e) => {
                const checked = e.target.checked;
                run(
                  toggleSpaceNoteItem,
                  {
                    lang,
                    noteId: note.id,
                    line: String(block.line),
                    text: block.raw,
                    ...(checked ? { checked: "on" } : {}),
                  },
                  () => setShown({ line: block.line, checked }),
                );
              }}
              className={cn("mt-0.5 size-4 shrink-0", NOTE_STYLE[note.color].accent)}
            />
            <span className={cn("min-w-0 flex-1 break-words", block.checked && "text-foreground/50 line-through")}>
              {block.text}
            </span>
          </label>
        ),
      )}
      {progress && (
        <div className="mt-1 flex items-center gap-2 text-xs text-foreground/70">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
            <span
              className="block h-full rounded-full bg-foreground/50 transition-all"
              style={{ width: `${(progress.done / progress.total) * 100}%` }}
            />
          </span>
          <span className="tabular-nums">
            {t.progress.replace("{done}", String(progress.done)).replace("{total}", String(progress.total))}
          </span>
        </div>
      )}
    </div>
  );
}

function NoteReplies({
  lang,
  note,
  people,
  currentUserId,
  nameOf,
  copy,
}: {
  lang: Locale;
  note: SpaceNote;
  people: NotePerson[];
  currentUserId: string;
  nameOf: (id: string) => string;
  copy: Copy;
}) {
  const t = copy.notes;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const count = note.replies.length;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });

  return (
    <div className="border-t border-foreground/10 pt-2">
      <Button
        variant="ghost"
        size="xs"
        className="-ml-1.5 text-foreground/70"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <MessageCircle aria-hidden />
        {count === 0 ? t.reply : count === 1 ? t.repliesOne : t.repliesCount.replace("{count}", String(count))}
      </Button>
      {open && (
        <div id={panelId} className="mt-1.5 flex flex-col gap-2">
          {count > 0 && (
            <ul className="flex flex-col gap-1.5" aria-label={t.replies}>
              {note.replies.map((reply) => {
                const person = people.find((p) => p.id === reply.authorId);
                return (
                  <li key={reply.id} className="flex items-start gap-2 rounded-lg bg-background/60 px-2.5 py-1.5">
                    <PersonAvatar
                      userId={reply.authorId}
                      avatar={person?.avatar}
                      photo={person?.photo}
                      className="mt-0.5 size-5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-foreground/70">
                        <span className="font-medium text-foreground/80">{nameOf(reply.authorId)}</span>
                        {" · "}
                        <time dateTime={reply.createdAt}>{date.format(new Date(reply.createdAt))}</time>
                      </p>
                      <p className="text-sm whitespace-pre-wrap break-words">{reply.body}</p>
                    </div>
                    {reply.authorId === currentUserId && (
                      <ConfirmAction
                        action={deleteSpaceNoteReply}
                        fields={{ lang, replyId: reply.id }}
                        title={t.deleteReplyTitle}
                        description={t.deleteReplyDescription}
                        confirmLabel={copy.common.delete}
                        cancelLabel={copy.common.cancel}
                        trigger={
                          <Button variant="ghost" size="icon-xs" aria-label={copy.common.delete} title={copy.common.delete}>
                            <Trash2 aria-hidden />
                          </Button>
                        }
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <ReplyForm lang={lang} noteId={note.id} copy={copy} />
        </div>
      )}
    </div>
  );
}

function ReplyForm({ lang, noteId, copy }: { lang: Locale; noteId: string; copy: Copy }) {
  const t = copy.notes;
  const id = useId();
  const [state, action] = useActionState(addSpaceNoteReply, initialActionState);
  const [round, setRound] = useState(0);
  useActionToast(state, () => setRound((r) => r + 1));

  return (
    <form key={round} action={action} className="flex items-end gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="noteId" value={noteId} />
      <label htmlFor={id} className="sr-only">
        {t.replyLabel}
      </label>
      <textarea
        id={id}
        name="body"
        required
        rows={1}
        maxLength={SPACE_NOTE_REPLY_MAX}
        placeholder={t.replyPlaceholder}
        className="field-sizing-content max-h-40 min-h-8 min-w-0 flex-1 resize-none rounded-lg border border-foreground/10 bg-background/70 px-2.5 py-1.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      />
      <SubmitButton size="sm">{t.reply}</SubmitButton>
    </form>
  );
}
