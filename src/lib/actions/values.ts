"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/dal";
import { STANCE_COMMENT_MAX, STANCES, VALUE_CATALOG, VALUE_LABEL_MAX, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type DbError = { code?: string; message?: string };

/** Turns the database's value and stance errors into messages for people. */
function valuesError(dict: Dictionary, error: DbError): ActionState {
  const message = error.message ?? "";
  if (error.code === "23505") return fail(dict.values.alreadyTagged);
  if (message.includes("too many custom tags")) return fail(dict.values.tooManyCustom);
  if (message.includes("too many tags")) return fail(dict.values.tooManyTags);
  if (message.includes("only principles")) return fail(dict.values.onlyPrinciples);
  if (error.code === "42501") return fail(dict.errors.notAllowed);
  if (error.code === "P0002" || error.code === "23503") return fail(dict.errors.notFound);
  return fail(dict.errors.generic);
}

const addSchema = z.union([
  z.object({ agreementId: z.uuid(), catalogKey: z.enum(VALUE_CATALOG), customTagId: z.literal("") }),
  z.object({ agreementId: z.uuid(), catalogKey: z.literal(""), customTagId: z.uuid() }),
]);

/** Tags a principle with a catalog value or a custom tag of its space. Any member can. */
export async function addValueTag(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = addSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    catalogKey: str(formData, "catalogKey"),
    customTagId: str(formData, "customTagId"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.from("agreement_value_tags").insert({
    agreement_id: parsed.data.agreementId,
    catalog_key: parsed.data.catalogKey || null,
    custom_tag_id: parsed.data.customTagId || null,
  });
  if (error) return valuesError(dict, error);

  refresh();
  return ok();
}

/** Removes a value from a principle. Any member can. */
export async function removeValueTag(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const tagId = z.uuid().safeParse(str(formData, "tagId"));
  if (!tagId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("agreement_value_tags").delete().eq("id", tagId.data).select("id");
  if (error) return valuesError(dict, error);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok();
}

const createSchema = z.object({
  spaceId: z.uuid(),
  agreementId: z.uuid(),
  label: z.string().min(1).max(VALUE_LABEL_MAX),
});

/**
 * Creates a custom value tag in the space and puts it on the principle. If the
 * space already has a tag with that name, that one is used.
 */
export async function createValueTag(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = createSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    agreementId: str(formData, "agreementId"),
    label: str(formData, "label").replace(/\s+/g, " "),
  });
  if (!parsed.success) return fail(dict.values.labelInvalid.replace("{max}", String(VALUE_LABEL_MAX)));

  const { supabase } = await requireUser(lang);
  // At most 30 per space: compare here (same rule as the unique index).
  const { data: tags } = await supabase
    .from("space_value_tags")
    .select("id, label")
    .eq("space_id", parsed.data.spaceId);
  const wanted = parsed.data.label.toLocaleLowerCase();
  const existing = (tags ?? []).find((t) => (t.label as string).trim().toLocaleLowerCase() === wanted);

  let tagId = existing?.id as string | undefined;
  if (!tagId) {
    const { data: created, error } = await supabase
      .from("space_value_tags")
      .insert({ space_id: parsed.data.spaceId, label: parsed.data.label })
      .select("id")
      .single();
    if (error || !created) return valuesError(dict, error ?? {});
    tagId = created.id as string;
  }

  const { error } = await supabase
    .from("agreement_value_tags")
    .insert({ agreement_id: parsed.data.agreementId, custom_tag_id: tagId });
  if (error) {
    refresh();
    return valuesError(dict, error);
  }

  refresh();
  return ok(dict.values.tagCreated);
}

/** Deletes a custom tag of the space (and removes it from every principle). Its creator or the space owner can. */
export async function deleteValueTag(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const tagId = z.uuid().safeParse(str(formData, "tagId"));
  if (!tagId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("space_value_tags").delete().eq("id", tagId.data).select("id");
  if (error) return valuesError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.values.tagDeleted);
}

const stanceSchema = z.object({
  agreementId: z.uuid(),
  stance: z.enum(STANCES),
  comment: z.string().max(STANCE_COMMENT_MAX),
});

/** Saves the signed-in person's stance on a principle (one per person). */
export async function setStance(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = stanceSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    stance: str(formData, "stance"),
    comment: str(formData, "comment"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  // "Agree" needs no comment; keep one only for nuances and disagreement.
  const comment = parsed.data.stance === "share" ? null : parsed.data.comment || null;

  // Update first, insert if there was none: an upsert would also try to
  // update agreement_id, which people may not change.
  const { data: updated, error: updateError } = await supabase
    .from("principle_stances")
    .update({ stance: parsed.data.stance, comment })
    .eq("agreement_id", parsed.data.agreementId)
    .eq("user_id", userId)
    .select("agreement_id");
  if (updateError) return valuesError(dict, updateError);

  if (!updated?.length) {
    const { error } = await supabase
      .from("principle_stances")
      .insert({ agreement_id: parsed.data.agreementId, stance: parsed.data.stance, comment });
    if (error) return valuesError(dict, error);
  }

  refresh();
  return ok(dict.values.stanceSaved);
}

/** Removes the signed-in person's stance on a principle. */
export async function clearStance(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const agreementId = z.uuid().safeParse(str(formData, "agreementId"));
  if (!agreementId.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { error } = await supabase
    .from("principle_stances")
    .delete()
    .eq("agreement_id", agreementId.data)
    .eq("user_id", userId);
  if (error) return valuesError(dict, error);

  refresh();
  return ok(dict.values.stanceCleared);
}
