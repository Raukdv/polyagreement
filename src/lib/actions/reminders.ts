"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { REMINDER_FREQUENCIES, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const saveSchema = z.object({
  spaceId: z.uuid(),
  frequency: z.coerce
    .number()
    .int()
    .refine((n) => (REMINDER_FREQUENCIES as readonly number[]).includes(n)),
  title: z.string().max(80),
});

/**
 * Turns on or updates the signed-in person's reminder for a space. The
 * database computes the schedule; RLS limits it to their own row in a
 * space they belong to.
 */
export async function saveReminder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = saveSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    frequency: str(formData, "frequency"),
    title: str(formData, "title"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const values = { frequency_days: parsed.data.frequency, title: parsed.data.title || null };

  const { data: updated, error: updateError } = await supabase
    .from("space_reminders")
    .update(values)
    .eq("space_id", parsed.data.spaceId)
    .eq("user_id", userId)
    .select("space_id");
  if (updateError) return fail(dict.errors.generic);

  if (updated?.length) {
    refresh();
    return ok(dict.reminders.saved);
  }

  const { error } = await supabase.from("space_reminders").insert({ space_id: parsed.data.spaceId, ...values });
  if (error) return fail(error.code === "42501" ? dict.errors.notAllowed : dict.errors.generic);

  refresh();
  return ok(dict.reminders.enabled);
}

export async function deleteReminder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const spaceId = z.uuid().safeParse(str(formData, "spaceId"));
  if (!spaceId.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { error } = await supabase
    .from("space_reminders")
    .delete()
    .eq("space_id", spaceId.data)
    .eq("user_id", userId);
  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(dict.reminders.disabled);
}
