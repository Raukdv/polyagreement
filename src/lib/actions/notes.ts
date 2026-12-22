"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const bodySchema = z.string().min(1).max(4000);

const createSchema = z.object({
  agreementId: z.uuid(),
  body: bodySchema,
  isPrivate: z.boolean(),
});

const updateSchema = z.object({
  noteId: z.uuid(),
  body: bodySchema,
});

export async function createNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = createSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    body: str(formData, "body"),
    isPrivate: formData.get("isPrivate") === "on",
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  // space_id is filled in by a database trigger from the agreement.
  const { error } = await supabase.from("agreement_notes").insert({
    agreement_id: parsed.data.agreementId,
    author_id: userId,
    body: parsed.data.body,
    is_private: parsed.data.isPrivate,
  });

  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(dict.notes.created);
}

export async function updateNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = updateSchema.safeParse({
    noteId: str(formData, "noteId"),
    body: str(formData, "body"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreement_notes")
    .update({ body: parsed.data.body })
    .eq("id", parsed.data.noteId)
    .select("id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok(dict.notes.updated);
}

export async function deleteNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const noteId = z.uuid().safeParse(str(formData, "noteId"));
  if (!noteId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreement_notes")
    .delete()
    .eq("id", noteId.data)
    .select("id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok(dict.notes.deleted);
}
