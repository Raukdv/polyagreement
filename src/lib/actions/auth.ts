"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";
import { dictFor, fail, ok, str } from "./shared";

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

/** Supabase only accepts redirect URLs on its allow list, so a spoofed host is rejected there. */
async function getOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { lang, dict } = dictFor(formData);
  const parsed = loginSchema.safeParse({
    email: str(formData, "email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return fail(dict.errors.invalid);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return fail(error.code === "invalid_credentials" ? dict.errors.invalidCredentials : dict.errors.generic);
  }

  redirect(`/${lang}/spaces`);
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

  const { email, password, first_name, last_name } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${await getOrigin()}/auth/callback?next=/${lang}/spaces`,
      data: { first_name, last_name, preferred_language: lang },
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return fail(dict.errors.emailTaken);
    }
    if (error.code === "weak_password") return fail(dict.errors.weakPassword);
    return fail(dict.errors.generic);
  }

  // Email confirmation disabled in Supabase → session exists right away.
  if (data.session) redirect(`/${lang}/spaces`);

  return ok(dict.auth.checkEmail);
}

export async function logout(formData: FormData): Promise<void> {
  const { lang } = dictFor(formData);
  const supabase = await createClient();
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
