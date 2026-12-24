"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { INVITE_TOKEN_RE } from "@/lib/invitations";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, getOrigin, ok, str } from "./shared";

type Dict = ReturnType<typeof dictFor>["dict"];

/** Database status codes shared by both ways of inviting. */
function inviteError(dict: Dict, status: string): ActionState {
  const errors = dict.invitations.errors;
  switch (status) {
    case "not_member":
      return fail(errors.notMember);
    case "too_many_pending":
      return fail(errors.tooManyPending);
    case "rate_limited":
      return fail(errors.rateLimited);
    case "self":
      return fail(errors.self);
    case "already_member":
      return fail(errors.alreadyMember);
    case "already_invited":
      return fail(errors.alreadyInvited);
    case "invalid":
      return fail(dict.errors.invalid);
    default:
      return fail(dict.errors.generic);
  }
}

const emailSchema = z.object({
  spaceId: z.uuid(),
  email: z.email().max(254),
});

/**
 * Invite by email. The answer is the same whether or not the address has an
 * account, so nobody learns who is registered.
 */
export async function inviteByEmail(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = emailSchema.safeParse({ spaceId: str(formData, "spaceId"), email: str(formData, "email") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("invite_to_space_by_email", {
    p_space_id: parsed.data.spaceId,
    p_email: parsed.data.email,
  });
  if (error) return fail(dict.errors.generic);
  if (data !== "invited") return inviteError(dict, String(data));

  refresh();
  return ok(dict.invitations.sent);
}

export type InviteLinkState = ActionState & { link?: string; expiresAt?: string };

/** Creates a single-use link. The token is returned only here, once. */
export async function createInviteLink(_prev: InviteLinkState, formData: FormData): Promise<InviteLinkState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z.uuid().safeParse(str(formData, "spaceId"));
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("create_space_invite_link", { p_space_id: parsed.data });
  if (error || !data) return fail(dict.errors.generic);

  const result = data as { status: string; token?: string; expires_at?: string };
  if (result.status !== "created" || !result.token || !INVITE_TOKEN_RE.test(result.token)) {
    return inviteError(dict, result.status);
  }

  refresh();
  return {
    ...ok(dict.invitations.linkCreated),
    link: `${await getOrigin()}/${lang}/invite/${result.token}`,
    expiresAt: result.expires_at,
  };
}

/** The inviter or the space owner cancels a pending invitation. */
export async function cancelInvitation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = z.uuid().safeParse(str(formData, "invitationId"));
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("cancel_space_invitation", { p_invitation_id: parsed.data });
  if (error) return fail(dict.errors.generic);
  if (data !== "cancelled") return fail(dict.invitations.errors.notFound);

  refresh();
  return ok(dict.invitations.cancelled);
}

type RespondResult = { status: string; space_id?: string };

function respondError(dict: Dict, status: string): ActionState {
  if (status === "expired") return fail(dict.invitations.errors.expired);
  if (status === "not_found" || status === "used" || status === "cancelled") {
    return fail(dict.invitations.errors.notFound);
  }
  return fail(dict.errors.generic);
}

const respondSchema = z.object({
  invitationId: z.uuid(),
  answer: z.enum(["accept", "decline"]),
});

/** Accept (and enter the space) or decline an email invitation. */
export async function respondInvitation(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = respondSchema.safeParse({
    invitationId: str(formData, "invitationId"),
    answer: str(formData, "answer"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("respond_space_invitation", {
    p_invitation_id: parsed.data.invitationId,
    p_accept: parsed.data.answer === "accept",
  });
  if (error || !data) return fail(dict.errors.generic);

  const result = data as RespondResult;
  if (result.status === "accepted" && result.space_id) redirect(`/${lang}/spaces/${result.space_id}`);
  if (result.status !== "declined") return respondError(dict, result.status);

  refresh();
  return ok(dict.invitations.declined);
}

const linkSchema = z.object({
  token: z.string().regex(INVITE_TOKEN_RE),
  answer: z.enum(["accept", "decline"]),
});

/** Accept or decline through a link. Either answer uses it up. */
export async function respondInviteLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = linkSchema.safeParse({ token: str(formData, "token"), answer: str(formData, "answer") });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("respond_space_invite_link", {
    p_token: parsed.data.token,
    p_accept: parsed.data.answer === "accept",
  });
  if (error || !data) return fail(dict.errors.generic);

  const result = data as RespondResult;
  if ((result.status === "accepted" || result.status === "already_member") && result.space_id) {
    redirect(`/${lang}/spaces/${result.space_id}`);
  }
  if (result.status !== "declined") return respondError(dict, result.status);

  // No refresh: the page keeps showing the answer instead of "already used".
  return ok(dict.invitations.declinedLink);
}
