"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { linkFromRelation } from "@/lib/links";
import { LINK_RELATIONS, SAFE_WORDS_MAX, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

/** Links an agreement to another of the same space. Whoever manages either of them can. */
export async function addLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  if (str(formData, "kind") === "safe_words") return addSafeWordLinks(formData);
  const parsed = z
    .object({ agreementId: z.uuid(), targetId: z.uuid(), relation: z.enum(LINK_RELATIONS) })
    .refine((v) => v.agreementId !== v.targetId)
    .safeParse({
      agreementId: str(formData, "agreementId"),
      targetId: str(formData, "targetId"),
      relation: str(formData, "relation"),
    });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase
    .from("agreement_links")
    .insert(linkFromRelation(parsed.data.agreementId, parsed.data.targetId, parsed.data.relation));
  if (error) {
    if (error.code === "23505") return fail(dict.links.duplicate);
    if (error.code === "42501") return fail(dict.errors.notAllowed);
    if (error.code === "P0002" || error.code === "23503") return fail(dict.errors.notFound);
    if (error.code === "22023" || error.code === "23514") return fail(dict.errors.invalid);
    return fail(dict.errors.generic);
  }

  refresh();
  return ok(dict.links.added);
}

/** Removes a link. Whoever manages either agreement, or whoever created it. */
export async function removeLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const linkId = z.uuid().safeParse(str(formData, "linkId"));
  if (!linkId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("agreement_links").delete().eq("id", linkId.data).select("id");
  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.links.removed);
}

/**
 * Links one or more safe words to a negotiable or non-negotiable agreement.
 * Whoever manages the agreement can (RLS); the database checks category and
 * space. All or none: one row that fails rejects the rest.
 */
async function addSafeWordLinks(formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ agreementId: z.uuid(), safeWordIds: z.array(z.uuid()).min(1).max(SAFE_WORDS_MAX) })
    .safeParse({
      agreementId: str(formData, "agreementId"),
      safeWordIds: [...new Set(formData.getAll("safeWordIds").filter((v) => typeof v === "string"))],
    });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase
    .from("agreement_safe_words")
    .insert(parsed.data.safeWordIds.map((id) => ({ agreement_id: parsed.data.agreementId, safe_word_id: id })));
  if (error) {
    if (error.code === "23505") return fail(dict.safeWords.alreadyLinked);
    if (error.message === "safe_words_off") return fail(dict.errors.moduleOff);
    if (error.code === "42501") return fail(dict.errors.notAllowed);
    if (error.code === "P0002" || error.code === "23503") return fail(dict.errors.notFound);
    if (error.code === "22023" || error.code === "23514") return fail(dict.errors.invalid);
    return fail(dict.errors.generic);
  }

  refresh();
  return ok(parsed.data.safeWordIds.length === 1 ? dict.safeWords.linked : dict.safeWords.linkedMany);
}

/** Unlinks a safe word from an agreement. Whoever manages the agreement, or whoever linked it. */
export async function removeSafeWordLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ agreementId: z.uuid(), safeWordId: z.uuid() })
    .safeParse({ agreementId: str(formData, "agreementId"), safeWordId: str(formData, "safeWordId") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreement_safe_words")
    .delete()
    .eq("agreement_id", parsed.data.agreementId)
    .eq("safe_word_id", parsed.data.safeWordId)
    .select("agreement_id");
  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.safeWords.unlinked);
}
