"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { SPACE_KINDS, type ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

const createSpaceSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(1000),
  kind: z.enum(SPACE_KINDS),
});

const spaceIdSchema = z.uuid();

export async function createSpace(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = createSpaceSchema.safeParse({
    name: str(formData, "name"),
    description: str(formData, "description"),
    kind: str(formData, "kind"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data, error } = await supabase
    .from("spaces")
    .insert({
      owner_id: userId,
      name: parsed.data.name,
      description: parsed.data.description || null,
      kind: parsed.data.kind,
    })
    .select("id")
    .single();

  if (error || !data) return fail(dict.errors.generic);

  redirect(`/${lang}/spaces/${data.id}`);
}

const updateSpaceSchema = createSpaceSchema.extend({ spaceId: z.uuid() });

/** Only the owner can edit; RLS returns no rows for anyone else. */
export async function updateSpace(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = updateSpaceSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    name: str(formData, "name"),
    description: str(formData, "description"),
    kind: str(formData, "kind"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase
    .from("spaces")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      kind: parsed.data.kind,
    })
    .eq("id", parsed.data.spaceId)
    .select("id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notOwner);

  refresh();
  return ok(dict.spaces.updated);
}

export async function deleteSpace(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const spaceId = spaceIdSchema.safeParse(str(formData, "spaceId"));
  if (!spaceId.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.from("spaces").delete().eq("id", spaceId.data).select("id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notOwner);

  redirect(`/${lang}/spaces`);
}

const addMemberSchema = z.object({
  spaceId: z.uuid(),
  email: z.email(),
});

export async function addMember(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = addMemberSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    email: str(formData, "email"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  const { data, error } = await supabase.rpc("add_space_member", {
    p_space_id: parsed.data.spaceId,
    p_email: parsed.data.email,
  });

  if (error) return fail(dict.errors.generic);

  switch (data as string) {
    case "added":
      refresh();
      return ok(dict.members.added);
    case "not_owner":
      return fail(dict.errors.notOwner);
    case "user_not_found":
      return fail(dict.errors.userNotFound);
    case "already_member":
      return fail(dict.errors.alreadyMember);
    default:
      return fail(dict.errors.generic);
  }
}

const removeMemberSchema = z.object({
  spaceId: z.uuid(),
  userId: z.uuid(),
});

/** Owner removes someone, or a member leaves (userId = self). */
export async function removeMember(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = removeMemberSchema.safeParse({
    spaceId: str(formData, "spaceId"),
    userId: str(formData, "userId"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { data, error } = await supabase
    .from("space_members")
    .delete()
    .eq("space_id", parsed.data.spaceId)
    .eq("user_id", parsed.data.userId)
    .select("user_id");

  if (error) return fail(dict.errors.generic);
  if (!data?.length) return fail(dict.errors.notOwner);

  if (parsed.data.userId === userId) redirect(`/${lang}/spaces`);

  refresh();
  return ok(dict.members.removed);
}
