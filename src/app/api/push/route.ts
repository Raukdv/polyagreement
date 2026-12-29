import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import webpush, { WebPushError } from "web-push";
import { deliverPushes } from "@/lib/push/deliver";
import { pushRequestSchema } from "@/lib/push/messages";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { AppDatabase } from "@/lib/supabase/types";

/** A day: a notice older than that is not worth showing on a device that was off. */
const TTL_SECONDS = 24 * 60 * 60;

function sameSecret(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Called by the database (pg_net, see the push_notifications migration)
 * after new bell notices, with a shared secret. Encrypts and sends each
 * notice to the person's devices. No session and no database reads here:
 * everything needed comes in the request.
 */
export async function POST(request: Request) {
  const secret = process.env.PUSH_WEBHOOK_SECRET;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!secret || !publicKey || !privateKey) {
    return Response.json({ error: "not_configured" }, { status: 503 });
  }
  if (!sameSecret(request.headers.get("authorization"), `Bearer ${secret}`)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const parsed = pushRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });

  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const vapidDetails = {
    subject: site?.startsWith("https://") ? site : new URL(request.url).origin,
    publicKey,
    privateKey,
  };
  const { url, key } = getSupabaseEnv();
  const supabase = createClient<AppDatabase>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const result = await deliverPushes(parsed.data.messages, {
    send: async (subscription, payload) => {
      try {
        const response = await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          JSON.stringify(payload),
          { TTL: TTL_SECONDS, urgency: "normal", vapidDetails, timeout: 8000 },
        );
        return { status: response.statusCode };
      } catch (error) {
        return { status: error instanceof WebPushError ? error.statusCode : 0 };
      }
    },
    forget: async (endpoints) => {
      await supabase.rpc("forget_push_endpoints", { p_secret: secret, p_endpoints: endpoints });
    },
  });
  return Response.json(result);
}
