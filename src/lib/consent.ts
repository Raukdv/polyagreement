import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Version of the terms and privacy policy people accept. Change it (a new
 * date) when the texts change in a way that needs a new acceptance: everyone
 * whose profile has another version is asked again on /consent.
 */
export const CONSENT_VERSION = "2026-12-24";

/** The consent page, with where to go after accepting. */
export function consentPath(lang: string, next?: string | null): string {
  return next ? `/${lang}/consent?next=${encodeURIComponent(next)}` : `/${lang}/consent`;
}

/**
 * True when the signed-in person has not accepted the current texts. If the
 * column cannot be read (migration not applied yet) nobody is blocked.
 */
export async function needsConsent(supabase: Client, userId: string): Promise<boolean> {
  const { data, error } = await supabase.from("profiles").select("consent_version").eq("id", userId).maybeSingle();
  if (error || !data) return false;
  return data.consent_version !== CONSENT_VERSION;
}
