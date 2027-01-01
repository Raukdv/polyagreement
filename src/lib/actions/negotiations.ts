"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n/get-dictionary";
import { requireUser } from "@/lib/dal";
import { AGREEMENT_DETAILS_MAX, AGREEMENT_NEEDS_MAX, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type DbError = { code?: string; message?: string } | null;

/** Turns the database's negotiation errors into messages for people. */
function negotiationError(dict: Dictionary, error: NonNullable<DbError>): ActionState {
  const message = error.message ?? "";
  if (error.code === "23505") return fail(dict.negotiation.alreadyOpen);
  if (message === "category_off") return fail(dict.errors.moduleOff);
  if (message.includes("does not change")) return fail(dict.negotiation.noChange);
  if (message.includes("at least two parties")) return fail(dict.negotiation.needsParties);
  if (message.includes("no longer open") || message.includes("not open")) return fail(dict.negotiation.notOpen);
  if (error.code === "42501") return fail(dict.errors.notAllowed);
  if (error.code === "P0002") return fail(dict.errors.notFound);
  return fail(dict.errors.generic);
}

const proposeSchema = z.object({
  agreementId: z.uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(AGREEMENT_DETAILS_MAX),
  needs: z.string().max(AGREEMENT_NEEDS_MAX),
  reason: z.string().max(1000),
  parentId: z.uuid().nullable(),
});

export async function proposeNegotiation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = proposeSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    needs: str(formData, "needs"),
    reason: str(formData, "reason"),
    parentId: str(formData, "parentId") || null,
  });
  // The proposal is the whole new text: without the field it would empty it.
  if (!parsed.success || !formData.has("needs")) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("propose_negotiation", {
    p_agreement_id: parsed.data.agreementId,
    p_title: parsed.data.title,
    p_description: parsed.data.description,
    p_needs: parsed.data.needs,
    p_reason: parsed.data.reason,
    p_parent_id: parsed.data.parentId ?? undefined,
  });
  if (error) return negotiationError(dict, error);

  refresh();
  return ok(dict.negotiation.sent);
}

const voteSchema = z.object({
  requestId: z.uuid(),
  decision: z.enum(["accept", "reject"]),
  comment: z.string().max(1000),
});

export async function voteNegotiation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = voteSchema.safeParse({
    requestId: str(formData, "requestId"),
    decision: str(formData, "decision"),
    comment: str(formData, "comment"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("vote_negotiation", {
    p_request_id: parsed.data.requestId,
    p_decision: parsed.data.decision,
    p_comment: parsed.data.comment,
  });
  if (error) return negotiationError(dict, error);

  refresh();
  if (data === "accepted") return ok(dict.negotiation.applied);
  if (data === "rejected") return ok(dict.negotiation.rejected);
  return ok(dict.negotiation.accepted);
}

export async function withdrawNegotiation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const requestId = z.uuid().safeParse(str(formData, "requestId"));
  if (!requestId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("withdraw_negotiation", { p_request_id: requestId.data });
  if (error) return negotiationError(dict, error);

  refresh();
  return ok(dict.negotiation.withdrawn);
}
