"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { linkFromRelation } from "@/lib/links";
import { LINK_RELATIONS, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

/** Links an agreement to another of the same space. Whoever manages either of them can. */
export async function addLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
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
