"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { ROUND_ANSWERS, ROUND_COMMENT_MAX, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

/** Starts a check-in in a space; the database notifies the other members. */
export async function startRound(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.round;
  const spaceId = z.uuid().safeParse(str(formData, "spaceId"));
  if (!spaceId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("start_space_round", { p_space_id: spaceId.data });
  if (error?.message === "round_open") return fail(t.openError);
  if (error?.message === "round_empty") return fail(t.emptyError);
  if (error?.code === "42501") return fail(dict.errors.notAllowed);
  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(t.startedToast);
}

const answerSchema = z.object({
  roundId: z.uuid(),
  agreementId: z.uuid(),
  answer: z.enum(ROUND_ANSWERS),
  comment: z.string().trim().max(ROUND_COMMENT_MAX),
});

/** Saves or changes the signed-in person's answer; the last one closes the round. */
export async function answerRound(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.round;
  const parsed = answerSchema.safeParse({
    roundId: str(formData, "roundId"),
    agreementId: str(formData, "agreementId"),
    answer: str(formData, "answer"),
    comment: str(formData, "comment"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("answer_space_round", {
    p_round_id: parsed.data.roundId,
    p_agreement_id: parsed.data.agreementId,
    p_answer: parsed.data.answer,
    p_comment: parsed.data.comment,
  });
  if (error?.message === "round_closed") return fail(t.closedError);
  if (error?.code === "42501") return fail(dict.errors.notAllowed);
  if (error?.code === "22023") return fail(dict.errors.invalid);
  if (error?.code === "P0002") return fail(dict.errors.notFound);
  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(data === true ? t.completed : t.saved);
}

/** Closes an open round: the person who started it or the space owner. */
export async function closeRound(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.round;
  const roundId = z.uuid().safeParse(str(formData, "roundId"));
  if (!roundId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("close_space_round", { p_round_id: roundId.data });
  if (error?.code === "42501") return fail(t.closeNotAllowed);
  if (error?.code === "P0002") return fail(t.closedError);
  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(t.closedToast);
}
