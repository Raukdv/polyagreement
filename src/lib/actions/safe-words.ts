"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/dal";
import { SAFE_WORD_DETAIL_MAX, SAFE_WORD_MAX, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type DbError = { code?: string; message?: string };

/** Turns the database's errors about safe words into messages for people. */
function safeWordError(dict: Dictionary, error: DbError): ActionState {
  if (error.code === "23505") return fail(dict.safeWords.duplicate);
  if (error.message === "safe_words_off") return fail(dict.errors.moduleOff);
  if (error.code === "54000") return fail(dict.safeWords.full);
  if (error.code === "42501") return fail(dict.errors.notAllowed);
  if (error.code === "P0002" || error.code === "23503") return fail(dict.errors.notFound);
  if (error.code === "23514" || error.code === "22023") return fail(dict.errors.invalid);
  return fail(dict.errors.generic);
}

const wordFields = {
  word: z.string().min(1).max(SAFE_WORD_MAX),
  detail: z.string().min(1).max(SAFE_WORD_DETAIL_MAX),
};

/** Adds a safe word to a space. Any member can. */
export async function createSafeWord(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ spaceId: z.uuid(), ...wordFields })
    .safeParse({ spaceId: str(formData, "spaceId"), word: str(formData, "word"), detail: str(formData, "detail") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase
    .from("safe_words")
    .insert({ space_id: parsed.data.spaceId, word: parsed.data.word, detail: parsed.data.detail });
  if (error) return safeWordError(dict, error);

  refresh();
  return ok(dict.safeWords.added);
}

/** Changes a safe word or its detail. Only whoever wrote it (RLS). */
export async function updateSafeWord(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ safeWordId: z.uuid(), ...wordFields })
    .safeParse({ safeWordId: str(formData, "safeWordId"), word: str(formData, "word"), detail: str(formData, "detail") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("safe_words")
    .update({ word: parsed.data.word, detail: parsed.data.detail })
    .eq("id", parsed.data.safeWordId)
    .select("id");
  if (error) return safeWordError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.safeWords.saved);
}

/** Deletes a safe word and its links. Whoever wrote it or the space owner (RLS). */
export async function deleteSafeWord(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const safeWordId = z.uuid().safeParse(str(formData, "safeWordId"));
  if (!safeWordId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("safe_words").delete().eq("id", safeWordId.data).select("id");
  if (error) return safeWordError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.safeWords.deleted);
}
