import "server-only";

type AuthFailure = { status?: number; code?: string; message: string };

const EMAIL = /[^\s@"'<>]+@[^\s@"'<>]+/g;

/**
 * Logs a failed Supabase Auth call to the server logs (Vercel), so a broken
 * email setup (SMTP, sender, rate limit) shows up there even though the page
 * keeps a generic message. Status, code and message only, with any email
 * address masked; the SMTP detail itself stays in Supabase's Auth logs.
 */
export function logAuthError(where: string, error: AuthFailure) {
  const message = error.message.replace(EMAIL, "[email]");
  console.error(`Auth ${where}: ${error.status ?? "no status"} ${error.code ?? "no code"} (${message})`);
}
