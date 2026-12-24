import type { EmailOtpType } from "@supabase/supabase-js";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";

/**
 * Supabase email links handled by the confirm page (`/[lang]/confirm`). The
 * email templates point there with `token_hash` + `type`; nothing is verified
 * until the person presses the button, so a mail scanner that opens the link
 * can't use it up, and it works in any browser (no PKCE cookie needed).
 */
export const EMAIL_LINK_TYPES = ["email_change", "recovery", "signup", "email"] as const satisfies readonly EmailOtpType[];
export type EmailLinkType = (typeof EMAIL_LINK_TYPES)[number];

export function isEmailLinkType(value: string | null | undefined): value is EmailLinkType {
  return (EMAIL_LINK_TYPES as readonly string[]).includes(value ?? "");
}

/** Supabase token hashes are hex, sometimes with a `pkce_` prefix. */
export function isTokenHash(value: string | null | undefined): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8,256}$/.test(value);
}

/** Only internal paths, to avoid open redirects. */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  return raw;
}

/**
 * `next` may come as a path or inside the `redirect_to` URL Supabase passes to
 * the template (`…/auth/callback?next=/es/profile`): keep only its path.
 */
export function nextFromLink(raw: string | null | undefined): string | null {
  const direct = safeNext(raw);
  if (direct) return direct;
  if (!raw) return null;
  try {
    return safeNext(new URL(raw).searchParams.get("next"));
  } catch {
    return null;
  }
}

/** Where each kind of link lands when it brings no `next`. */
export function defaultNext(type: EmailLinkType, lang: Locale): string {
  if (type === "email_change") return `/${lang}/profile`;
  if (type === "recovery") return `/${lang}/reset-password`;
  return `/${lang}/spaces`;
}

/** Same internal path in another language (`/es/profile` → `/en/profile`). */
export function withLang(path: string, lang: Locale): string {
  const segments = path.split("/");
  if (!hasLocale(segments[1])) return path;
  segments[1] = lang;
  return segments.join("/");
}

/** Language of an internal path (`/en/profile` → en), or the default. */
export function langOf(path: string): Locale {
  const first = path.split("/")[1];
  return hasLocale(first) ? first : defaultLocale;
}
