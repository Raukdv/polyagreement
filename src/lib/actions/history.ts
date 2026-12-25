"use server";

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getAgreementHistory, requireUser } from "@/lib/dal";
import type { ActionState, AgreementHistoryEvent } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

/** "I agree": confirms the current text of an agreement the person is in. */
export async function confirmAgreement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const agreementId = z.uuid().safeParse(str(formData, "agreementId"));
  if (!agreementId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("confirm_agreement", { p_agreement_id: agreementId.data });
  if (error) {
    if (error.code === "42501") return fail(dict.errors.notAllowed);
    if (error.code === "P0002") return fail(dict.errors.notFound);
    return fail(dict.errors.generic);
  }

  refresh();
  return ok(data === true ? dict.history.allConfirmed : dict.history.confirmedToast);
}

/** Back to an earlier version (title and details); only the author. */
export async function restoreAgreementVersion(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const versionId = z.uuid().safeParse(str(formData, "versionId"));
  if (!versionId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("restore_agreement_version", { p_history_id: versionId.data });
  if (error) {
    if (error.code === "55006") return fail(dict.history.restoreLocked);
    if (error.code === "22023") return fail(dict.history.restoreSame);
    if (error.code === "42501") return fail(dict.errors.notAllowed);
    if (error.code === "P0002") return fail(dict.errors.notFound);
    return fail(dict.errors.generic);
  }

  refresh();
  return ok(dict.history.restored);
}

export type HistoryResult = { ok: true; events: AgreementHistoryEvent[] } | { ok: false; message: string };

/** Loads one agreement's history when its panel opens. */
export async function loadAgreementHistory(lang: string, agreementId: string): Promise<HistoryResult> {
  const locale = hasLocale(lang) ? lang : defaultLocale;
  try {
    return { ok: true, events: await getAgreementHistory(locale, agreementId) };
  } catch (error) {
    // Signed out: let the redirect to the login page through.
    unstable_rethrow(error);
    return { ok: false, message: getDictionary(locale).errors.generic };
  }
}
