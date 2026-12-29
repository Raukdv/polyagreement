import "server-only";
import { getDictionary } from "@/i18n/get-dictionary";
import { pushPayload, type PushMessage, type PushPayload, type PushSubscriptionKeys } from "./messages";

/** Result of one delivery attempt: the push service's HTTP status, or 0 when the request failed. */
export type SendResult = { status: number };

type Deps = {
  send: (subscription: PushSubscriptionKeys, payload: PushPayload) => Promise<SendResult>;
  /** Removes subscriptions the push service says are gone. */
  forget: (endpoints: string[]) => Promise<void>;
};

/**
 * Sends every notice to every device of its person. Devices the push
 * service no longer knows (404 or 410) are forgotten; other failures are
 * only counted (the notice is still in the bell).
 */
export async function deliverPushes(messages: PushMessage[], { send, forget }: Deps) {
  const jobs = messages.flatMap((message) => {
    const payload = pushPayload(message, getDictionary(message.lang).push);
    return message.subscriptions.map((subscription) => ({ subscription, payload }));
  });

  const results = await Promise.all(
    jobs.map(async ({ subscription, payload }) => {
      try {
        return { endpoint: subscription.endpoint, ...(await send(subscription, payload)) };
      } catch {
        return { endpoint: subscription.endpoint, status: 0 };
      }
    }),
  );

  const goneResults = results.filter((r) => r.status === 404 || r.status === 410);
  const gone = [...new Set(goneResults.map((r) => r.endpoint))];
  if (gone.length > 0) {
    try {
      await forget(gone);
    } catch {
      // They are tried again (and forgotten) on the next notice.
    }
  }
  const sent = results.filter((r) => r.status >= 200 && r.status < 300).length;
  return { sent, gone: gone.length, failed: results.length - sent - goneResults.length };
}
