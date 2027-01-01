"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import {
  AGREEMENT_CATEGORIES,
  AGREEMENT_DETAILS_MAX,
  AGREEMENT_NEEDS_MAX,
  AGREEMENT_VISIBILITIES,
  REVIEW_MAX_DAYS,
  takesNeeds,
  takesParticipants,
  type ActionState,
} from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const contentSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(AGREEMENT_DETAILS_MAX),
  // Missing on principles (they have no "what I need and how").
  needs: z.string().max(AGREEMENT_NEEDS_MAX).optional(),
  // Missing on principles: the database keeps them for the whole space.
  visibility: z.enum(AGREEMENT_VISIBILITIES).optional(),
});

function visibilityOf(formData: FormData) {
  const value = formData.get("visibility");
  return typeof value === "string" ? value : undefined;
}

/** The "what I need and how" field, or undefined when the form does not have it. */
function needsOf(formData: FormData) {
  return formData.has("needs") ? str(formData, "needs") : undefined;
}

/** "" (no date) or a YYYY-MM-DD date from today (UTC) up to REVIEW_MAX_DAYS ahead. */
const reviewOnSchema = z.union([
  z.literal(""),
  z.iso.date().refine((value) => {
    const day = Date.parse(`${value}T00:00:00Z`);
    const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
    return day >= today && day <= today + REVIEW_MAX_DAYS * 86_400_000;
  }),
]);

const createSchema = contentSchema.extend({
  spaceId: z.uuid(),
  category: z.enum(AGREEMENT_CATEGORIES),
  participants: z.array(z.uuid()).max(100),
  reviewOn: reviewOnSchema,
  trial: z.boolean(),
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
    needs: needsOf(formData),
    visibility: visibilityOf(formData),
    participants: formData.getAll("participants").filter((v) => typeof v === "string"),
    reviewOn: str(formData, "reviewOn"),
    trial: formData.get("trial") === "on",
  });
  if (!parsed.success) return fail(parsed.error.issues.some((i) => i.path[0] === "reviewOn") ? dict.reviewDate.invalid : dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data: agreement, error } = await supabase
    .from("agreements")
    .insert({
      space_id: parsed.data.spaceId,
      author_id: userId,
      category: parsed.data.category,
      title: parsed.data.title,
      description: parsed.data.description || null,
      needs: takesNeeds(parsed.data.category) ? parsed.data.needs || null : null,
      visibility: takesParticipants(parsed.data.category) ? (parsed.data.visibility ?? "space") : "space",
      review_on: parsed.data.reviewOn || null,
      // The database drops the trial outside negotiables or without a date.
      is_trial: parsed.data.trial && parsed.data.reviewOn !== "",
    })
    .select("id")
    .single();

  if (error?.message === "category_off") return fail(dict.errors.moduleOff);
  if (error || !agreement) return fail(dict.errors.generic);

  // Base agreements apply to everyone; the author is always involved.
  const people = takesParticipants(parsed.data.category)
    ? [...new Set(parsed.data.participants)].filter((id) => id !== userId)
    : [];

  if (people.length > 0) {
    const { error: peopleError } = await supabase
      .from("agreement_participants")
      .insert(people.map((user_id) => ({ agreement_id: agreement.id, user_id })));
    if (peopleError) {
      // The agreement exists: report success so the form resets (no duplicates).
      refresh();
      return ok(dict.agreements.createdWithoutPeople);
    }
  }

  refresh();
  return ok(dict.agreements.created);
}

export async function updateAgreement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = updateSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    title: str(formData, "title"),
    description: str(formData, "description"),
    needs: needsOf(formData),
    visibility: visibilityOf(formData),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreements")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      // Only forms of agreements that have the field send it.
      ...(parsed.data.needs !== undefined ? { needs: parsed.data.needs || null } : {}),
      // Principles are forced back to "space" by the database.
      ...(parsed.data.visibility ? { visibility: parsed.data.visibility } : {}),
    })
    .eq("id", parsed.data.agreementId)
    .select("id");

  // 55006: an open negotiation locks the agreement (database trigger).
  if (error?.code === "55006") return fail(dict.negotiation.editLocked);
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

const participantSchema = z.object({
  agreementId: z.uuid(),
  userId: z.uuid(),
});

function readParticipant(formData: FormData) {
  return participantSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    userId: str(formData, "userId"),
  });
}

/**
 * Involves another space member (no accept step: added and notified). Whole-space agreements: author,
 * space owner or a participant. Restricted ones: only the author (it decides who sees it).
 */
export async function addParticipant(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = readParticipant(formData);
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  // space_id is filled in by a database trigger from the agreement.
  const { error } = await supabase.from("agreement_participants").insert({
    agreement_id: parsed.data.agreementId,
    user_id: parsed.data.userId,
  });

  if (error) {
    if (error.code === "23505") return fail(dict.participants.already);
    if (error.code === "42501") return fail(dict.errors.notAllowed);
    if (error.code === "23503") return fail(dict.participants.notMember);
    return fail(dict.errors.generic);
  }

  refresh();
  return ok(dict.participants.added);
}

/** Author (or the space owner, on whole-space agreements) removes someone; a participant can leave. */
export async function removeParticipant(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = readParticipant(formData);
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreement_participants")
    .delete()
    .eq("agreement_id", parsed.data.agreementId)
    .eq("user_id", parsed.data.userId)
    .select("user_id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(dict.participants.removed);
}

const reviewSchema = z.object({
  agreementId: z.uuid(),
  reviewOn: reviewOnSchema,
  trial: z.boolean(),
});

/** The author sets, changes or removes ("") the review date (and the trial mark). */
export async function setReviewDate(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  // "Remove date" submits the same form with clear=1.
  const clear = formData.get("clear") === "1";
  const parsed = reviewSchema.safeParse({
    agreementId: str(formData, "agreementId"),
    reviewOn: clear ? "" : str(formData, "reviewOn"),
    trial: !clear && formData.get("trial") === "on",
  });
  if (!parsed.success) return fail(dict.reviewDate.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreements")
    .update({ review_on: parsed.data.reviewOn || null, is_trial: parsed.data.trial && parsed.data.reviewOn !== "" })
    .eq("id", parsed.data.agreementId)
    .select("id");

  if (error?.code === "22023") return fail(dict.reviewDate.invalid);
  if (error) return fail(dict.errors.generic);
  // RLS: only the author updates it.
  if (!data?.length) return fail(dict.errors.notAllowed);

  refresh();
  return ok(parsed.data.reviewOn ? dict.reviewDate.saved : dict.reviewDate.removed);
}

/** The author closes the review of a principle or a single-person agreement. */
export async function markReviewed(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const agreementId = z.uuid().safeParse(str(formData, "agreementId"));
  if (!agreementId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("mark_agreement_reviewed", { p_agreement_id: agreementId.data });
  if (error) {
    if (error.code === "42501") return fail(dict.errors.notAllowed);
    if (error.code === "P0002") return fail(dict.errors.notFound);
    if (error.code === "22023") return fail(dict.reviewDate.cannotMark);
    return fail(dict.errors.generic);
  }

  refresh();
  return ok(dict.reviewDate.markedDone);
}
