"use server";

import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { requireUser } from "@/lib/dal";
import { subscriptionSchema } from "@/lib/push/messages";

/** What PushSubscription.toJSON() gives in the browser. */
const browserSubscriptionSchema = z.object({
  endpoint: subscriptionSchema.shape.endpoint,
  keys: z.object({ p256dh: subscriptionSchema.shape.p256dh, auth: subscriptionSchema.shape.auth }),
});

/** Stores this device's push subscription for the signed-in person. */
export async function savePushSubscription(lang: string, subscription: unknown): Promise<boolean> {
  if (!hasLocale(lang)) return false;
  const parsed = browserSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return false;
  const { supabase } = await requireUser(lang);
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth,
  });
  return !error;
}

/** Stops notices to this device (RLS: only the person's own devices). */
export async function removePushSubscription(lang: string, endpoint: unknown): Promise<boolean> {
  if (!hasLocale(lang)) return false;
  const parsed = subscriptionSchema.shape.endpoint.safeParse(endpoint);
  if (!parsed.success) return false;
  const { supabase } = await requireUser(lang);
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", parsed.data);
  return !error;
}
