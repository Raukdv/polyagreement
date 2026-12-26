"use client";

import { CalendarClock, CircleCheck, ClipboardList, Inbox, MessageSquare, Scale, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { markNotificationRead } from "@/lib/actions/notifications";
import { agreementHref, type PendingForMe, type PendingItem, type PendingNotes, type PendingRound } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Rows shown per group; the rest is counted. */
const VISIBLE = 4;

type Copy = Dictionary["pending"];

function hrefFor(lang: Locale, item: PendingItem) {
  return agreementHref(`/${lang}/spaces/${item.spaceId}`, item.category, item.agreementId);
}

/**
 * "Waiting for you": agreements to confirm, proposals to vote on, new notes
 * and agreements of yours whose review date arrived, across all spaces, each linking to its agreement. Hidden when empty.
 */
export function PendingPanel({ lang, pending, copy }: { lang: Locale; pending: PendingForMe; copy: Copy }) {
  const total =
    pending.confirm.length + pending.vote.length + pending.notes.length + pending.review.length + pending.rounds.length;
  if (total === 0) return null;

  const groups = [
    { key: "confirm", icon: CircleCheck, tone: "text-rb-green-700", title: copy.confirm, items: pending.confirm },
    { key: "vote", icon: Scale, tone: "text-rb-yellow-800", title: copy.vote, items: pending.vote },
    { key: "notes", icon: MessageSquare, tone: "text-rb-orange-700", title: copy.notes, items: pending.notes },
    { key: "review", icon: CalendarClock, tone: "text-rb-orange-700", title: copy.review, items: pending.review },
  ].filter((group) => group.items.length > 0);
  const columns = groups.length + (pending.rounds.length > 0 ? 1 : 0);

  return (
    <section
      aria-labelledby="pending-title"
      data-tour="spacesPending"
      className="flex flex-col gap-3 rounded-2xl border border-rb-yellow-200 bg-card p-4 shadow-sm"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rb-yellow-100 text-rb-yellow-800">
          <Inbox className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id="pending-title" className="flex items-center gap-2 font-medium">
            {copy.title}
            <span className="rounded-full bg-rb-yellow-100 px-2 py-0.5 text-xs font-medium text-rb-yellow-800">
              {total}
            </span>
          </h2>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
        </div>
      </header>

      <div className={cn("grid gap-4", columns > 1 && "md:grid-cols-2", columns === 3 && "lg:grid-cols-3")}>
        {pending.rounds.length > 0 && <RoundsGroup lang={lang} rounds={pending.rounds} copy={copy} />}
        {groups.map((group) => (
          <PendingGroup
            key={group.key}
            lang={lang}
            icon={group.icon}
            tone={group.tone}
            title={group.title}
            items={group.items}
            copy={copy}
          />
        ))}
      </div>
    </section>
  );
}

function PendingGroup({
  lang,
  icon: Icon,
  tone,
  title,
  items,
  copy,
}: {
  lang: Locale;
  icon: LucideIcon;
  tone: string;
  title: string;
  items: (PendingItem | PendingNotes)[];
  copy: Copy;
}) {
  const rest = items.length - VISIBLE;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <h3 className="flex items-center gap-1.5 text-sm font-medium">
        <Icon className={cn("size-4 shrink-0", tone)} aria-hidden />
        {title}
        <span className="text-muted-foreground">· {items.length}</span>
      </h3>
      <ul className="flex flex-col gap-1">
        {items.slice(0, VISIBLE).map((item) => (
          <li key={"notificationId" in item ? item.notificationId : item.agreementId}>
            <PendingRow lang={lang} item={item} copy={copy} />
          </li>
        ))}
      </ul>
      {rest > 0 && <p className="px-2 text-xs text-muted-foreground">{copy.more.replace("{count}", String(rest))}</p>}
    </div>
  );
}

/** Spaces with an open check-in where the person still has agreements to answer. */
function RoundsGroup({ lang, rounds, copy }: { lang: Locale; rounds: PendingRound[]; copy: Copy }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <h3 className="flex items-center gap-1.5 text-sm font-medium">
        <ClipboardList className="size-4 shrink-0 text-rb-teal-700" aria-hidden />
        {copy.rounds}
        <span className="text-muted-foreground">· {rounds.length}</span>
      </h3>
      <ul className="flex flex-col gap-1">
        {rounds.map((round) => (
          <li key={round.spaceId}>
            <Link
              href={`/${lang}/spaces/${round.spaceId}/round`}
              className="group flex items-start gap-2 rounded-lg px-2 py-1.5 transition outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-rb-teal-100 text-rb-teal-800">
                <ClipboardList className="size-3" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm group-hover:underline group-hover:underline-offset-4">
                  {round.spaceName}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {round.left === 1 ? copy.roundLeftOne : copy.roundLeft.replace("{count}", String(round.left))}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PendingRow({ lang, item, copy }: { lang: Locale; item: PendingItem | PendingNotes; copy: Copy }) {
  const meta = CATEGORY_META[item.category];
  const isNotes = "notificationId" in item;
  return (
    <Link
      href={hrefFor(lang, item)}
      // Opening the agreement counts as reading its new notes (same as the bell).
      onClick={isNotes ? () => void markNotificationRead(lang, item.notificationId) : undefined}
      className="group flex items-start gap-2 rounded-lg px-2 py-1.5 transition outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md", meta.chip)}>
        <meta.icon className="size-3" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm group-hover:underline group-hover:underline-offset-4">{item.title}</span>
        <span className="truncate text-xs text-muted-foreground">
          {isNotes
            ? `${item.count === 1 ? copy.noteOne : copy.noteMany.replace("{count}", String(item.count))} · `
            : ""}
          {copy.inSpace.replace("{space}", item.spaceName)}
        </span>
      </span>
    </Link>
  );
}
