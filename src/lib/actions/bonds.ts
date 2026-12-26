"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/dal";
import { BOND_TEXT_MAX, BOND_TYPES, BOND_TYPES_MAX, bondTypesConflict, type ActionState, type BondType } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type DbError = { code?: string; message?: string };

function bondError(dict: Dictionary, error: DbError): ActionState {
  if (error.code === "42501") return fail(dict.errors.notAllowed);
  if (error.code === "P0002") return fail(dict.errors.notFound);
  if (error.code === "23514" || error.code === "22023") return fail(dict.errors.invalid);
  return fail(dict.errors.generic);
}

const setSchema = z.object({
  spaceId: z.uuid(),
  otherId: z.uuid(),
  types: z
    .array(z.enum(BOND_TYPES as [BondType, ...BondType[]]))
    .min(1)
    .max(BOND_TYPES_MAX),
  label: z.string().max(BOND_TEXT_MAX),
  myName: z.string().max(BOND_TEXT_MAX),
});

/** Sets the bond between the signed-in person and another member. The database checks both are members. */
export async function setBond(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const types = [...new Set(formData.getAll("types").filter((v): v is string => typeof v === "string"))];
  const parsed = setSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    otherId: str(formData, "otherId"),
    types,
    label: str(formData, "label"),
    myName: str(formData, "myName"),
  });
  if (!parsed.success) {
    return fail(types.length === 0 ? dict.bonds.needType : dict.errors.invalid);
  }
  if (bondTypesConflict(parsed.data.types)) {
    return fail(dict.bonds.kinConflict);
  }

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("set_member_bond", {
    p_space_id: parsed.data.spaceId,
    p_other_id: parsed.data.otherId,
    p_types: parsed.data.types,
    // Left out when empty: the function's default (null) applies.
    p_label: parsed.data.label || undefined,
    p_my_name: parsed.data.myName || undefined,
  });
  if (error) return bondError(dict, error);

  refresh();
  return ok(dict.bonds.saved);
}

/** Removes the bond between the signed-in person and another member. */
export async function removeBond(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z.object({ spaceId: z.uuid(), otherId: z.uuid() }).safeParse({
    spaceId: str(formData, "spaceId"),
    otherId: str(formData, "otherId"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("remove_member_bond", {
    p_space_id: parsed.data.spaceId,
    p_other_id: parsed.data.otherId,
  });
  if (error) return bondError(dict, error);

  refresh();
  return ok(dict.bonds.removed);
}
