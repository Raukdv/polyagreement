"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/email-links";
import { logAuthError } from "@/lib/auth/log-error";
import { CONSENT_VERSION } from "@/lib/consent";
import { requireUser } from "@/lib/dal";
import type { ActionState } from "@/lib/types";
import { dictFor, fail } from "./shared";

/** Saves the acceptance of the current terms and privacy policy (the database stamps the time). */
export async function acceptConsent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  if (formData.get("consent") !== "on") return fail(dict.legal.consentRequired);

  const { supabase, userId } = await requireUser(lang);
  const { error } = await supabase.from("profiles").update({ consent_version: CONSENT_VERSION }).eq("id", userId);
  if (error) {
    logAuthError("accept consent", error);
    return fail(dict.errors.generic);
  }

  const next = safeNext(formData.get("next")?.toString());
  redirect(next ?? `/${lang}/spaces`);
}
