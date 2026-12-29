"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { hasRecentEmailLinkLogin, requireUser } from "@/lib/dal";
import { inviteNext } from "@/lib/invitations";
import { defaultNext, isEmailLinkType, isTokenHash, safeNext } from "@/lib/auth/email-links";
import { GOOGLE_SIGNIN_ENABLED } from "@/lib/auth/google-enabled";
import { logAuthError } from "@/lib/auth/log-error";
import { CONSENT_VERSION, consentPath, needsConsent } from "@/lib/consent";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, getOrigin, ok, str } from "./shared";

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

const signupSchema = z.object({
  first_name: z.string().min(1).max(80),
  last_name: z.string().max(80),
  email: z.email(),
  password: z.string().min(8).max(72),
});

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = loginSchema.safeParse({
    email: str(formData, "email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  const next = inviteNext(formData.get("next")) ?? `/${lang}/spaces`;
  if (error) {
    if (error.code === "invalid_credentials") return fail(dict.errors.invalidCredentials);
    if (error.code === "email_not_confirmed") {
      // Right password, link never opened: send it again (Supabase limits how often).
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: parsed.data.email,
        options: { emailRedirectTo: `${await getOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (resendError && resendError.status !== 429) logAuthError("resend confirmation", resendError);
      return fail(dict.auth.emailNotConfirmed);
    }
    return fail(dict.errors.generic);
  }

  // Accounts from before the terms (or a new version of them) accept first.
  if (await needsConsent(supabase, data.user.id)) redirect(consentPath(lang, next));
  redirect(next);
}

export async function signup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = signupSchema.safeParse({
    first_name: str(formData, "first_name"),
    last_name: str(formData, "last_name"),
    email: str(formData, "email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    const passwordIssue = parsed.error.issues.some((i) => i.path[0] === "password");
    return fail(passwordIssue ? dict.errors.weakPassword : dict.errors.invalid);
  }
  // 18+, terms, privacy policy and sensitive data: required (the browser checks it too).
  if (formData.get("consent") !== "on") return fail(dict.legal.consentRequired);

  const { email, password, first_name, last_name } = parsed.data;
  // After confirming the email (or right away), an invitation link comes back.
  const next = inviteNext(formData.get("next")) ?? `/${lang}/spaces`;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await getOrigin()}/auth/callback?next=${encodeURIComponent(next)}`,
      data: { first_name, last_name, preferred_language: lang, consent_version: CONSENT_VERSION },
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return fail(dict.errors.emailTaken);
    }
    if (error.code === "weak_password") return fail(dict.errors.weakPassword);
    logAuthError("sign up", error);
    return fail(dict.errors.generic);
  }

  // Email confirmation disabled in Supabase → session exists right away.
  if (data.session) redirect(next);

  return ok(dict.auth.checkEmail);
}

export async function logout(formData: FormData): Promise<void> {
  const { lang } = dictFor(formData);
  const supabase = await createClient();
  // This device's notices stop with the session (LogoutForm unsubscribed it).
  const endpoint = str(formData, "push_endpoint");
  if (/^https:\/\/\S+$/.test(endpoint) && endpoint.length <= 1024) {
    await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  }
  await supabase.auth.signOut();
  redirect(`/${lang}/login`);
}

/** Stores the chosen language on the profile when someone is signed in. */
export async function savePreferredLanguage(lang: string): Promise<void> {
  if (!hasLocale(lang)) return;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;
  await supabase.from("profiles").update({ preferred_language: lang }).eq("id", userId);
}

const newPasswordSchema = z
  .object({
    password: z.string().min(8).max(72),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"] });

/** Shared validation for "new password + repeat" forms. */
function parseNewPassword(formData: FormData, dict: ReturnType<typeof dictFor>["dict"]) {
  const parsed = newPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (parsed.success) return { password: parsed.data.password, error: null };
  const mismatch = parsed.error.issues.some((i) => i.path[0] === "confirm");
  return { password: null, error: mismatch ? dict.password.mismatch : dict.errors.weakPassword };
}

/**
 * "Continue with Google": Supabase builds the Google URL (PKCE, the code
 * verifier goes in a cookie) and Google sends the person back to
 * /auth/callback, which opens the session. Same account as email and password
 * when the address matches (Supabase links them). `via=google` tells the
 * callback that an error there came from Google, not from an email link.
 */
export async function signInWithGoogle(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  if (!GOOGLE_SIGNIN_ENABLED) return fail(dict.auth.googleError);
  // An invitation, or back to Profile after signing in again to create a password.
  const rawNext = formData.get("next");
  const profile = `/${lang}/profile`;
  const next = inviteNext(rawNext) ?? (rawNext === profile ? profile : `/${lang}/spaces`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await getOrigin()}/auth/callback?next=${encodeURIComponent(next)}&via=google`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    if (error) logAuthError("google sign in", error);
    return fail(dict.auth.googleError);
  }
  redirect(data.url);
}

/**
 * Sends the recovery email. Always answers the same way, so the form does
 * not reveal which emails have an account.
 */
export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const email = z.email().safeParse(str(formData, "email"));
  if (!email.success) return fail(dict.errors.invalid);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${await getOrigin()}/auth/callback?next=/${lang}/reset-password`,
  });
  // The page always says the link was sent (it never reveals which emails
  // have an account); a failure only shows up in the server logs.
  if (error) logAuthError("password reset", error);
  if (error?.status === 429) return fail(dict.password.rateLimited);

  return ok(dict.password.linkSent);
}

/** Sets a new password after opening the recovery link (no old password). */
export async function resetPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const { password, error: invalid } = parseNewPassword(formData, dict);
  if (!password) return fail(invalid ?? dict.errors.invalid);

  const { supabase } = await requireUser(lang);
  if (!(await hasRecentEmailLinkLogin())) return fail(dict.password.invalidLink);

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return fail(dict.password.same);
    if (error.code === "weak_password") return fail(dict.errors.weakPassword);
    return fail(dict.errors.generic);
  }

  // Anyone else holding an old session is signed out.
  await supabase.auth.signOut({ scope: "others" });
  redirect(`/${lang}/spaces`);
}

/**
 * Confirm page button: verifies the email link (token_hash) and goes on. The
 * page itself never verifies, so opening the link alone changes nothing.
 */
export async function confirmEmailLink(formData: FormData): Promise<void> {
  const { lang } = dictFor(formData);
  const tokenHash = str(formData, "token_hash");
  const type = str(formData, "type");
  if (!isTokenHash(tokenHash) || !isEmailLinkType(type)) redirect(`/${lang}/login?error=link`);

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) redirect(`/${lang}/login?error=${error.code === "otp_expired" ? "expired" : "link"}`);

  redirect(safeNext(str(formData, "next")) ?? defaultNext(type, lang));
}
