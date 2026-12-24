import { hasLocale } from "@/i18n/config";

/** Invitation link tokens: 64 lowercase hex characters (two random UUIDs). */
export const INVITE_TOKEN_RE = /^[0-9a-f]{64}$/;

/**
 * Where to go after signing in or up. Only invitation links are accepted, so
 * the parameter cannot be used to send people anywhere else.
 */
export function inviteNext(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const [, lang, segment, token, ...rest] = value.split("/");
  if (rest.length || !hasLocale(lang) || segment !== "invite" || !INVITE_TOKEN_RE.test(token ?? "")) return null;
  return `/${lang}/invite/${token}`;
}
