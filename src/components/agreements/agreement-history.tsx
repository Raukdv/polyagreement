"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { ChangeComparison } from "@/components/agreements/change-comparison";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { loadAgreementHistory, restoreAgreementVersion, type HistoryResult } from "@/lib/actions/history";
import { formatDay } from "@/lib/day";
import {
  displayName,
  HISTORY_VERSION_KINDS,
  type Agreement,
  type AgreementHistoryEvent,
  type AgreementLink,
} from "@/lib/types";

type Copy = {
  history: Dictionary["history"];
  agreements: Dictionary["agreements"];
  values: Dictionary["values"];
  negotiation: Dictionary["negotiation"];
  common: Dictionary["common"];
};

type Props = {
  lang: Locale;
  agreement: Agreement;
  /** Agreements the person can see (titles of linked agreements). */
  allAgreements: Agreement[];
  links: AgreementLink[];
  currentUserId: string;
  copy: Copy;
};

const CHANGE_KINDS = new Set<AgreementHistoryEvent["kind"]>(["edited", "negotiated", "restored"]);

/**
 * Every change of one agreement, newest first. Loaded when the panel opens and
 * again whenever the agreement changes. The author can go back to an earlier
 * version of the text (the database checks who and when).
 */
export function AgreementHistory({ lang, agreement, allAgreements, links, currentUserId, copy }: Props) {
  const t = copy.history;
  const [result, setResult] = useState<HistoryResult | null>(null);

  // Anything that adds an event changes this, so the list reloads after each change.
  const signature = JSON.stringify([
    agreement,
    links.filter((l) => l.from_id === agreement.id || l.to_id === agreement.id),
  ]);

  useEffect(() => {
    let active = true;
    loadAgreementHistory(lang, agreement.id).then((next) => {
      if (active) setResult(next);
    });
    return () => {
      active = false;
    };
  }, [lang, agreement.id, signature]);

  if (!result) {
    return <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">{t.loading}</p>;
  }
  if (!result.ok) {
    return <p className="mt-2 border-t pt-2 text-xs text-destructive">{result.message}</p>;
  }
  return (
    <HistoryTimeline
      lang={lang}
      events={result.events}
      agreement={agreement}
      allAgreements={allAgreements}
      currentUserId={currentUserId}
      copy={copy}
    />
  );
}

/** The list itself, from events already loaded. */
export function HistoryTimeline({
  lang,
  events: allEvents,
  agreement,
  allAgreements,
  currentUserId,
  copy,
}: Omit<Props, "links"> & { events: AgreementHistoryEvent[] }) {
  const t = copy.history;
  // Linked agreements the person cannot see are left out (their titles stay private).
  const visibleIds = new Set(allAgreements.map((a) => a.id));
  const events = allEvents.filter(
    (e) => !(e.kind === "link_added" || e.kind === "link_removed") || !e.relatedAgreementId || visibleIds.has(e.relatedAgreementId),
  );
  const currentVersionId = events.find((e) => HISTORY_VERSION_KINDS.includes(e.kind))?.id;
  const canRestore = agreement.author_id === currentUserId && agreement.negotiation?.status !== "open";
  const dateFormat = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" });

  return (
    <section aria-label={t.title} className="mt-2 border-t pt-2">
      <h4 className="mb-2 text-xs font-medium text-muted-foreground">{t.title}</h4>
      {events.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t.empty}</p>
      ) : (
        <ol className="flex flex-col gap-2.5 border-l pl-3">
          {events.map((event) => (
            <HistoryEntry
              key={event.id}
              lang={lang}
              event={event}
              agreement={agreement}
              allAgreements={allAgreements}
              isCurrent={event.id === currentVersionId}
              canRestore={canRestore}
              date={dateFormat.format(new Date(event.createdAt))}
              copy={copy}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function HistoryEntry({
  lang,
  event,
  agreement,
  allAgreements,
  isCurrent,
  canRestore,
  date,
  copy,
}: {
  lang: Locale;
  event: AgreementHistoryEvent;
  agreement: Agreement;
  allAgreements: Agreement[];
  isCurrent: boolean;
  canRestore: boolean;
  date: string;
  copy: Copy;
}) {
  const t = copy.history;
  const [showChange, setShowChange] = useState(false);
  const isVersion = HISTORY_VERSION_KINDS.includes(event.kind);
  const isChange = CHANGE_KINDS.has(event.kind);
  const sameAsCurrent =
    event.title === agreement.title &&
    (event.description ?? "") === (agreement.description ?? "") &&
    (event.needs ?? "") === (agreement.needs ?? "");
  const categoryChanged = Boolean(event.oldCategory && event.category && event.oldCategory !== event.category);

  return (
    <li className="relative">
      <span aria-hidden className="absolute top-1.5 -left-[17px] size-2 rounded-full border-2 border-card bg-muted-foreground/50" />
      <p className="text-sm break-words">{describe(lang, event, allAgreements, copy)}</p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <time dateTime={event.createdAt}>{date}</time>
        {isCurrent && (
          <span className="rounded-full bg-muted px-1.5 py-px text-[11px] font-medium text-foreground">{t.current}</span>
        )}
      </p>

      {isVersion && event.title !== null && (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-expanded={showChange}
            onClick={() => setShowChange((open) => !open)}
          >
            {showChange ? t.hideChange : t.showChange}
          </Button>
          {canRestore && !sameAsCurrent && (
            <ConfirmAction
              action={restoreAgreementVersion}
              fields={{ lang, versionId: event.id }}
              title={t.restoreTitle}
              description={t.restoreDescription}
              confirmLabel={t.restore}
              cancelLabel={copy.common.cancel}
              confirmVariant="default"
              trigger={
                <Button type="button" variant="ghost" size="xs">
                  <RotateCcw aria-hidden />
                  {t.restore}
                </Button>
              }
            />
          )}
        </div>
      )}

      {showChange && event.title !== null && (
        <div className="mt-1.5 flex flex-col gap-1.5">
          {isChange && event.oldTitle !== null ? (
            <ChangeComparison
              before={{ title: event.oldTitle, description: event.oldDescription, needs: event.oldNeeds }}
              after={{ title: event.title, description: event.description, needs: event.needs }}
              labels={{
                before: t.before,
                after: t.after,
                noDetails: copy.negotiation.noDetails,
                needs: copy.agreements.needsField,
              }}
            />
          ) : (
            <div className="rounded-xl border bg-background/70 p-3">
              <p className="mb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{t.version}</p>
              <p className="text-sm font-medium break-words">{event.title}</p>
              {event.description && (
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted-foreground break-words">
                  {event.description}
                </p>
              )}
              {event.needs && (
                <div className="mt-2 border-t pt-2">
                  <p className="text-[11px] font-medium text-muted-foreground">{copy.agreements.needsField}</p>
                  <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-line text-muted-foreground break-words">
                    {event.needs}
                  </p>
                </div>
              )}
            </div>
          )}
          {categoryChanged && event.oldCategory && event.category && (
            <p className="text-xs text-muted-foreground">
              {t.categoryChange
                .replace("{from}", copy.agreements.categories[event.oldCategory].label)
                .replace("{to}", copy.agreements.categories[event.category].label)}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/** One line of text for an event, with names, titles and labels filled in. */
function describe(lang: Locale, event: AgreementHistoryEvent, allAgreements: Agreement[], copy: Copy): string {
  const t = copy.history;
  const ev = t.events;
  const actor = event.actor ? displayName(event.actor) : t.someone;
  const person = event.subject ? displayName(event.subject) : t.someone;
  const self = event.actorId !== null && event.actorId === event.subjectId;

  switch (event.kind) {
    case "initial":
    case "accepted":
      return ev[event.kind];
    case "participant_added":
      return (self ? ev.participant_joined : ev.participant_added).replace("{actor}", actor).replace("{person}", person);
    case "participant_removed":
      return (self ? ev.participant_left : ev.participant_removed).replace("{actor}", actor).replace("{person}", person);
    case "visibility":
      return ev.visibility
        .replace("{actor}", actor)
        .replace("{visibility}", event.visibility ? copy.agreements.visibility[event.visibility] : "");
    case "external_added":
    case "external_removed":
      return ev[event.kind].replace("{actor}", actor).replace("{name}", event.label ?? t.someone);
    case "safe_word_added":
    case "safe_word_removed":
      return ev[event.kind].replace("{actor}", actor).replace("{word}", event.label ?? "");
    case "link_added":
    case "link_removed": {
      const related = allAgreements.find((a) => a.id === event.relatedAgreementId);
      const title = related ? t.quoted.replace("{title}", related.title) : t.deletedAgreement;
      return ev[event.kind].replace("{actor}", actor).replace("{agreement}", title);
    }
    case "value_added":
    case "value_removed": {
      const catalog = copy.values.catalogLabels as Record<string, string>;
      const value = (event.valueKey ? catalog[event.valueKey] : null) ?? event.label ?? event.valueKey ?? "";
      return ev[event.kind].replace("{actor}", actor).replace("{value}", value);
    }
    case "review_set":
    case "review_due": {
      const text = event.trial ? ev[`${event.kind}_trial`] : ev[event.kind];
      return text.replace("{actor}", actor).replace("{date}", event.reviewOn ? formatDay(lang, event.reviewOn) : "");
    }
    default:
      return ev[event.kind].replace("{actor}", actor);
  }
}
