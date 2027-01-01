"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { spaceCategories, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";
import { insertTemplateAgreements, readTemplateChoice } from "./template-rows";

const spaceIdSchema = z.uuid();

/** Adds the chosen agreements of a template to an existing space (any member can). */
export async function applyTemplate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const spaceId = spaceIdSchema.safeParse(str(formData, "spaceId"));
  const choice = readTemplateChoice(formData);
  if (!spaceId.success || choice === "invalid") return fail(dict.errors.invalid);
  if (choice === null || choice.keys.length === 0) return fail(dict.templates.noneChecked);

  const { supabase, userId } = await requireUser(lang);
  // Only the categories the space uses (RLS: members only).
  const { data: space } = await supabase.from("spaces").select("categories").eq("id", spaceId.data).maybeSingle();
  if (!space) return fail(dict.errors.generic);
  const added = await insertTemplateAgreements(supabase, userId, spaceId.data, lang, choice, spaceCategories(space.categories));
  if (added === null) return fail(dict.errors.generic);
  if (added === 0) return fail(dict.templates.noneChecked);

  refresh();
  return ok(added === 1 ? dict.templates.addedOne : dict.templates.added.replace("{n}", String(added)));
}
