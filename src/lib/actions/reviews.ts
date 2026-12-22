"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { buildReviewInput, isReviewConfigured, ReviewError, reviewModel, runReview } from "@/lib/ai/review";
import { getSpace, requireUser } from "@/lib/dal";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

/**
 * Reviews the space's agreements with AI for the signed-in person.
 * Nothing changed since their last review → the saved one stays, at no cost.
 * Otherwise the database reserves one of their 5 daily reviews first, so the
 * provider is never called beyond the quota.
 */
export async function reviewSpace(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.review;
  const spaceId = z.uuid().safeParse(str(formData, "spaceId"));
  if (!spaceId.success) return fail(dict.errors.invalid);

  if (!isReviewConfigured()) return fail(t.notConfigured);

  const { supabase, userId } = await requireUser(lang);
  const space = await getSpace(lang, spaceId.data);
  if (space.agreements.length === 0) return fail(t.empty);

  const input = buildReviewInput(space.agreements, lang);

  const { data: latest } = await supabase
    .from("space_reviews")
    .select("content_hash")
    .eq("space_id", space.id)
    .eq("user_id", userId)
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest?.content_hash === input.hash) return ok(t.unchanged);

  const { data: reviewId, error: startError } = await supabase.rpc("start_space_review", {
    p_space_id: space.id,
    p_content_hash: input.hash,
    p_lang: lang,
  });
  if (startError || typeof reviewId !== "string") {
    if (startError?.message === "review_quota") return fail(t.quota);
    if (startError?.message === "review_global_quota") return fail(t.globalQuota);
    if (startError?.code === "42501") return fail(dict.errors.notAllowed);
    return fail(dict.errors.generic);
  }

  try {
    const result = await runReview(input, lang);
    const { data: saved, error } = await supabase.rpc("finish_space_review", {
      p_review_id: reviewId,
      p_model: reviewModel(),
      p_result: result,
    });
    if (error || saved !== true) return fail(dict.errors.generic);
    refresh();
    return ok(result.issues.length ? t.done : t.doneClean);
  } catch (error) {
    // A failed review does not count toward the quota.
    await supabase.rpc("finish_space_review", { p_review_id: reviewId, p_model: reviewModel(), p_result: null });
    const code = error instanceof ReviewError ? error.code : "failed";
    if (code === "not_configured") return fail(t.notConfigured);
    if (code === "busy") return fail(t.busy);
    return fail(t.failed);
  }
}
