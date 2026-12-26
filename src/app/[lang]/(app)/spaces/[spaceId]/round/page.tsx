import { ArrowLeft, ClipboardList } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CloseRoundButton, StartRoundForm } from "@/components/rounds/round-forms";
import { RoundStepper, type StepperItem } from "@/components/rounds/round-stepper";
import { RoundSummary } from "@/components/rounds/round-summary";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace, getSpaceRounds } from "@/lib/dal";
import {
  AGREEMENT_CATEGORIES,
  agreementHref,
  displayName,
  roundParties,
  type AgreementCategory,
  type SpaceRound,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function RoundPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/round">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<RoundSkeleton />}>
        <RoundView lang={lang} dict={dict} params={params} />
        <SectionTour id="round" steps={dict.tours.sections.round} />
      </Suspense>
    </div>
  );
}

async function RoundView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, rounds, { userId }] = await Promise.all([
    getSpace(lang, spaceId),
    getSpaceRounds(lang, spaceId),
    getSession(),
  ]);
  if (!userId) notFound();

  const t = dict.round;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const isOwner = space.owner_id === userId;
  const memberIds = space.members.map((m) => m.user_id);
  const nameOf = (id: string | null) =>
    id ? displayName(space.members.find((m) => m.user_id === id)?.profile) : "—";
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
  // Category order, as everywhere else.
  const ordered = AGREEMENT_CATEGORIES.flatMap((c) => space.agreements.filter((a) => a.category === c));
  const categoryLabels = Object.fromEntries(
    AGREEMENT_CATEGORIES.map((c) => [c, dict.agreements.categories[c].label]),
  ) as Record<AgreementCategory, string>;
  const open = rounds.open;

  const summaryProps = { lang, agreements: ordered, members: space.members, viewerId: userId, isOwner, dict };

  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-teal-100 text-rb-teal-800">
          <ClipboardList className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.intro}</p>
        </div>
      </header>

      {open ? (
        <>
          <div
            data-tour="roundStatus"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rb-teal-200 bg-rb-teal-50 px-4 py-3"
          >
            <p className="text-sm">
              {t.startedBy.replace("{name}", nameOf(open.startedBy)).replace("{date}", date.format(new Date(open.startedAt)))}
            </p>
            {(open.startedBy === userId || isOwner) && (
              <CloseRoundButton
                lang={lang}
                roundId={open.id}
                label={t.close}
                title={t.closeTitle}
                description={t.closeDescription}
                cancelLabel={dict.common.cancel}
              />
            )}
          </div>
          <div data-tour="roundStepper">
            <MyStep lang={lang} round={open} ordered={ordered} memberIds={memberIds} userId={userId} categoryLabels={categoryLabels} dict={dict} />
          </div>
          <section data-tour="roundSummary" className="flex flex-col gap-3">
            <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">{t.summarySoFar}</h2>
            <RoundSummary round={open} {...summaryProps} />
          </section>
        </>
      ) : (
        <section data-tour="roundStart" className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">{space.agreements.length === 0 ? t.emptyError : t.startHint}</p>
          <StartRoundForm lang={lang} spaceId={space.id} label={t.start} disabled={space.agreements.length === 0} />
        </section>
      )}

      {rounds.closed.length > 0 && (
        <section data-tour="roundPast" className="flex flex-col gap-3">
          <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">{t.past}</h2>
          {rounds.closed.map((round, i) => (
            <details key={round.id} open={i === 0 && !open} className="group rounded-2xl border bg-card p-4 shadow-sm">
              <summary className="cursor-pointer list-inside text-sm font-medium">
                {closedLabel(round, t, date, nameOf)}
                <span className="font-normal text-muted-foreground">
                  {" · "}
                  {t.answeredCount.replace("{count}", String(new Set(round.answers.map((a) => a.agreementId)).size))}
                </span>
              </summary>
              <div className="mt-3">
                <RoundSummary round={round} {...summaryProps} />
              </div>
            </details>
          ))}
        </section>
      )}
    </>
  );
}

function closedLabel(
  round: SpaceRound,
  t: Dictionary["round"],
  date: Intl.DateTimeFormat,
  nameOf: (id: string | null) => string,
) {
  const day = date.format(new Date(round.closedAt ?? round.startedAt));
  return round.closeReason === "complete"
    ? t.closedAuto.replace("{date}", day)
    : t.closedManual.replace("{date}", day).replace("{name}", nameOf(round.closedBy));
}

/** The viewer's own agreements in the open round, one at a time. */
function MyStep({
  lang,
  round,
  ordered,
  memberIds,
  userId,
  categoryLabels,
  dict,
}: {
  lang: Locale;
  round: SpaceRound;
  ordered: Awaited<ReturnType<typeof getSpace>>["agreements"];
  memberIds: string[];
  userId: string;
  categoryLabels: Record<AgreementCategory, string>;
  dict: Dictionary;
}) {
  const items: StepperItem[] = ordered
    .filter((a) => roundParties(a, memberIds).includes(userId))
    .map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      needs: a.needs,
      category: a.category,
      href: agreementHref(`/${lang}/spaces/${a.space_id}`, a.category, a.id),
    }));
  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed bg-card px-4 py-6 text-center text-sm text-muted-foreground">
        {dict.round.nothingToAnswer}
      </p>
    );
  }
  const mine = Object.fromEntries(
    round.answers.filter((a) => a.userId === userId).map((a) => [a.agreementId, { answer: a.answer, comment: a.comment }]),
  );
  return (
    <RoundStepper
      lang={lang}
      roundId={round.id}
      items={items}
      mine={mine}
      categoryLabels={categoryLabels}
      needsLabel={dict.agreements.needsField}
      copy={dict.round}
    />
  );
}

function RoundSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-72 animate-pulse rounded-lg bg-muted" />
      <div className="h-64 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
