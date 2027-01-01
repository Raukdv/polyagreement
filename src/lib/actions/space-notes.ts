"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/dal";
import { normalizeNoteBody } from "@/lib/note-body";
import {
  AGREEMENT_VISIBILITIES,
  NOTE_COLORS,
  SPACE_NOTE_LINKS_MAX,
  SPACE_NOTE_MAX,
  SPACE_NOTE_REPLY_MAX,
  type ActionState,
} from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type DbError = { code?: string; message?: string };

/** Turns the database's errors about notes into messages for people. */
function noteError(dict: Dictionary, error: DbError): ActionState {
  const message = error.message ?? "";
  if (message === "notes_full") return fail(dict.spaceNotes.full);
  if (message === "replies_full") return fail(dict.spaceNotes.repliesFull);
  if (message === "links_full") return fail(dict.spaceNotes.linksFull);
  if (message === "note_changed") return fail(dict.spaceNotes.changed);
  if (error.code === "42501") return fail(dict.errors.notAllowed);
  if (error.code === "P0002" || error.code === "23503") return fail(dict.errors.notFound);
  if (error.code === "23514" || error.code === "22023") return fail(dict.errors.invalid);
  return fail(dict.errors.generic);
}

/** Repeated uuid fields, without repeats. */
function ids(formData: FormData, key: string): string[] {
  return [...new Set(formData.getAll(key).filter((v): v is string => typeof v === "string"))];
}

const bodySchema = z.string().min(1).max(SPACE_NOTE_MAX);
const fieldsSchema = z.object({
  body: bodySchema,
  visibility: z.enum(AGREEMENT_VISIBILITIES),
  color: z.enum(NOTE_COLORS),
  pinned: z.boolean(),
  people: z.array(z.uuid()).max(100),
  agreements: z.array(z.uuid()).max(SPACE_NOTE_LINKS_MAX),
});

function noteFields(formData: FormData) {
  return {
    body: normalizeNoteBody(String(formData.get("body") ?? "")),
    visibility: str(formData, "visibility"),
    color: str(formData, "color"),
    pinned: formData.get("pinned") === "on",
    people: ids(formData, "people"),
    agreements: ids(formData, "agreements"),
  };
}

export async function createSpaceNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = fieldsSchema.extend({ spaceId: z.uuid() }).safeParse({
    spaceId: str(formData, "spaceId"),
    ...noteFields(formData),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data: note, error } = await supabase
    .from("space_notes")
    .insert({
      space_id: parsed.data.spaceId,
      body: parsed.data.body,
      visibility: parsed.data.visibility,
      color: parsed.data.color,
      pinned: parsed.data.pinned,
    })
    .select("id")
    .single();
  if (error || !note) return error ? noteError(dict, error) : fail(dict.errors.generic);

  // People get their notice from the database; the author is never added.
  const people = parsed.data.people.filter((id) => id !== userId);
  if (people.length > 0) {
    const { error: peopleError } = await supabase
      .from("space_note_participants")
      .insert(people.map((user_id) => ({ note_id: note.id, user_id })));
    if (peopleError) {
      refresh();
      return noteError(dict, peopleError);
    }
  }
  if (parsed.data.agreements.length > 0) {
    const { error: linkError } = await supabase
      .from("space_note_agreements")
      .insert(parsed.data.agreements.map((agreement_id) => ({ note_id: note.id, agreement_id })));
    if (linkError) {
      refresh();
      return noteError(dict, linkError);
    }
  }

  refresh();
  return ok(dict.spaceNotes.created);
}

export async function updateSpaceNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = fieldsSchema.extend({ noteId: z.uuid() }).safeParse({
    noteId: str(formData, "noteId"),
    ...noteFields(formData),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const noteId = parsed.data.noteId;
  const { data, error } = await supabase
    .from("space_notes")
    .update({
      body: parsed.data.body,
      visibility: parsed.data.visibility,
      color: parsed.data.color,
      pinned: parsed.data.pinned,
    })
    .eq("id", noteId)
    .select("id");
  if (error) return noteError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  // People and links: add what is new, remove what was unticked.
  const [{ data: people }, { data: links }] = await Promise.all([
    supabase.from("space_note_participants").select("user_id").eq("note_id", noteId),
    supabase.from("space_note_agreements").select("agreement_id").eq("note_id", noteId),
  ]);
  const wantedPeople = new Set(parsed.data.people.filter((id) => id !== userId));
  const currentPeople = new Set((people ?? []).map((p) => p.user_id));
  const wantedLinks = new Set(parsed.data.agreements);
  const currentLinks = new Set((links ?? []).map((l) => l.agreement_id));

  const addPeople = [...wantedPeople].filter((id) => !currentPeople.has(id));
  const dropPeople = [...currentPeople].filter((id) => !wantedPeople.has(id));
  const addLinks = [...wantedLinks].filter((id) => !currentLinks.has(id));
  // Links to agreements the author can't see aren't in the form: keep them.
  const visible = new Set(ids(formData, "visibleAgreements"));
  const dropLinks = [...currentLinks].filter((id) => !wantedLinks.has(id) && visible.has(id));

  const steps = [
    dropPeople.length > 0
      ? supabase.from("space_note_participants").delete().eq("note_id", noteId).in("user_id", dropPeople)
      : null,
    dropLinks.length > 0
      ? supabase.from("space_note_agreements").delete().eq("note_id", noteId).in("agreement_id", dropLinks)
      : null,
  ];
  for (const step of steps) {
    if (!step) continue;
    const { error: stepError } = await step;
    if (stepError) {
      refresh();
      return noteError(dict, stepError);
    }
  }
  if (addPeople.length > 0) {
    const { error: addError } = await supabase
      .from("space_note_participants")
      .insert(addPeople.map((user_id) => ({ note_id: noteId, user_id })));
    if (addError) {
      refresh();
      return noteError(dict, addError);
    }
  }
  if (addLinks.length > 0) {
    const { error: addError } = await supabase
      .from("space_note_agreements")
      .insert(addLinks.map((agreement_id) => ({ note_id: noteId, agreement_id })));
    if (addError) {
      refresh();
      return noteError(dict, addError);
    }
  }

  refresh();
  return ok(dict.spaceNotes.updated);
}

/** Pin or colour, from the note's own buttons (author only, by RLS). */
export async function styleSpaceNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const noteId = z.uuid().safeParse(str(formData, "noteId"));
  const pinned = formData.get("pinned");
  const color = z.enum(NOTE_COLORS).optional().safeParse(formData.get("color") ?? undefined);
  if (!noteId.success || !color.success || (pinned === null && !color.data)) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const change = pinned !== null ? { pinned: pinned === "on" } : { color: color.data };
  const { data, error } = await supabase.from("space_notes").update(change).eq("id", noteId.data).select("id");
  if (error) return noteError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  if (pinned !== null) return ok(pinned === "on" ? dict.spaceNotes.pinnedDone : dict.spaceNotes.unpinnedDone);
  return ok(dict.spaceNotes.colorDone);
}

/** Tick or untick one checklist item (anyone who can see the note). */
export async function toggleSpaceNoteItem(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({
      noteId: z.uuid(),
      line: z.coerce.number().int().min(1).max(SPACE_NOTE_MAX),
      text: z.string().max(SPACE_NOTE_MAX),
      checked: z.boolean(),
    })
    .safeParse({
      noteId: str(formData, "noteId"),
      line: str(formData, "line"),
      // As stored (not trimmed): the database compares it with the line.
      text: String(formData.get("text") ?? ""),
      checked: formData.get("checked") === "on",
    });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("toggle_space_note_item", {
    p_note_id: parsed.data.noteId,
    p_line: parsed.data.line,
    p_text: parsed.data.text,
    p_checked: parsed.data.checked,
  });
  if (error) return noteError(dict, error);

  refresh();
  return ok();
}

export async function deleteSpaceNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const noteId = z.uuid().safeParse(str(formData, "noteId"));
  if (!noteId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("space_notes").delete().eq("id", noteId.data).select("id");
  if (error) return noteError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.spaceNotes.deleted);
}

/** Someone added to a note takes themselves off it. */
export async function leaveSpaceNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const noteId = z.uuid().safeParse(str(formData, "noteId"));
  if (!noteId.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data, error } = await supabase
    .from("space_note_participants")
    .delete()
    .eq("note_id", noteId.data)
    .eq("user_id", userId)
    .select("note_id");
  if (error) return noteError(dict, error);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok(dict.spaceNotes.left);
}

export async function addSpaceNoteReply(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ noteId: z.uuid(), body: z.string().min(1).max(SPACE_NOTE_REPLY_MAX) })
    .safeParse({ noteId: str(formData, "noteId"), body: normalizeNoteBody(String(formData.get("body") ?? "")) });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase
    .from("space_note_replies")
    .insert({ note_id: parsed.data.noteId, body: parsed.data.body });
  if (error) return noteError(dict, error);

  refresh();
  return ok(dict.spaceNotes.replied);
}

export async function deleteSpaceNoteReply(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const replyId = z.uuid().safeParse(str(formData, "replyId"));
  if (!replyId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("space_note_replies").delete().eq("id", replyId.data).select("id");
  if (error) return noteError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.spaceNotes.replyDeleted);
}
