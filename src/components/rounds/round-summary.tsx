import { CircleDashed } from "lucide-react";
import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { PersonAvatar } from "@/components/person-avatar";
import { ANSWER_META } from "@/components/rounds/answer-meta";
import { DeleteFromRound } from "@/components/rounds/round-forms";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  agreementHref,
  displayName,
  isNegotiable,
  roundParties,
  type Agreement,
  type RoundAnswer,
  type SpaceMember,
  type SpaceRound,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Group = "talk" | "obsolete" | "works" | "pending";
const GROUPS: Group[] = ["talk", "obsolete", "works", "pending"];

type Row = { agreement: Agreement; answers: RoundAnswer[]; missing: string[] };

/**
 * Answers of a round grouped by agreement: any "needs a talk" first, then
 * "no longer applies", then "still works"; in an open round, the agreements
 * nobody answered yet. Only agreements the viewer can see.
 */
export function RoundSummary({
  lang,
  round,
  agreements,
  members,
  viewerId,
  isOwner,
  dict,
}: {
  lang: Locale;
  round: SpaceRound;
  agreements: Agreement[];
  members: SpaceMember[];
  viewerId: string;
  isOwner: boolean;
  dict: Dictionary;
}) {
  const t = dict.round;
  const open = round.closedAt === null;
  const memberIds = members.map((m) => m.user_id);
  const nameOf = (id: string) =>
    id === viewerId ? dict.members.you : displayName(members.find((m) => m.user_id === id)?.profile);
  const avatarOf = (id: string) => members.find((m) => m.user_id === id)?.profile?.avatar ?? null;
  const photoOf = (id: string) => members.find((m) => m.user_id === id)?.profile?.photo_path ?? null;

  const groups = new Map<Group, Row[]>(GROUPS.map((g) => [g, []]));
  for (const agreement of agreements) {
    const answers = round.answers.filter((a) => a.agreementId === agreement.id);
    const parties = roundParties(agreement, memberIds);
    if (answers.length === 0 && (!open || parties.length === 0)) continue;
    const missing = open ? parties.filter((id) => !answers.some((a) => a.userId === id)) : [];
    const group: Group = answers.some((a) => a.answer === "talk")
      ? "talk"
      : answers.some((a) => a.answer === "obsolete")
        ? "obsolete"
        : answers.length > 0
          ? "works"
          : "pending";
    groups.get(group)!.push({ agreement, answers, missing });
  }

  if (GROUPS.every((g) => groups.get(g)!.length === 0)) {
    return <p className="text-sm text-muted-foreground">{t.summaryEmpty}</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {GROUPS.map((group) => {
        const rows = groups.get(group)!;
        if (rows.length === 0) return null;
        const Icon = group === "pending" ? CircleDashed : ANSWER_META[group].icon;
        return (
          <section key={group} className="flex flex-col gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-medium">
              <Icon
                className={cn("size-4", group === "pending" ? "text-muted-foreground" : ANSWER_META[group].heading)}
                aria-hidden
              />
              {t.groups[group]}
              <span className="text-muted-foreground">· {rows.length}</span>
            </h3>
            <ul className="flex flex-col gap-2">
              {rows.map(({ agreement, answers, missing }) => {
                const href = agreementHref(`/${lang}/spaces/${agreement.space_id}`, agreement.category, agreement.id);
                const isAuthor = agreement.author_id === viewerId;
                const canDelete = isAuthor || (isOwner && agreement.visibility === "space");
                const shortcut =
                  isNegotiable(agreement.category) && roundParties(agreement, memberIds).includes(viewerId)
                    ? t.proposeChange
                    : isAuthor
                      ? t.edit
                      : t.openAgreement;
                return (
                  <li key={agreement.id} className="flex flex-col gap-1.5 rounded-xl border bg-card p-3">
                    <Link href={href} className="flex items-start gap-2 text-sm font-medium hover:underline">
                      <span
                        className={cn("mt-[0.45rem] size-1.5 shrink-0 rounded-full", CATEGORY_META[agreement.category].dot)}
                        aria-hidden
                      />
                      <span className="min-w-0 break-words">{agreement.title}</span>
                    </Link>
                    {answers.length > 0 && (
                      <ul className="flex flex-col gap-1 pl-3.5 text-sm">
                        {answers.map((a) => (
                          <li key={a.userId} className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className="inline-flex items-center gap-1.5 self-center font-medium">
                              <PersonAvatar userId={a.userId} avatar={avatarOf(a.userId)} photo={photoOf(a.userId)} className="size-4" />
                              {nameOf(a.userId)}
                            </span>
                            <span
                              className={cn("rounded-full px-1.5 py-px text-[0.7rem] font-medium", ANSWER_META[a.answer].chip)}
                            >
                              {t.answers[a.answer]}
                            </span>
                            {a.comment && <span className="break-words text-muted-foreground">«{a.comment}»</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                    {missing.length > 0 && (
                      <p className="pl-3.5 text-xs text-muted-foreground">
                        {t.missing.replace("{names}", missing.map(nameOf).join(", "))}
                      </p>
                    )}
                    {(group === "talk" || group === "obsolete") && (
                      <div className="flex flex-wrap items-center gap-1 pl-2">
                        <Link href={href} className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "text-rb-violet-800")}>
                          {group === "talk" ? shortcut : t.openAgreement}
                        </Link>
                        {group === "obsolete" && canDelete && (
                          <DeleteFromRound
                            lang={lang}
                            agreementId={agreement.id}
                            label={dict.common.delete}
                            title={dict.agreements.deleteTitle}
                            description={t.deleteDescription.replace("{title}", agreement.title)}
                            cancelLabel={dict.common.cancel}
                          />
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
