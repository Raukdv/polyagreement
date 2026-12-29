"use client";

import { removePushSubscription, savePushSubscription } from "@/lib/actions/push";

/** Notices on this device: not possible here, blocked, off or on. */
export type PushState = "unsupported" | "denied" | "off" | "on";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

/** Push is set up for the app (the VAPID key is in the build). */
export const PUSH_CONFIGURED = VAPID_PUBLIC_KEY.length > 0;

function supported(): boolean {
  return (
    PUSH_CONFIGURED &&
    typeof window !== "undefined" &&
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function sameKey(key: ArrayBuffer | null | undefined, expected: Uint8Array): boolean {
  if (!key) return false;
  const given = new Uint8Array(key);
  return given.length === expected.length && given.every((b, i) => b === expected[i]);
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!supported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration ? registration.pushManager.getSubscription() : null;
}

export async function pushState(): Promise<PushState> {
  if (!supported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission !== "granted") return "off";
  return (await currentSubscription()) ? "on" : "off";
}

/** Whether to offer notices in the bell: possible, never asked, not on yet. */
export function canAskForPush(): boolean {
  return supported() && Notification.permission === "default";
}

/** Asks the browser, subscribes this device and saves it. Must run from a click. */
export async function enablePush(lang: string): Promise<PushState | "failed"> {
  if (!supported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "denied";
  if (permission !== "granted") return "off";
  try {
    const registration =
      (await navigator.serviceWorker.getRegistration("/")) ??
      (await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }));
    await navigator.serviceWorker.ready;
    const key = keyBytes(VAPID_PUBLIC_KEY);
    let subscription = await registration.pushManager.getSubscription();
    // A subscription made with another key cannot receive our notices.
    if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    if (await savePushSubscription(lang, subscription.toJSON())) return "on";
    await subscription.unsubscribe();
    return "failed";
  } catch {
    return "failed";
  }
}

export async function disablePush(lang: string): Promise<PushState | "failed"> {
  try {
    const subscription = await currentSubscription();
    if (subscription) {
      if (!(await removePushSubscription(lang, subscription.endpoint))) return "failed";
      await subscription.unsubscribe();
    }
    return "off";
  } catch {
    return "failed";
  }
}

const SYNCED_KEY = "polyagreement:push-synced";

/**
 * Once per tab: saves this device's subscription again for whoever is
 * signed in, so a device that changed accounts (or keys) stays right.
 */
export async function syncPush(lang: string): Promise<void> {
  try {
    if (!supported() || Notification.permission !== "granted" || sessionStorage.getItem(SYNCED_KEY)) return;
    sessionStorage.setItem(SYNCED_KEY, "1");
    let subscription = await currentSubscription();
    if (!subscription) return;
    const key = keyBytes(VAPID_PUBLIC_KEY);
    if (!sameKey(subscription.options.applicationServerKey, key)) {
      // Made with an older key: our notices would never arrive. Permission is already granted.
      const registration = await navigator.serviceWorker.ready;
      await subscription.unsubscribe();
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    await savePushSubscription(lang, subscription.toJSON());
  } catch {
    // Next tab tries again.
  }
}

/**
 * On sign out: unsubscribes this device and returns its endpoint so the
 * server can delete it. Never takes more than ~2 s.
 */
export async function leavePush(): Promise<string | null> {
  const work = (async () => {
    const subscription = await currentSubscription();
    if (!subscription) return null;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe().catch(() => false);
    sessionStorage.removeItem(SYNCED_KEY);
    return endpoint;
  })().catch(() => null);
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
  return Promise.race([work, timeout]);
}
