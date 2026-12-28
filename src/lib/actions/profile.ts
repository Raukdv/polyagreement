"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { locales } from "@/i18n/config";
import { logAuthError } from "@/lib/auth/log-error";
import { avatarKey, parseAvatar } from "@/lib/avatars";
import { getHasPassword, hasRecentGoogleLogin, requireUser } from "@/lib/dal";
import { downloadPhoto, googlePhotoSource, newPhotoPath, removePhotos } from "@/lib/photo-storage";
import { PHOTO_BUCKET } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, getOrigin, ok, str } from "./shared";

const profileSchema = z.object({
  first_name: z.string().min(1).max(80),
  last_name: z.string().max(80),
  preferred_language: z.enum(locales),
});

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = profileSchema.safeParse({
    first_name: str(formData, "first_name"),
    last_name: str(formData, "last_name"),
    preferred_language: str(formData, "preferred_language"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const values = {
    first_name: parsed.data.first_name,
    last_name: parsed.data.last_name || null,
    preferred_language: parsed.data.preferred_language,
  };

  // Keep auth metadata in step: a database trigger copies names from it
  // into profiles whenever the auth user changes.
  const { error: authError } = await supabase.auth.updateUser({ data: values });
  if (authError) return fail(dict.errors.generic);

  const { error } = await supabase.from("profiles").update(values).eq("id", userId);
  if (error) return fail(dict.errors.generic);

  // New language: move to the same page in that language (the proxy then
  // remembers it in the locale cookie).
  if (values.preferred_language !== lang) {
    redirect(`/${values.preferred_language}/profile`);
  }

  refresh();
  return ok(dict.profile.saved);
}

/** Saves the chosen avatar ("cat:teal"); an empty value goes back to the automatic one. */
export async function updateAvatar(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const raw = str(formData, "avatar");
  const look = raw ? parseAvatar(raw) : null;
  if (raw && !look) return fail(dict.errors.invalid);

  const { supabase, userId } = await requireUser(lang);
  const { error } = await supabase
    .from("profiles")
    .update({ avatar: look ? avatarKey(look) : null })
    .eq("id", userId);
  if (error) return fail(dict.errors.generic);

  refresh();
  return ok(look ? dict.avatar.saved : dict.avatar.reset);
}

/**
 * "Use my Google photo": copies the photo of the person's Google account,
 * small, into their folder of the avatars bucket and shows it instead of the
 * animal. Running it again picks up a new Google photo.
 */
export async function copyGooglePhoto(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const copy = dict.avatar.photo;
  const { supabase, userId } = await requireUser(lang);

  const { data: auth } = await supabase.auth.getUser();
  const source = auth.user ? googlePhotoSource(auth.user) : null;
  if (!source) return fail(copy.unavailable);
  const image = await downloadPhoto(source);
  if (!image) return fail(copy.unavailable);

  const { data: profile, error: readError } = await supabase
    .from("profiles")
    .select("photo_path")
    .eq("id", userId)
    .single();
  if (readError) return fail(dict.errors.generic);
  const previous = profile.photo_path;

  // Leftovers of an interrupted change would block the upload (2 files at most).
  if (!(await removePhotos(supabase, userId, previous))) return fail(dict.errors.generic);

  const path = newPhotoPath(userId, image.ext);
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  const { error: uploadError } = await bucket.upload(path, image.bytes, {
    contentType: image.type,
    // The name never changes content: a new photo gets a new name.
    cacheControl: "31536000",
    upsert: false,
  });
  if (uploadError) return fail(dict.errors.generic);

  const { error } = await supabase.from("profiles").update({ photo_path: path }).eq("id", userId);
  if (error) {
    await bucket.remove([path]);
    return fail(dict.errors.generic);
  }
  // Best effort: a leftover is cleaned up on the next change or when the account goes.
  if (previous) await bucket.remove([previous]);

  refresh();
  return ok(copy.saved);
}

/** Back to the animal: deletes the copy of the photo. */
export async function removePhoto(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const { supabase, userId } = await requireUser(lang);

  const { error } = await supabase.from("profiles").update({ photo_path: null }).eq("id", userId);
  if (error) return fail(dict.errors.generic);
  if (!(await removePhotos(supabase, userId))) return fail(dict.errors.generic);

  refresh();
  return ok(dict.avatar.photo.removed);
}

const emailSchema = z
  .object({
    email: z.email().max(254),
    confirm: z.string(),
    password: z.string().min(1).max(72),
  })
  .refine((v) => v.email.toLowerCase() === v.confirm.toLowerCase(), { path: ["confirm"] });

/**
 * Changes the sign-in email. Asks for the current password first, so a
 * stolen session alone cannot take over the account, and for the new
 * email twice, because a typo would lock the person out.
 *
 * With "Confirm email" off in Supabase the change applies at once;
 * otherwise Supabase emails a confirmation link (handled by /auth/callback).
 */
export async function updateEmail(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = emailSchema.safeParse({
    email: str(formData, "email"),
    confirm: str(formData, "confirm"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    const mismatch = parsed.error.issues.some((i) => i.path[0] === "confirm");
    return fail(mismatch ? dict.profile.emailMismatch : dict.errors.invalid);
  }

  const { supabase } = await requireUser(lang);
  // Google-only accounts create a password first (Profile shows how).
  if (!(await getHasPassword(lang))) return fail(dict.profile.emailNeedsPassword);
  const { data: auth } = await supabase.auth.getUser();
  const current = auth.user?.email;
  if (!current) return fail(dict.errors.generic);

  const next = parsed.data.email.toLowerCase();
  if (next === current.toLowerCase()) return fail(dict.profile.emailSame);

  const { error: passwordError } = await supabase.auth.signInWithPassword({
    email: current,
    password: parsed.data.password,
  });
  if (passwordError) {
    if (passwordError.code === "invalid_credentials") return fail(dict.profile.wrongPassword);
    if (passwordError.status === 429) return fail(dict.profile.rateLimited);
    return fail(dict.errors.generic);
  }

  const { data, error } = await supabase.auth.updateUser(
    { email: next },
    { emailRedirectTo: `${await getOrigin()}/auth/callback?next=/${lang}/profile` },
  );
  if (error) {
    if (error.code === "email_exists" || error.code === "user_already_exists") return fail(dict.errors.emailTaken);
    if (error.code === "email_address_invalid") return fail(dict.errors.invalid);
    if (error.status === 429) return fail(dict.profile.rateLimited);
    logAuthError("email change", error);
    return fail(dict.errors.generic);
  }

  refresh();
  // Applied right away (profiles.email follows through a database trigger),
  // or waiting for the confirmation link.
  const applied = data.user?.email?.toLowerCase() === next;
  return ok(applied ? dict.profile.emailUpdated : dict.profile.emailPending);
}

const changePasswordSchema = z
  .object({
    current: z.string().min(1).max(72),
    password: z.string().min(8).max(72),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] });

/** Changes the password from the profile; the current one is required. */
export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = changePasswordSchema.safeParse({
    current: formData.get("current"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "confirm") return fail(dict.password.mismatch);
    if (field === "password") return fail(dict.errors.weakPassword);
    return fail(dict.errors.invalid);
  }
  if (parsed.data.password === parsed.data.current) return fail(dict.password.same);

  const { supabase } = await requireUser(lang);
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user?.email;
  if (!email) return fail(dict.errors.generic);

  const { error: currentError } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.current,
  });
  if (currentError) {
    if (currentError.code === "invalid_credentials") return fail(dict.password.wrongCurrent);
    if (currentError.status === 429) return fail(dict.password.rateLimited);
    return fail(dict.errors.generic);
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return fail(dict.password.same);
    if (error.code === "weak_password") return fail(dict.errors.weakPassword);
    return fail(dict.errors.generic);
  }

  // Keep this session, end the rest.
  await supabase.auth.signOut({ scope: "others" });
  return ok(dict.password.changed);
}

const createPasswordSchema = z
  .object({ password: z.string().min(8).max(72), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] });

/**
 * First password for a Google-only account, so it can also sign in with
 * email and password (and change its email). Instead of a current password
 * it needs a Google sign-in from the last 10 minutes.
 */
export async function createPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = createPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "confirm") return fail(dict.password.mismatch);
    return fail(dict.errors.weakPassword);
  }

  const { supabase } = await requireUser(lang);
  if (await getHasPassword(lang)) return fail(dict.password.alreadyHas);
  if (!(await hasRecentGoogleLogin())) {
    // Show the "sign in with Google again" step instead of the form.
    refresh();
    return fail(dict.password.reauthNeeded);
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return fail(dict.errors.weakPassword);
    logAuthError("create password", error);
    return fail(dict.errors.generic);
  }

  await supabase.auth.signOut({ scope: "others" });
  refresh();
  return ok(dict.password.created);
}

/**
 * Deletes the signed-in account (delete_my_account in the migrations: shared
 * spaces pass to the earliest other member, the rest of their data goes),
 * then clears the session cookies. Asks to type a word, not the password,
 * so Google-only accounts can do it too.
 */
export async function deleteAccount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const copy = dict.profile.deleteAccount;
  if (str(formData, "confirm").toUpperCase() !== copy.confirmWord) return fail(copy.mismatch);

  const { supabase, userId } = await requireUser(lang);
  // Files are not in the database: delete the photo first, or it would stay behind.
  if (!(await removePhotos(supabase, userId))) {
    logAuthError("delete account photos", new Error("could not empty the avatars folder"));
    return fail(dict.errors.generic);
  }
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    logAuthError("delete account", error);
    return fail(dict.errors.generic);
  }

  // The user no longer exists, so only the local session is cleared.
  const client = await createClient();
  await client.auth.signOut({ scope: "local" });
  redirect(`/${lang}/login?deleted=1`);
}
