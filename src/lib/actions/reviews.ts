"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import {
  buildAgreementFixInput,
  buildConversationInput,
  buildReviewInput,
  buildValuesInput,
  isReviewConfigured,
  normalizeText,
  ReviewError,
  reviewModel,
  runAgreementFix,
  runConversationPrep,
  runReview,
  runValuesComparison,
} from "@/lib/ai/review";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getSpace, requireUser } from "@/lib/dal";
import { conversationMode, type ActionState, type AgreementFix, type ReviewFix, type ReviewResult } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];

/**
 * Reserves one of the person's 5 daily AI requests before calling the
 * provider. Returns the reserved row id, or the error to show.
 */
async function reserve(
  supabase: Supabase,
  dict: Dictionary,
  args: { spaceId: string; hash: string; lang: string; kind: "space" | "agreement" | "values" | "conversation" },
): Promise<{ id: string } | { error: ActionState }> {
  const { data, error } = await supabase.rpc("start_space_review", {
    p_space_id: args.spaceId,
    p_content_hash: args.hash,
    p_lang: args.lang,
    p_kind: args.kind,
  });
  if (!error && typeof data === "string") return { id: data };
  if (error?.message === "review_quota") return { error: fail(dict.review.quota) };
  if (error?.message === "review_global_quota") return { error: fail(dict.review.globalQuota) };
  if (error?.code === "42501") return { error: fail(dict.errors.notAllowed) };
  return { error: fail(dict.errors.generic) };
}

/** Releases a reserved request after a failure (it does not count) and says why. */
async function release(supabase: Supabase, dict: Dictionary, id: string, error: unknown): Promise<ActionState> {
  await supabase.rpc("finish_space_review", { p_review_id: id, p_model: reviewModel(), p_result: null });
  const code = error instanceof ReviewError ? error.code : "failed";
  if (code === "not_configured") return fail(dict.review.notConfigured);
  if (code === "busy") return fail(dict.review.busy);
  return fail(dict.review.failed);
}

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
    .eq("kind", "space")
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest?.content_hash === input.hash) return ok(t.unchanged);

  const reserved = await reserve(supabase, dict, { spaceId: space.id, hash: input.hash, lang, kind: "space" });
  if ("error" in reserved) return reserved.error;

  try {
    const result = await runReview(input, lang, space.agreements, space.links);
    const { data: saved, error } = await supabase.rpc("finish_space_review", {
      p_review_id: reserved.id,
      p_model: reviewModel(),
      p_result: result,
    });
    if (error || saved !== true) return fail(dict.errors.generic);
    refresh();
    return ok(result.issues.length ? t.done : t.doneClean);
  } catch (error) {
    return release(supabase, dict, reserved.id, error);
  }
}

const issueSchema = z.object({
  reviewId: z.uuid(),
  index: z.coerce.number().int().min(0).max(100),
});

/**
 * "Fix this agreement": for a spelling or clarity issue whose suggestion could
 * not be applied (for example, details too long to send whole in the space
 * review), sends that one agreement whole and stores the safe fixes. Only its
 * author can ask (only they could apply it); it uses one daily request, unless
 * the same text was already corrected.
 */
export async function fixAgreement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.review;
  const parsed = issueSchema.safeParse({ reviewId: str(formData, "reviewId"), index: str(formData, "index") });
  if (!parsed.success) return fail(dict.errors.invalid);
  if (!isReviewConfigured()) return fail(t.notConfigured);

  const { supabase, userId } = await requireUser(lang);
  const { data: review } = await supabase
    .from("space_reviews")
    .select("space_id, result")
    .eq("id", parsed.data.reviewId)
    .eq("kind", "space")
    .eq("status", "done")
    .maybeSingle();
  const issue = (review?.result as ReviewResult | undefined)?.issues?.[parsed.data.index];
  if (!review || !issue || issue.agreementIds.length !== 1) return fail(dict.errors.notFound);
  if (issue.type !== "spelling" && issue.type !== "clarity") return fail(dict.errors.invalid);

  const { data: agreement } = await supabase
    .from("agreements")
    .select("id, space_id, author_id, title, description")
    .eq("id", issue.agreementIds[0])
    .maybeSingle();
  if (!agreement || agreement.space_id !== review.space_id) return fail(t.removedError);
  if (agreement.author_id !== userId) return fail(t.onlyAuthor);

  const input = buildAgreementFixInput(agreement, issue.type);

  const { data: cached } = await supabase
    .from("space_reviews")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "agreement")
    .eq("status", "done")
    .eq("content_hash", input.hash)
    .limit(1)
    .maybeSingle();
  if (cached) return ok(t.fixUnchanged);

  const reserved = await reserve(supabase, dict, {
    spaceId: agreement.space_id,
    hash: input.hash,
    lang,
    kind: "agreement",
  });
  if ("error" in reserved) return reserved.error;

  try {
    const fixes = await runAgreementFix(input);
    const result: AgreementFix["result"] = { agreementId: agreement.id, type: issue.type, fixes };
    const { data: saved, error } = await supabase.rpc("finish_space_review", {
      p_review_id: reserved.id,
      p_model: reviewModel(),
      p_result: result,
    });
    if (error || saved !== true) return fail(dict.errors.generic);
    refresh();
    return ok(fixes.length ? t.fixReady : t.fixNone);
  } catch (error) {
    return release(supabase, dict, reserved.id, error);
  }
}

/**
 * Applies one fix from the signed-in person's own review: an issue of a space
 * review, or one field of a "fix this agreement" result. Only the agreement's
 * author can (RLS), only while the field still reads exactly as it was
 * reviewed, and an open negotiation still locks it.
 */
export async function applyReviewFix(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.review;
  const parsed = issueSchema.safeParse({ reviewId: str(formData, "reviewId"), index: str(formData, "index") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data: row } = await supabase
    .from("space_reviews")
    .select("space_id, kind, result")
    .eq("id", parsed.data.reviewId)
    .eq("status", "done")
    .maybeSingle();
  if (!row) return fail(dict.errors.notFound);

  let fix: ReviewFix | null | undefined;
  let agreementId: string | undefined;
  if (row.kind === "agreement") {
    const result = row.result as AgreementFix["result"];
    fix = result?.fixes?.[parsed.data.index];
    agreementId = result?.agreementId;
  } else {
    const issue = (row.result as ReviewResult | undefined)?.issues?.[parsed.data.index];
    fix = issue?.fix;
    agreementId = issue?.agreementIds.length === 1 ? issue.agreementIds[0] : undefined;
  }
  if (!fix || !agreementId) return fail(dict.errors.notFound);

  const { data: agreement } = await supabase
    .from("agreements")
    .select("id, space_id, author_id, title, description")
    .eq("id", agreementId)
    .maybeSingle();
  if (!agreement || agreement.space_id !== row.space_id) return fail(t.removedError);
  if (agreement.author_id !== userId) return fail(t.onlyAuthor);

  const column = fix.field === "title" ? "title" : "description";
  const current: string | null = agreement[column];
  if (normalizeText(current) === fix.text) return ok(t.alreadyApplied);
  if (normalizeText(current) !== fix.original) return fail(t.stale);

  // Compare-and-set: nothing is written if the field changed in the meantime.
  let query = supabase
    .from("agreements")
    .update(column === "title" ? { title: fix.text } : { description: fix.text })
    .eq("id", agreement.id);
  query = current === null ? query.is(column, null) : query.eq(column, current);
  const { data, error } = await query.select("id");

  if (error?.code === "55006") return fail(dict.negotiation.editLocked);
  if (error) return fail(error.code === "42501" ? t.onlyAuthor : dict.errors.generic);
  if (!data?.length) return fail(t.stale);

  refresh();
  return ok(t.applied);
}

/**
 * "Compare with AI": sums up each person's stance on the space's principles.
 * Same quota and caching as the review: nothing changed since the person's
 * last comparison → the saved one stays, at no cost.
 */
export async function compareValues(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.values;
  const spaceId = z.uuid().safeParse(str(formData, "spaceId"));
  if (!spaceId.success) return fail(dict.errors.invalid);
  if (!isReviewConfigured()) return fail(dict.review.notConfigured);

  const { supabase, userId } = await requireUser(lang);
  const space = await getSpace(lang, spaceId.data);
  const principles = space.agreements.filter((a) => a.category === "base");
  const custom = new Map(space.valueTags.map((tag) => [tag.id, tag.label]));
  const input = buildValuesInput(
    principles,
    space.members.map((m) => m.user_id),
    (tag) => (tag.catalog_key ? t.catalogLabels[tag.catalog_key] : (custom.get(tag.custom_tag_id ?? "") ?? "")),
    lang,
  );
  if (input.items.length === 0) return fail(t.aiNeedStances);

  const { data: latest } = await supabase
    .from("space_reviews")
    .select("content_hash")
    .eq("space_id", space.id)
    .eq("user_id", userId)
    .eq("kind", "values")
    .eq("status", "done")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest?.content_hash === input.hash) return ok(t.aiUnchanged);

  const reserved = await reserve(supabase, dict, { spaceId: space.id, hash: input.hash, lang, kind: "values" });
  if ("error" in reserved) return reserved.error;

  try {
    const result = await runValuesComparison(input, lang);
    const { data: saved, error } = await supabase.rpc("finish_space_review", {
      p_review_id: reserved.id,
      p_model: reviewModel(),
      p_result: result,
    });
    if (error || saved !== true) return fail(dict.errors.generic);
    refresh();
    return ok(t.aiDone);
  } catch (error) {
    return release(supabase, dict, reserved.id, error);
  }
}

const conversationSchema = z.object({ spaceId: z.uuid(), agreementId: z.uuid() });

/**
 * "Prepare the conversation": 3–4 open questions about one agreement with an
 * open change proposal or whose review date arrived. Same quota and caching
 * as the review; only the person who asked sees the result.
 */
export async function prepareConversation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const t = dict.conversation;
  const parsed = conversationSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    agreementId: str(formData, "agreementId"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);
  if (!isReviewConfigured()) return fail(dict.review.notConfigured);

  const { supabase, userId } = await requireUser(lang);
  // Only what the person can read (RLS): an open proposal is loaded for its parties only.
  const space = await getSpace(lang, parsed.data.spaceId);
  const agreement = space.agreements.find((a) => a.id === parsed.data.agreementId);
  if (!agreement) return fail(dict.errors.notFound);
  const mode = conversationMode(agreement);
  if (!mode) return fail(t.notAvailable);

  const input = buildConversationInput(agreement, mode, space.agreements, space.links, lang);

  const { data: cached } = await supabase
    .from("space_reviews")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "conversation")
    .eq("status", "done")
    .eq("content_hash", input.hash)
    .limit(1)
    .maybeSingle();
  if (cached) return ok(t.unchanged);

  const reserved = await reserve(supabase, dict, { spaceId: space.id, hash: input.hash, lang, kind: "conversation" });
  if ("error" in reserved) return reserved.error;

  try {
    const result = await runConversationPrep(input, lang);
    const { data: saved, error } = await supabase.rpc("finish_space_review", {
      p_review_id: reserved.id,
      p_model: reviewModel(),
      p_result: result,
    });
    if (error || saved !== true) return fail(dict.errors.generic);
    refresh();
    return ok(t.done);
  } catch (error) {
    return release(supabase, dict, reserved.id, error);
  }
}
