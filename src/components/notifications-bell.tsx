"use client";

import {
  AlarmClock,
  BadgeCheck,
  Bell,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  ClipboardCheck,
  ClipboardList,
  CircleCheck,
  CircleX,
  Handshake,
  KeyRound,
  Link2,
  MailCheck,
  MailOpen,
  MailX,
  MessageSquare,
  MessageSquareX,
  OctagonPause,
  StickyNote,
  Pencil,
  Scale,
  Tags,
  Trash2,
  Undo2,
  UserMinus,
  UserPlus,
  UserRoundCheck,
  UserX,
  Users,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { PushPrompt, usePushSync } from "@/components/push/push-prompt";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/actions/notifications";
import { formatDay } from "@/lib/day";
import { agreementHref, type AppNotification, type NotificationFeed, type NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";

const POLL_MS = 60_000;

const ICONS: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  space_added: { icon: UserPlus, tone: "bg-rb-green-100 text-rb-green-800" },
  agreement_added: { icon: Users, tone: "bg-rb-violet-100 text-rb-violet-800" },
  base_added: { icon: Handshake, tone: "bg-rb-blue-100 text-rb-blue-800" },
  note_added: { icon: MessageSquare, tone: "bg-rb-orange-100 text-rb-orange-800" },
  negotiation_requested: { icon: Scale, tone: "bg-rb-yellow-100 text-rb-yellow-800" },
  negotiation_accepted: { icon: CircleCheck, tone: "bg-rb-green-100 text-rb-green-800" },
  negotiation_rejected: { icon: CircleX, tone: "bg-rb-red-100 text-rb-red-800" },
  reminder: { icon: AlarmClock, tone: "bg-rb-teal-100 text-rb-teal-800" },
  bond_updated: { icon: Link2, tone: "bg-rb-violet-100 text-rb-violet-800" },
  agreement_linked: { icon: Waypoints, tone: "bg-rb-teal-100 text-rb-teal-800" },
  participant_added: { icon: UserRoundCheck, tone: "bg-rb-violet-100 text-rb-violet-800" },
  participant_left: { icon: UserMinus, tone: "bg-rb-orange-100 text-rb-orange-800" },
  participant_removed: { icon: UserX, tone: "bg-rb-red-100 text-rb-red-800" },
  agreement_updated: { icon: Pencil, tone: "bg-rb-blue-100 text-rb-blue-800" },
  agreement_deleted: { icon: Trash2, tone: "bg-rb-red-100 text-rb-red-800" },
  note_deleted: { icon: MessageSquareX, tone: "bg-rb-red-100 text-rb-red-800" },
  externals_changed: { icon: Users, tone: "bg-rb-teal-100 text-rb-teal-800" },
  values_changed: { icon: Tags, tone: "bg-rb-green-100 text-rb-green-800" },
  negotiation_withdrawn: { icon: Undo2, tone: "bg-rb-yellow-100 text-rb-yellow-800" },
  invitation_accepted: { icon: MailCheck, tone: "bg-rb-green-100 text-rb-green-800" },
  invitation_declined: { icon: MailX, tone: "bg-rb-orange-100 text-rb-orange-800" },
  agreement_accepted: { icon: BadgeCheck, tone: "bg-rb-green-100 text-rb-green-800" },
  space_transferred: { icon: KeyRound, tone: "bg-rb-yellow-100 text-rb-yellow-800" },
  review_set: { icon: CalendarPlus, tone: "bg-rb-violet-100 text-rb-violet-800" },
  review_cleared: { icon: CalendarX, tone: "bg-muted text-muted-foreground" },
  review_due: { icon: CalendarClock, tone: "bg-rb-orange-100 text-rb-orange-800" },
  round_started: { icon: ClipboardList, tone: "bg-rb-teal-100 text-rb-teal-800" },
  round_closed: { icon: ClipboardCheck, tone: "bg-rb-green-100 text-rb-green-800" },
  safe_word_added: { icon: OctagonPause, tone: "bg-rb-teal-100 text-rb-teal-800" },
  note_shared: { icon: StickyNote, tone: "bg-rb-yellow-100 text-rb-yellow-800" },
};

type Copy = Dictionary["notifications"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Notices whose text already names the space (no "space ·" prefix underneath). */
const SPACE_IN_TEXT = new Set<NotificationType>([
  "space_added",
  "reminder",
  "invitation_accepted",
  "invitation_declined",
  "space_transferred",
  "round_started",
  "round_closed",
  "safe_word_added",
  "note_shared",
]);

function hrefFor(lang: Locale, n: AppNotification): string {
  const space = `/${lang}/spaces/${n.spaceId}`;
  if (n.type === "round_started" || n.type === "round_closed") return `${space}/round`;
  if (n.type === "safe_word_added") return `${space}/safe-words`;
  // The note id comes in `detail`.
  if (n.type === "note_shared") return `${space}/notes${n.detail && UUID.test(n.detail) ? `#note-${n.detail}` : ""}`;
  if (!n.agreementId || !n.agreementCategory) return space;
  return agreementHref(space, n.agreementCategory, n.agreementId);
}

/** Review notices carry "trial:" and/or a YYYY-MM-DD date in `detail`. */
function reviewTemplate(copy: Copy, n: AppNotification): string | null {
  if (n.type === "review_set" && n.detail?.startsWith("trial:")) return copy.review_set_trial;
  if (n.type === "review_due" && n.detail === "trial") return copy.review_due_trial;
  return null;
}

function messageFor(lang: Locale, copy: Copy, n: AppNotification): string {
  // Grouped notices (count > 1) use the "_many" text when there is one.
  const manyKey = `${n.type}_many`;
  const template =
    reviewTemplate(copy, n) ?? (n.count > 1 && manyKey in copy ? copy[manyKey as keyof Copy] : copy[n.type]);
  const day = n.type === "review_set" ? n.detail?.replace(/^trial:/, "") : null;
  return template
    .replace("{date}", day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? formatDay(lang, day) : "")
    .replace("{actor}", n.actorName ?? copy.someone)
    .replace("{space}", n.spaceName)
    .replace("{agreement}", n.agreementTitle ?? "")
    .replace("{count}", String(n.count))
    // Name of the person added (participant_added).
    .replace("{person}", n.detail ?? copy.someone)
    // Reminder title, or the title of a deleted / no longer visible agreement.
    .replace("{title}", n.detail ?? (n.type === "reminder" ? copy.reminderDefault : ""));
}

function timeAgo(lang: Locale, iso: string, now: number): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return rtf.format(0, "minute");
}

type Props = { lang: Locale; copy: Copy; pushCopy: Dictionary["push"]; initial: NotificationFeed };

/**
 * Bell with unread count. Server-rendered first, then refreshed every
 * minute while the tab is visible, when the tab regains focus and when the
 * list is opened. Notifications are created by the database, never here.
 */
export function NotificationsBell({ lang, copy, pushCopy, initial }: Props) {
  const router = useRouter();
  usePushSync(lang);
  const [feed, setFeed] = useState(initial);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [, startTransition] = useTransition();

  const reload = useCallback(() => {
    fetchNotifications(lang)
      .then(setFeed)
      .catch(() => {
        // Offline or session expired: keep the last known list.
      });
  }, [lang]);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") reload();
    };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [reload]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setNow(Date.now());
      reload();
    }
  }

  function openNotification(n: AppNotification) {
    setOpen(false);
    if (!n.read) {
      setFeed((f) => ({
        ...f,
        unread: Math.max(0, f.unread - 1),
        items: f.items.map((item) => (item.id === n.id ? { ...item, read: true } : item)),
      }));
      startTransition(() => markNotificationRead(lang, n.id));
    }
    router.push(hrefFor(lang, n));
  }

  function markAll() {
    setFeed((f) => ({ ...f, unread: 0, items: f.items.map((item) => ({ ...item, read: true })) }));
    startTransition(() => markAllNotificationsRead(lang));
  }

  const unreadLabel = copy.unread.replace("{count}", String(feed.unread));
  // Pending invitations count too: they wait for an answer.
  const badge = feed.unread + feed.invitations;
  const invitationsText =
    feed.invitations === 1 ? copy.invitationsOne : copy.invitationsMany.replace("{count}", String(feed.invitations));

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        aria-label={
          badge > 0
            ? `${copy.open} (${[feed.unread > 0 && unreadLabel, feed.invitations > 0 && invitationsText].filter(Boolean).join(", ")})`
            : copy.open
        }
        title={copy.title}
        className="relative flex size-8 items-center justify-center rounded-lg text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted data-popup-open:text-foreground"
      >
        <Bell className="size-4" aria-hidden />
        {badge > 0 && (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rb-red-700 px-1 text-[10px] leading-none font-semibold text-white dark:bg-rb-red-600 dark:text-neutral-950"
          >
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
          <PopoverTitle className="text-sm">
            {copy.title}
            {feed.unread > 0 && <span className="ml-1.5 font-normal text-muted-foreground">· {unreadLabel}</span>}
          </PopoverTitle>
          {feed.unread > 0 && (
            <button
              type="button"
              onClick={markAll}
              className="rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {copy.markAll}
            </button>
          )}
        </div>

        <PushPrompt lang={lang} copy={pushCopy} />

        {feed.invitations > 0 && (
          <div className="border-b p-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                router.push(`/${lang}/invitations`);
              }}
              className="flex w-full items-center gap-3 rounded-lg bg-rb-violet-50 px-2 py-2 text-left transition outline-none hover:bg-rb-violet-100 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-rb-violet-100 text-rb-violet-800">
                <MailOpen className="size-3.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">{invitationsText}</span>
            </button>
          </div>
        )}

        {feed.items.length === 0 && feed.invitations === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">{copy.empty}</p>
        ) : feed.items.length === 0 ? null : (
          <ul className="max-h-96 overflow-y-auto p-1">
            {feed.items.map((n) => {
              const { icon: Icon, tone } = ICONS[n.type];
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openNotification(n)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      !n.read && "bg-rb-violet-50",
                    )}
                  >
                    <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg", tone)}>
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("line-clamp-2 text-sm", !n.read && "font-medium")}>{messageFor(lang, copy, n)}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {SPACE_IN_TEXT.has(n.type) ? null : `${n.spaceName} · `}
                        {now !== null && timeAgo(lang, n.createdAt, now)}
                      </span>
                    </span>
                    {!n.read && <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-rb-violet-600" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
