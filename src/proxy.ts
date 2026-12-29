import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { inviteNext } from "@/lib/invitations";
import type { AppDatabase } from "@/lib/supabase/types";
import { getSupabaseEnv } from "@/lib/supabase/env";

const HOME = "/spaces";
const PROTECTED_PREFIXES = ["/spaces", "/profile", "/invitations", "/invite", "/consent"];

function isProtected(subpath: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => subpath === prefix || subpath.startsWith(`${prefix}/`));
}
const GUEST_ONLY = ["", "/login", "/signup", "/forgot-password"];

/** Last language the person used (cookie), otherwise Spanish. Browser language is ignored on purpose. */
function detectLocale(request: NextRequest): Locale {
  const fromCookie = request.cookies.get(LOCALE_COOKIE)?.value;
  return hasLocale(fromCookie) ? fromCookie : defaultLocale;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Every page lives under /[lang]. Redirect when the prefix is missing.
  const [, first, ...rest] = pathname.split("/");
  if (!hasLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${detectLocale(request)}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }
  const lang = first;
  const subpath = rest.length ? `/${rest.join("/")}` : "";

  // 2. Refresh the Supabase session cookie.
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseEnv();
  const supabase = createServerClient<AppDatabase>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);

  // 3. Optimistic redirects. Real authorization is enforced by RLS and the DAL.
  const redirectTo = (path: string, next?: string | null) => {
    const target = request.nextUrl.clone();
    target.pathname = `/${lang}${path}`;
    target.search = next ? `?next=${encodeURIComponent(next)}` : "";
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!isSignedIn && isProtected(subpath)) {
    // An invitation link comes back after signing in or up.
    return redirectTo("/login", inviteNext(`/${lang}${subpath}`));
  }
  if (isSignedIn && GUEST_ONLY.includes(subpath)) {
    return redirectTo(HOME);
  }

  // Remember the active language for future visits without a prefix.
  if (request.cookies.get(LOCALE_COOKIE)?.value !== lang) {
    response.cookies.set(LOCALE_COOKIE, lang, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: [
    // Skip Next internals, the auth callback, API routes, the PWA files and static files.
    "/((?!_next/static|_next/image|auth/callback|api/|favicon.ico|sw\\.js$|offline\\.html$|manifest\\.webmanifest$|\\.well-known/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
