"use server";

import { z } from "zod";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { requireUser } from "@/lib/dal";
import { TOUR_KEYS } from "@/lib/types";

const tourSchema = z.string().refine((key) => TOUR_KEYS.includes(key));

function toLocale(value: unknown): Locale {
  return hasLocale(value) ? value : defaultLocale;
}

/** A section's tutorial (by its key, see tourKey) was finished or closed; turnOff = "don't show tutorials again". */
export async function markTourSeen(lang: string, tour: string, turnOff: boolean): Promise<boolean> {
  const parsed = tourSchema.safeParse(tour);
  if (!parsed.success) return false;
  const { supabase } = await requireUser(toLocale(lang));
  const { data, error } = await supabase.rpc("mark_tour_seen", {
    p_tour: parsed.data,
    p_turn_off: turnOff === true,
  });
  return !error && data === "ok";
}

/** Turns every tutorial on again (forgetting what was seen) or off. */
export async function setToursEnabled(lang: string, enabled: boolean): Promise<boolean> {
  if (typeof enabled !== "boolean") return false;
  const { supabase } = await requireUser(toLocale(lang));
  const { data, error } = await supabase.rpc("set_tours_enabled", { p_enabled: enabled });
  return !error && data === "ok";
}
