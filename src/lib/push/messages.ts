import { z } from "zod";
import { locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { AGREEMENT_CATEGORIES, NOTIFICATION_TYPES, agreementHref } from "@/lib/types";

/**
 * What the database sends to /api/push (see the push_notifications
 * migration): new bell notices, each with the person's devices. Only ids
 * and the kind of notice: no names of people, spaces or agreements.
 */
export const subscriptionSchema = z.object({
  endpoint: z
    .string()
    .max(1024)
    .regex(/^https:\/\/\S+$/),
  p256dh: z.string().regex(/^[A-Za-z0-9_-]{86,88}={0,2}$/),
  auth: z.string().regex(/^[A-Za-z0-9_-]{22,24}={0,2}$/),
});

const messageSchema = z.object({
  id: z.uuid(),
  type: z.enum(NOTIFICATION_TYPES),
  lang: z.enum(locales),
  space: z.uuid(),
  agreement: z.uuid().nullable(),
  category: z.enum(AGREEMENT_CATEGORIES).nullable(),
  trial: z.boolean().nullable().optional(),
  subscriptions: z.array(subscriptionSchema).min(1).max(10),
});

export const pushRequestSchema = z.object({ messages: z.array(messageSchema).min(1).max(200) });

export type PushMessage = z.infer<typeof messageSchema>;
export type PushSubscriptionKeys = z.infer<typeof subscriptionSchema>;

/** What the service worker shows: a fixed title, the kind of notice, and where a tap goes. */
export type PushPayload = { title: string; body: string; url: string; tag: string; lang: Locale };

/** Same targets as the bell. */
export function pushUrl(message: PushMessage): string {
  const space = `/${message.lang}/spaces/${message.space}`;
  if (message.type === "round_started" || message.type === "round_closed") return `${space}/round`;
  if (message.type === "safe_word_added") return `${space}/safe-words`;
  if (message.type === "note_shared") return `${space}/notes`;
  if (message.agreement && message.category) return agreementHref(space, message.category, message.agreement);
  return space;
}

export function pushPayload(message: PushMessage, copy: Dictionary["push"]): PushPayload {
  const trial =
    message.trial && (message.type === "review_set" || message.type === "review_due")
      ? copy.trial[message.type]
      : null;
  return {
    title: copy.title,
    body: trial ?? copy.types[message.type],
    url: pushUrl(message),
    tag: message.id,
    lang: message.lang,
  };
}
