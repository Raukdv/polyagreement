import { ArrowLeft, CircleCheck, Info, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { TextDiff } from "@/components/agreements/text-diff";
import { ApplyFix } from "@/components/review/apply-fix";
import { FixAgreementButton } from "@/components/review/fix-agreement-button";
import { LinkSuggestions, type LinkSuggestionView } from "@/components/review/link-suggestions";
import { ReviewForm } from "@/components/review/review-form";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { buildAgreementFixInput, buildReviewInput, DETAILS_MAX, normalizeText } from "@/lib/ai/review";
import { getMyReview, getSession, getSpace } from "@/lib/dal";
import { areLinked, canManageLinks, relationFrom } from "@/lib/links";
import { RAINBOW, type RainbowHue } from "@/lib/rainbow";
import {
  REVIEW_ISSUE_TYPES,
  REVIEWS_PER_DAY,
  categorySlug,
  type Agreement,
  type AgreementFix,
  type ReviewFix,
  type ReviewIssueType,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

const ISSUE_HUES: Record<ReviewIssueType, RainbowHue> = {
  spelling: "teal",
  clarity: "blue",
  duplicate: "yellow",
  contradiction: "red",
  category: "violet",
};

export default async function ReviewPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/review">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<ReviewSkeleton />}>
        <ReviewView lang={lang} dict={dict} params={params} />
        <SectionTour id="review" steps={dict.tours.sections.review} />
      </Suspense>
    </div>
  );
}

async function ReviewView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, { review, left, agreementFixes }, { userId }] = await Promise.all([
    getSpace(lang, spaceId),
    getMyReview(lang, spaceId),
    getSession(),
  ]);

  const t = dict.review;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const current = buildReviewInput(space.agreements, lang);
  const byId = new Map(space.agreements.map((a) => [a.id, a]));
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const issues = review?.result.issues ?? [];
  const isOwner = space.members.some((m) => m.user_id === userId && m.role === "owner");
  const endOf = (agreement: Agreement) => ({
    id: agreement.id,
    title: agreement.title,
    category: agreement.category,
    href: `${spaceHref}/${categorySlug(agreement.category)}#agreement-${agreement.id}`,
  });
  // Suggestions whose agreements are gone (or no longer visible) are left out.
  const linkSuggestions: LinkSuggestionView[] = (review?.result.links ?? []).flatMap((suggestion) => {
    const from = byId.get(suggestion.fromId);
    const to = byId.get(suggestion.toId);
    if (!from || !to) return [];
    return [
      {
        key: `${from.id}:${to.id}`,
        from: endOf(from),
        to: endOf(to),
        relation: relationFrom({ from_id: from.id, to_id: to.id, kind: suggestion.kind }, from.id),
        reason: suggestion.reason,
        linked: areLinked(space.links, from.id, to.id),
        allowed: userId ? canManageLinks(from, userId, isOwner) || canManageLinks(to, userId, isOwner) : false,
      },
    ];
  });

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
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-orange-100 text-rb-orange-700">
          <Sparkles className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      <section data-tour="reviewRun" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="flex gap-3 rounded-xl bg-rb-orange-50 p-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-rb-orange-700" aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="font-medium">{t.privacyTitle}</p>
            <p className="text-muted-foreground">{t.privacy}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {left > 0
              ? t.left.replace("{count}", String(left)).replace("{total}", String(REVIEWS_PER_DAY))
              : t.noneLeft.replace("{total}", String(REVIEWS_PER_DAY))}
          </p>
          <ReviewForm
            lang={lang}
            spaceId={space.id}
            label={review ? t.rerun : t.run}
            disabled={space.agreements.length === 0 || left === 0}
          />
        </div>
      </section>

      {!review ? (
        <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {space.agreements.length === 0 ? t.empty : t.neverRun}
        </p>
      ) : (
        <section data-tour="reviewResults" className="flex flex-col gap-4">
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            <p>
              {t.lastReview.replace("{date}", `${date.format(new Date(review.created_at))} UTC`)}
              {" · "}
              <span className={review.content_hash === current.hash ? "text-rb-green-700" : "text-rb-orange-700"}>
                {review.content_hash === current.hash ? t.upToDate : t.changed}
              </span>
            </p>
            {review.result.reviewed < review.result.total && (
              <p>
                {t.partial
                  .replace("{reviewed}", String(review.result.reviewed))
                  .replace("{total}", String(review.result.total))}
              </p>
            )}
          </div>

          {review.result.summary && (
            <div className="rounded-2xl border bg-card p-4 shadow-sm">
              <h2 className="mb-1 text-sm font-medium">{t.summary}</h2>
              <p className="text-sm whitespace-pre-line text-muted-foreground">{review.result.summary}</p>
            </div>
          )}

          {issues.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              {t.clean}
            </p>
          ) : (
            REVIEW_ISSUE_TYPES.map((type) => {
              const group = issues.filter((issue) => issue.type === type);
              if (group.length === 0) return null;
              const hue = RAINBOW[ISSUE_HUES[type]];
              return (
                <section key={type} className="flex flex-col gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-medium">
                    <span className={cn("size-2 rounded-full", hue.dot)} aria-hidden />
                    {t.types[type]} <span className="text-muted-foreground">· {group.length}</span>
                  </h2>
                  <ul className="flex flex-col gap-2">
                    {group.map((issue) => (
                      <li
                        key={issues.indexOf(issue)}
                        className={cn(
                          "flex flex-col gap-2 rounded-2xl border border-l-4 bg-card p-4 shadow-sm",
                          hue.accent,
                        )}
                      >
                        <ul className="flex flex-wrap gap-1.5">
                          {issue.agreementIds.map((id) => {
                            const agreement = byId.get(id);
                            if (!agreement) {
                              return (
                                <li
                                  key={id}
                                  className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                                >
                                  {t.removed}
                                </li>
                              );
                            }
                            const meta = CATEGORY_META[agreement.category];
                            return (
                              <li key={id}>
                                <Link
                                  href={`${spaceHref}/${categorySlug(agreement.category)}#agreement-${id}`}
                                  className={cn(
                                    "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium underline-offset-4 hover:underline",
                                    meta.chip,
                                  )}
                                >
                                  <meta.icon className="size-3 shrink-0" aria-hidden />
                                  <span className="truncate">{agreement.title}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                        <p className="text-sm break-words">{issue.message}</p>
                        {issue.fix ? (
                          <FixBlock
                            lang={lang}
                            dict={dict}
                            reviewId={review.id}
                            index={issues.indexOf(issue)}
                            fix={issue.fix}
                            agreement={byId.get(issue.agreementIds[0])}
                            userId={userId}
                          />
                        ) : (
                          <>
                            {issue.suggestion && (
                              <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm break-words">
                                <span className="font-medium">{t.suggestion}: </span>
                                {issue.suggestion}
                              </p>
                            )}
                            {(issue.type === "spelling" || issue.type === "clarity") &&
                              issue.agreementIds.length === 1 && (
                                <WholeAgreementFix
                                  lang={lang}
                                  dict={dict}
                                  reviewId={review.id}
                                  index={issues.indexOf(issue)}
                                  type={issue.type}
                                  agreement={byId.get(issue.agreementIds[0])}
                                  agreementFixes={agreementFixes}
                                  userId={userId}
                                  left={left}
                                />
                              )}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })
          )}

          {linkSuggestions.length > 0 && (
            <LinkSuggestions
              lang={lang}
              reviewId={review.id}
              suggestions={linkSuggestions}
              copy={{ review: t, links: dict.links }}
            />
          )}

          <p className="text-xs text-muted-foreground">{t.disclaimer}</p>
        </section>
      )}
    </>
  );
}

/**
 * A one-click fix: the word diff, then "Apply" while the field still reads as
 * reviewed, "Applied" once it matches the fix, or why it cannot be applied.
 */
function FixBlock({
  lang,
  dict,
  reviewId,
  index,
  fix,
  agreement,
  userId,
}: {
  lang: Locale;
  dict: Dictionary;
  reviewId: string;
  index: number;
  fix: ReviewFix;
  agreement: Agreement | undefined;
  userId: string | null;
}) {
  const t = dict.review;
  const current = agreement ? normalizeText(fix.field === "title" ? agreement.title : agreement.description) : null;
  const applied = current === fix.text;
  const applicable = current === fix.original;

  let footer: React.ReactNode = null;
  if (applied) {
    footer = (
      <span className="inline-flex w-fit items-center gap-1 rounded-full bg-rb-green-100 px-2 py-0.5 text-xs font-medium text-rb-green-800">
        <CircleCheck className="size-3.5" aria-hidden />
        {t.appliedBadge}
      </span>
    );
  } else if (agreement && applicable) {
    if (agreement.author_id !== userId) footer = <p className="text-xs text-muted-foreground">{t.onlyAuthor}</p>;
    else if (agreement.negotiation?.status === "open")
      footer = <p className="text-xs text-muted-foreground">{t.locked}</p>;
    else
      footer = (
        <ApplyFix
          lang={lang}
          reviewId={reviewId}
          index={index}
          fix={fix}
          agreementTitle={agreement.title}
          copy={{ review: t, common: dict.common }}
        />
      );
  } else if (agreement) {
    footer = <p className="text-xs text-muted-foreground">{t.stale}</p>;
  }

  return (
    <>
      <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm break-words">
        <span className="font-medium">
          {t.suggestion} ({fix.field === "title" ? t.fieldTitle : t.fieldDetails}):{" "}
        </span>
        <TextDiff before={fix.original} after={fix.text} side="both" />
      </p>
      {footer}
    </>
  );
}

/**
 * For a spelling or clarity suggestion that cannot be applied on its own:
 * why, and "Fix this agreement" (the whole agreement, one daily request).
 * Once there is a correction for the current text, its fixes show here.
 */
function WholeAgreementFix({
  lang,
  dict,
  reviewId,
  index,
  type,
  agreement,
  agreementFixes,
  userId,
  left,
}: {
  lang: Locale;
  dict: Dictionary;
  reviewId: string;
  index: number;
  type: "spelling" | "clarity";
  agreement: Agreement | undefined;
  agreementFixes: AgreementFix[];
  userId: string | null;
  left: number;
}) {
  if (!agreement) return null;
  const t = dict.review;
  const long = normalizeText(agreement.description).length > DETAILS_MAX;
  const note = <p className="text-xs text-muted-foreground">{long ? t.partialNote : t.manualNote}</p>;

  // The newest correction made from the current text, or already applied to it.
  const hash = buildAgreementFixInput(agreement, type).hash;
  const current = (field: ReviewFix["field"]) =>
    normalizeText(field === "title" ? agreement.title : agreement.description);
  const done = agreementFixes.find(
    (row) =>
      row.result.agreementId === agreement.id &&
      row.result.type === type &&
      (row.content_hash === hash || row.result.fixes.some((fix) => current(fix.field) === fix.text)),
  );
  if (done) {
    if (done.result.fixes.length === 0) return <p className="text-xs text-muted-foreground">{t.fixNone}</p>;
    return done.result.fixes.map((fix, fixIndex) => (
      <FixBlock
        key={fix.field}
        lang={lang}
        dict={dict}
        reviewId={done.id}
        index={fixIndex}
        fix={fix}
        agreement={agreement}
        userId={userId}
      />
    ));
  }

  if (agreement.author_id !== userId) {
    return (
      <>
        {note}
        <p className="text-xs text-muted-foreground">{t.onlyAuthor}</p>
      </>
    );
  }
  return (
    <>
      {note}
      <FixAgreementButton
        lang={lang}
        reviewId={reviewId}
        index={index}
        label={t.fixButton}
        hint={left > 0 ? t.fixCost : t.noneLeft.replace("{total}", String(REVIEWS_PER_DAY))}
        disabled={left === 0}
      />
    </>
  );
}

function ReviewSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-72 animate-pulse rounded-lg bg-muted" />
      <div className="h-32 animate-pulse rounded-2xl bg-muted" />
      {[0, 1].map((i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
