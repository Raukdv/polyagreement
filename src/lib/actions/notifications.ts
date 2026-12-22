"use server";

import { z } from "zod";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { getNotifications, requireUser } from "@/lib/dal";
import type { NotificationFeed } from "@/lib/types";

function toLocale(value: unknown): Locale {
  return hasLocale(value) ? value : defaultLocale;
}

/** Latest notifications for the bell (polled by the client). */
export async function fetchNotifications(lang: string): Promise<NotificationFeed> {
  return getNotifications(toLocale(lang));
}

/** Marks one of the signed-in person's notifications as read. RLS limits it to their own. */
export async function markNotificationRead(lang: string, id: string): Promise<void> {
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return;
  const { supabase } = await requireUser(toLocale(lang));
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", parsed.data)
    .is("read_at", null);
}

export async function markAllNotificationsRead(lang: string): Promise<void> {
  const { supabase, userId } = await requireUser(toLocale(lang));
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
}
