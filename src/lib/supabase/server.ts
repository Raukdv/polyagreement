import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { AppDatabase } from "./types";
import { getSupabaseEnv } from "./env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Uses only the publishable (public) key; real authorization lives in RLS.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // With Partial Prefetching, cookies() can resolve during a runtime
  // prerender. supabase-js then reads Date.now() (token expiry checks),
  // which Next.js rejects there. io() keeps everything after it at
  // request time; in real requests and Server Actions it resolves at once.
  await io();
  const { url, key } = getSupabaseEnv();

  return createServerClient<AppDatabase>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // The proxy refreshes the session, so this is safe to ignore.
        }
      },
    },
  });
}
