"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/dal";
import {
  BOND_TEXT_MAX,
  BOND_TYPES,
  BOND_TYPES_MAX,
  bondTypesConflict,
  EXTERNAL_NAME_MAX,
  EXTERNAL_NOTE_MAX,
  type ActionState,
  type BondType,
} from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type DbError = { code?: string; message?: string };

/** Turns the database's errors about external people into messages for people. */
function externalError(dict: Dictionary, error: DbError, duplicate?: string): ActionState {
  const message = error.message ?? "";
  if (error.code === "23505") return fail(duplicate ?? dict.externals.duplicate);
  if (message.includes("too many external people")) return fail(dict.externals.tooMany);
  if (message.includes("principles apply")) return fail(dict.externals.notOnPrinciples);
  if (error.code === "42501") return fail(dict.errors.notAllowed);
  if (error.code === "P0002" || error.code === "23503") return fail(dict.errors.notFound);
  if (error.code === "23514" || error.code === "22023") return fail(dict.errors.invalid);
  return fail(dict.errors.generic);
}

const personFields = {
  name: z.string().min(1).max(EXTERNAL_NAME_MAX),
  note: z.string().max(EXTERNAL_NOTE_MAX),
};

/** Adds someone without an account to a space. Any member can. */
export async function createExternal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ spaceId: z.uuid(), ...personFields })
    .safeParse({ spaceId: str(formData, "spaceId"), name: str(formData, "name"), note: str(formData, "note") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase
    .from("external_people")
    .insert({ space_id: parsed.data.spaceId, name: parsed.data.name, note: parsed.data.note || null });
  if (error) return externalError(dict, error);

  refresh();
  return ok(dict.externals.added);
}

/** Renames an external person or changes the note. Whoever added them or the space owner. */
export async function updateExternal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z
    .object({ externalId: z.uuid(), ...personFields })
    .safeParse({ externalId: str(formData, "externalId"), name: str(formData, "name"), note: str(formData, "note") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("external_people")
    .update({ name: parsed.data.name, note: parsed.data.note || null })
    .eq("id", parsed.data.externalId)
    .select("id");
  if (error) return externalError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.externals.saved);
}

/** Deletes an external person, with their bonds and mentions. Whoever added them or the space owner. */
export async function deleteExternal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const externalId = z.uuid().safeParse(str(formData, "externalId"));
  if (!externalId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("external_people").delete().eq("id", externalId.data).select("id");
  if (error) return externalError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.externals.deleted);
}

const bondSchema = z.object({
  externalId: z.uuid(),
  types: z
    .array(z.enum(BOND_TYPES as [BondType, ...BondType[]]))
    .min(1)
    .max(BOND_TYPES_MAX),
  myName: z.string().max(BOND_TEXT_MAX),
});

/** Sets the signed-in person's own bond with an external person. */
export async function setExternalBond(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const types = [...new Set(formData.getAll("types").filter((v): v is string => typeof v === "string"))];
  const parsed = bondSchema.safeParse({
    externalId: str(formData, "externalId"),
    types,
    myName: str(formData, "myName"),
  });
  if (!parsed.success) return fail(types.length === 0 ? dict.bonds.needType : dict.errors.invalid);
  if (bondTypesConflict(parsed.data.types)) return fail(dict.bonds.kinConflict);

  const { supabase, userId } = await requireUser(lang);
  const values = { types: parsed.data.types, name: parsed.data.myName || null };

  // Update first, insert if there was none: an upsert would also try to
  // update external_id, which people may not change.
  const { data: updated, error: updateError } = await supabase
    .from("external_bonds")
    .update(values)
    .eq("external_id", parsed.data.externalId)
    .eq("user_id", userId)
    .select("external_id");
  if (updateError) return externalError(dict, updateError);

  if (!updated?.length) {
    const { error } = await supabase.from("external_bonds").insert({ external_id: parsed.data.externalId, ...values });
    if (error) return externalError(dict, error);
  }

  refresh();
  return ok(dict.bonds.saved);
}

/** Removes the signed-in person's bond with an external person. */
export async function removeExternalBond(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const externalId = z.uuid().safeParse(str(formData, "externalId"));
  if (!externalId.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data, error } = await supabase
    .from("external_bonds")
    .delete()
    .eq("external_id", externalId.data)
    .eq("user_id", userId)
    .select("external_id");
  if (error) return externalError(dict, error);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok(dict.bonds.removed);
}

const mentionSchema = z.object({ agreementId: z.uuid(), externalId: z.uuid() });

/** Marks that an agreement affects an external person. Author, space owner or people involved. */
export async function addAgreementExternal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = mentionSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    externalId: str(formData, "externalId"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase
    .from("agreement_external_people")
    .insert({ agreement_id: parsed.data.agreementId, external_id: parsed.data.externalId });
  if (error) return externalError(dict, error, dict.externals.alreadyAffected);

  refresh();
  return ok();
}

/** Removes an external person from what an agreement affects. */
export async function removeAgreementExternal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = mentionSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    externalId: str(formData, "externalId"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreement_external_people")
    .delete()
    .eq("agreement_id", parsed.data.agreementId)
    .eq("external_id", parsed.data.externalId)
    .select("external_id");
  if (error) return externalError(dict, error);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok();
}
