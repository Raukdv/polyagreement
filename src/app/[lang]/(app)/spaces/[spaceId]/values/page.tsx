import { ArrowLeft, Compass, Info, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CompareValuesForm, DeleteValueTag } from "@/components/values/compare-values-form";
import { STANCE_META, valueLabel } from "@/components/values/value-meta";
import { ModuleOff } from "@/components/spaces/module-off";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { buildValuesInput } from "@/lib/ai/review";
import { getMyValuesReview, getSession, getSpace } from "@/lib/dal";
import {
  REVIEWS_PER_DAY,
  agreementHref,
  categorySlug,
  displayName,
  valueKeyOf,
  type Agreement,
  type SpaceMember,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

type Status = "shared" | "toTalk" | "incomplete";

const STATUS_CLASSES: Record<Status, string> = {
  shared: "bg-rb-green-100 text-rb-green-800",
  toTalk: "bg-rb-yellow-100 text-rb-yellow-800",
  incomplete: "bg-muted text-muted-foreground",
};

/** Any nuance or disagreement → to talk about; otherwise missing stances → incomplete. */
function statusOf(principle: Agreement, members: SpaceMember[]): Status {
  const memberIds = new Set(members.map((m) => m.user_id));
  const stances = principle.stances.filter((s) => memberIds.has(s.user_id));
  if (stances.some((s) => s.stance !== "share")) return "toTalk";
  if (stances.length < members.length) return "incomplete";
  return "shared";
}

export default async function ValuesPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/values">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<ValuesSkeleton />}>
        <ValuesView lang={lang} dict={dict} params={params} />
        <SectionTour id="values" steps={dict.tours.sections.values} />
      </Suspense>
    </div>
  );
}

async function ValuesView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, { review, left }, { userId }] = await Promise.all([
    getSpace(lang, spaceId),
    getMyValuesReview(lang, spaceId),
    getSession(),
  ]);
  if (!userId) notFound();

  const t = dict.values;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  if (!space.categories.includes("base")) {
    return (
      <ModuleOff
        spaceHref={spaceHref}
        spaceName={space.name}
        title={dict.spaces.modules.offValues}
        isOwner={space.owner_id === userId}
        copy={dict.spaces.modules}
      />
    );
  }
  const principlesHref = `${spaceHref}/${categorySlug("base")}`;
  const principles = space.agreements.filter((a) => a.category === "base");
  const byId = new Map(principles.map((p) => [p.id, p]));
  const isOwner = space.owner_id === userId;
  const label = (tag: Agreement["valueTags"][number]) => valueLabel(tag, space.valueTags, t);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

  const statuses = principles.map((p) => statusOf(p, space.members));
  const count = (status: Status) => statuses.filter((s) => s === status).length;

  // Values in use, most used first.
  const inUse = new Map<string, { key: string; label: string; count: number }>();
  for (const principle of principles) {
    for (const tag of principle.valueTags) {
      const key = valueKeyOf(tag);
      const entry = inUse.get(key);
      if (entry) entry.count++;
      else inUse.set(key, { key, label: label(tag), count: 1 });
    }
  }
  const values = [...inUse.values()].sort((a, b) => b.count - a.count);
  const usage = (tagId: string) => (inUse.get(`c-${tagId}`)?.count ?? 0);
  const countLabel = (n: number) => (n === 1 ? t.principlesCountOne : t.principlesCount.replace("{n}", String(n)));

  const current = buildValuesInput(principles, space.members.map((m) => m.user_id), label, lang);
  const withStances = principles.filter((p) => p.stances.length > 0).length;
  const nameOf = (id: string) => (id === userId ? t.you : displayName(space.members.find((m) => m.user_id === id)?.profile));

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
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-teal-100 text-rb-teal-700">
          <Compass className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      {principles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {t.noPrinciples}
          <Link href={principlesHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t.goToPrinciples}
          </Link>
        </div>
      ) : (
        <>
          <section data-tour="valuesStats" aria-label={t.summaryTitle} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label={t.statPrinciples} value={principles.length} />
            <Stat label={t.statShared} value={count("shared")} className={STATUS_CLASSES.shared} />
            <Stat label={t.statToTalk} value={count("toTalk")} className={STATUS_CLASSES.toTalk} />
            <Stat label={t.statIncomplete} value={count("incomplete")} />
          </section>

          <section data-tour="valuesInUse" className="flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-medium">{t.valuesInUse}</h2>
            {values.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.noValuesInUse}</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {values.map((v) => (
                  <li key={v.key}>
                    <Link
                      href={`${principlesHref}?value=${encodeURIComponent(v.key)}`}
                      className="inline-flex items-center gap-1 rounded-full bg-rb-blue-50 px-2.5 py-1 text-xs text-rb-blue-800 transition hover:bg-rb-blue-100"
                    >
                      {v.label}
                      <span className="opacity-70">{v.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section data-tour="valuesMatrix" className="flex flex-col gap-2">
            <h2 className="text-sm font-medium">{t.matrixTitle}</h2>
            <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
              <table className="w-full min-w-max text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th scope="col" className="px-4 py-2 font-medium">
                      {t.principle}
                    </th>
                    {space.members.map((m) => (
                      <th key={m.user_id} scope="col" className="px-3 py-2 text-center font-medium">
                        {nameOf(m.user_id)}
                      </th>
                    ))}
                    <th scope="col" className="px-4 py-2 font-medium">
                      <span className="sr-only">{t.summaryTitle}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {principles.map((principle, index) => {
                    const status = statuses[index];
                    return (
                      <tr key={principle.id} className="border-b last:border-0">
                        <th scope="row" className="max-w-64 px-4 py-2 text-left font-normal">
                          <Link
                            href={agreementHref(spaceHref, "base", principle.id)}
                            className="line-clamp-2 underline-offset-4 hover:underline"
                          >
                            {principle.title}
                          </Link>
                        </th>
                        {space.members.map((m) => {
                          const stance = principle.stances.find((s) => s.user_id === m.user_id);
                          if (!stance) {
                            return (
                              <td key={m.user_id} className="px-3 py-2 text-center text-muted-foreground">
                                <span aria-hidden>—</span>
                                <span className="sr-only">{t.status.incomplete}</span>
                              </td>
                            );
                          }
                          const meta = STANCE_META[stance.stance];
                          const Icon = meta.icon;
                          const text = t.stances[stance.stance];
                          return (
                            <td key={m.user_id} className="px-3 py-2 text-center">
                              <span
                                className={cn("inline-flex items-center justify-center", meta.ink)}
                                title={stance.comment ? `${text}: ${stance.comment}` : text}
                              >
                                <Icon className="size-4" aria-hidden />
                                <span className="sr-only">
                                  {text}
                                  {stance.comment ? `: ${stance.comment}` : ""}
                                </span>
                              </span>
                            </td>
                          );
                        })}
                        <td className="px-4 py-2">
                          <span className={cn("rounded-full px-2 py-0.5 text-xs whitespace-nowrap", STATUS_CLASSES[status])}>
                            {t.status[status]}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section data-tour="valuesAi" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
            <div>
              <h2 className="font-medium">{t.aiTitle}</h2>
              <p className="text-sm text-muted-foreground">{t.aiHint}</p>
            </div>
            <div className="flex gap-3 rounded-xl bg-rb-teal-50 p-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-rb-teal-700" aria-hidden />
              <p className="text-muted-foreground">{t.aiPrivacy}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {current.items.length === 0
                  ? t.aiNeedStances
                  : left > 0
                    ? dict.review.left.replace("{count}", String(left)).replace("{total}", String(REVIEWS_PER_DAY))
                    : dict.review.noneLeft.replace("{total}", String(REVIEWS_PER_DAY))}
              </p>
              <CompareValuesForm
                lang={lang}
                spaceId={space.id}
                label={review ? t.aiRerun : t.aiRun}
                disabled={current.items.length === 0 || left === 0}
              />
            </div>

            {review && (
              <div className="flex flex-col gap-4 border-t pt-3">
                <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                  <p>
                    {t.aiLast.replace("{date}", `${date.format(new Date(review.created_at))} UTC`)}
                    {" · "}
                    <span className={review.content_hash === current.hash ? "text-rb-green-700" : "text-rb-orange-700"}>
                      {review.content_hash === current.hash ? t.aiUpToDate : t.aiChanged}
                    </span>
                  </p>
                  {review.result.principles < withStances && (
                    <p>
                      {t.aiPartial
                        .replace("{sent}", String(review.result.principles))
                        .replace("{total}", String(withStances))}
                    </p>
                  )}
                </div>

                {review.result.summary && (
                  <p className="text-sm whitespace-pre-line">{review.result.summary}</p>
                )}

                <ResultList
                  title={t.aiShared}
                  empty={t.aiNone}
                  className="border-rb-green-200 bg-rb-green-50"
                  entries={review.result.shared.map((entry) => ({ ...entry, question: "" }))}
                  byId={byId}
                  principlesHref={principlesHref}
                  questionLabel={t.aiQuestion}
                />
                <ResultList
                  title={t.aiDifferences}
                  empty={t.aiNone}
                  className="border-rb-yellow-200 bg-rb-yellow-50"
                  entries={review.result.differences}
                  byId={byId}
                  principlesHref={principlesHref}
                  questionLabel={t.aiQuestion}
                />
                <p className="text-xs text-muted-foreground">{dict.review.disclaimer}</p>
              </div>
            )}
          </section>
        </>
      )}

      <section data-tour="valuesCustom" className="flex flex-col gap-2 rounded-2xl border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-medium">{t.customTitle}</h2>
        {space.valueTags.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.customEmpty}</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {space.valueTags.map((tag) => (
              <li key={tag.id} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                <span className="min-w-0 truncate">
                  {tag.label} <span className="text-xs text-muted-foreground">· {countLabel(usage(tag.id))}</span>
                </span>
                {(tag.created_by === userId || isOwner) && (
                  <DeleteValueTag
                    lang={lang}
                    tagId={tag.id}
                    title={t.deleteTagTitle.replace("{label}", tag.label)}
                    description={t.deleteTagDescription}
                    label={dict.common.delete}
                    cancelLabel={dict.common.cancel}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className={cn("flex flex-col rounded-2xl border bg-card p-3 shadow-sm", className)}>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-xs opacity-80">{label}</span>
    </div>
  );
}

function ResultList({
  title,
  empty,
  className,
  entries,
  byId,
  principlesHref,
  questionLabel,
}: {
  title: string;
  empty: string;
  className: string;
  entries: { agreementIds: string[]; message: string; question: string }[];
  byId: Map<string, Agreement>;
  principlesHref: string;
  questionLabel: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((entry, index) => (
            <li key={index} className={cn("flex flex-col gap-2 rounded-xl border p-3 text-sm", className)}>
              <div className="flex flex-wrap gap-1.5">
                {entry.agreementIds.map((id) => {
                  const principle = byId.get(id);
                  return principle ? (
                    <Link
                      key={id}
                      href={`${principlesHref}?focus=${id}#agreement-${id}`}
                      className="max-w-full truncate rounded-full bg-background/80 px-2 py-0.5 text-xs font-medium underline-offset-4 hover:underline"
                    >
                      {principle.title}
                    </Link>
                  ) : null;
                })}
              </div>
              <p className="whitespace-pre-line">{entry.message}</p>
              {entry.question && (
                <p className="flex items-start gap-1.5 rounded-lg bg-background/80 px-2.5 py-1.5">
                  <MessageCircleQuestion className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <span className="sr-only">{questionLabel}: </span>
                    {entry.question}
                  </span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ValuesSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
