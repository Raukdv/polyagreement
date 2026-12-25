import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { consentPath, needsConsent } from "@/lib/consent";
import { createClient } from "@/lib/supabase/server";

/**
 * Handles links from Supabase auth emails (signup confirmation, email change…)
 * and the way back from "Continue with Google".
 * Supports both PKCE (`code`) and OTP (`token_hash` + `type`) links.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  // Only allow internal paths to avoid open redirects.
  const rawNext = searchParams.get("next") ?? "";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : `/${defaultLocale}/spaces`;
  const firstSegment = next.split("/")[1];
  const lang = hasLocale(firstSegment) ? firstSegment : defaultLocale;

  // Back from Google without a code: cancelled, or Supabase could not finish
  // (the reason is in Supabase's Auth logs).
  const viaGoogle = searchParams.get("via") === "google";
  if (viaGoogle && !code) return NextResponse.redirect(`${origin}/${lang}/login?error=oauth`);

  const supabase = await createClient();
  let ok = false;
  let askConsent = false;

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    // First time with Google: the account was just created with the default
    // language (Google sends none); use the one of the page they came from.
    const user = data?.user;
    const isNew = user ? Date.now() - new Date(user.created_at).getTime() < 5 * 60_000 : false;
    if (viaGoogle && user && isNew && !user.user_metadata?.preferred_language) {
      await supabase.from("profiles").update({ preferred_language: lang }).eq("id", user.id);
    }
    // Google sign-ups never saw the consent checkbox: ask before going on.
    if (viaGoogle && user) askConsent = await needsConsent(supabase, user.id);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  }

  if (ok) return NextResponse.redirect(`${origin}${askConsent ? consentPath(lang, next) : next}`);
  return NextResponse.redirect(`${origin}/${lang}/login?error=${viaGoogle ? "oauth" : "callback"}`);
}
