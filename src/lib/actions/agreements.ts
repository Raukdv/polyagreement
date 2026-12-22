"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { AGREEMENT_CATEGORIES, AGREEMENT_DETAILS_MAX, takesParticipants, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const contentSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(AGREEMENT_DETAILS_MAX),
});

const createSchema = contentSchema.extend({
  spaceId: z.uuid(),
  category: z.enum(AGREEMENT_CATEGORIES),
  participants: z.array(z.uuid()).max(100),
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
    participants: formData.getAll("participants").filter((v) => typeof v === "string"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data: agreement, error } = await supabase
    .from("agreements")
    .insert({
      space_id: parsed.data.spaceId,
      author_id: userId,
      category: parsed.data.category,
      title: parsed.data.title,
      description: parsed.data.description || null,
    })
    .select("id")
    .single();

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
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("agreements")
    .update({ title: parsed.data.title, description: parsed.data.description || null })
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

/** Author, space owner or a participant involves another space member (no accept step: added and notified). */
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

/** Author or space owner removes someone; a participant can remove themselves. */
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
