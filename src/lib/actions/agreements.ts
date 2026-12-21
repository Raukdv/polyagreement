"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { AGREEMENT_CATEGORIES, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const contentSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(4000),
});

const createSchema = contentSchema.extend({
  spaceId: z.uuid(),
  category: z.enum(AGREEMENT_CATEGORIES),
});

const updateSchema = contentSchema.extend({
  agreementId: z.uuid(),
});

export async function createAgreement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = createSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    category: str(formData, "category"),
    title: str(formData, "title"),
    description: str(formData, "description"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { error } = await supabase.from("agreements").insert({
    space_id: parsed.data.spaceId,
    author_id: userId,
    category: parsed.data.category,
    title: parsed.data.title,
    description: parsed.data.description || null,
  });

  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(dict.agreements.created);
}

export async function updateAgreement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = updateSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    title: str(formData, "title"),
    description: str(formData, "description"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreements")
    .update({ title: parsed.data.title, description: parsed.data.description || null })
    .eq("id", parsed.data.agreementId)
    .select("id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok(dict.agreements.updated);
}

export async function deleteAgreement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const agreementId = z.uuid().safeParse(str(formData, "agreementId"));
  if (!agreementId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreements")
    .delete()
    .eq("id", agreementId.data)
    .select("id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notFound);

  refresh();
  return ok(dict.agreements.deleted);
}
