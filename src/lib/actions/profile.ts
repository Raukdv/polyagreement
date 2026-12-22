"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { locales } from "@/i18n/config";
import { requireUser } from "@/lib/dal";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const profileSchema = z.object({
  first_name: z.string().min(1).max(80),
  last_name: z.string().max(80),
  preferred_language: z.enum(locales),
});

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = profileSchema.safeParse({
    first_name: str(formData, "first_name"),
    last_name: str(formData, "last_name"),
    preferred_language: str(formData, "preferred_language"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const values = {
    first_name: parsed.data.first_name,
    last_name: parsed.data.last_name || null,
    preferred_language: parsed.data.preferred_language,
  };

  // Keep auth metadata in step: a database trigger copies names from it
  // into profiles whenever the auth user changes.
  const { error: authError } = await supabase.auth.updateUser({ data: values });
  if (authError) return fail(dict.errors.generic);

  const { error } = await supabase.from("profiles").update(values).eq("id", userId);
  if (error) return fail(dict.errors.generic);

  // New language: move to the same page in that language (the proxy then
  // remembers it in the locale cookie).
  if (values.preferred_language !== lang) {
    redirect(`/${values.preferred_language}/profile`);
  }

  refresh();
  return ok(dict.profile.saved);
}
