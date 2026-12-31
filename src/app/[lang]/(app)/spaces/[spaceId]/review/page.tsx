import { ArrowLeft, ChevronDown, CircleCheck, Filter, Info, Sparkles } from "lucide-react";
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
  AGREEMENT_CATEGORIES,
  REVIEW_ISSUE_TYPES,
  REVIEWS_PER_DAY,
  agreementHref,
  categoryFromSlug,
  categorySlug,
  type Agreement,
  type AgreementCategory,
  type AgreementFix,
  type ReviewFix,
  type ReviewIssue,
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

/** A suggested fix longer than this (or with line breaks) shows before and after on separate lines. */
const INLINE_DIFF_MAX = 140;

/**
 * Where a suggestion stands now: still to look at, already applied, or out
 * of date because its agreements changed or were deleted after the review.
 */
type IssueState = { kind: "open" } | { kind: "applied" } | { kind: "outdated"; reason: "removed" | "changed" };

type ReviewFilters = { category: AgreementCategory | null; mine: boolean };

export default async function ReviewPage({ params, searchParams }: PageProps<"/[lang]/spaces/[spaceId]/review">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<ReviewSkeleton />}>
        <ReviewView lang={lang} dict={dict} params={params} searchParams={searchParams} />
        <SectionTour id="review" steps={dict.tours.sections.review} />
      </Suspense>
    </div>
  );
}

async function ReviewView({
  lang,
  dict,
  params,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ spaceId }, query] = await Promise.all([params, searchParams]);
  const [space, { review, left, agreementFixes }, { userId }] = await Promise.all([
    getSpace(lang, spaceId),
    getMyReview(lang, spaceId),
    getSession(),
  ]);

  const t = dict.review;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const reviewHref = `${spaceHref}/review`;
  const current = buildReviewInput(space.agreements, lang);
  const byId = new Map(space.agreements.map((a) => [a.id, a]));
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
  const issues = review?.result.issues ?? [];
  const isOwner = space.members.some((m) => m.user_id === userId && m.role === "owner");
  const changed = review ? review.content_hash !== current.hash : false;

  // Filters in the URL (?category=<slug>&mine=1), applied to suggestions and suggested links.
  const filters: ReviewFilters = {
    category: typeof query.category === "string" ? categoryFromSlug(query.category) : null,
    mine: query.mine === "1" && userId !== null,
  };
  const filterHref = (next: Partial<ReviewFilters>) => {
    const { category, mine } = { ...filters, ...next };
    const search = new URLSearchParams();
    if (category) search.set("category", categorySlug(category));
    if (mine) search.set("mine", "1");
    const text = search.toString();
    return text ? `${reviewHref}?${text}` : reviewHref;
  };
  const touches = (ids: string[], f: ReviewFilters) => {
    const agreements = ids.flatMap((id) => byId.get(id) ?? []);
    if (f.category && !agreements.some((a) => a.category === f.category)) return false;
    if (f.mine && !agreements.some((a) => a.author_id === userId)) return false;
    return true;
  };

  const reviewedAt = review ? new Date(review.created_at).getTime() : 0;
  const entries = issues.map((issue, index) => ({
    issue,
    index,
    state: issueState(issue, byId, reviewedAt, agreementFixes),
  }));
  const shown = entries.filter((entry) => touches(entry.issue.agreementIds, filters));
  const open = shown.filter((entry) => entry.state.kind === "open");
  const applied = shown.filter((entry) => entry.state.kind === "applied");
  const outdated = shown.filter((entry) => entry.state.kind === "outdated");
  const filtering = filters.category !== null || filters.mine;
  // Chip counts: every suggestion of that category (with "only mine" as chosen).
  const countFor = (category: AgreementCategory | null) =>
    entries.filter((entry) => touches(entry.issue.agreementIds, { category, mine: filters.mine })).length;

  // Agreements a new review would leave out (text budget), in review order.
  const reviewedIds = new Set(current.idMap.values());
  const leftOut = AGREEMENT_CATEGORIES.flatMap((category) =>
    space.agreements.filter((a) => a.category === category && !reviewedIds.has(a.id)),
  );

  const endOf = (agreement: Agreement) => ({
    id: agreement.id,
    title: agreement.title,
    category: agreement.category,
    href: agreementHref(spaceHref, agreement.category, agreement.id),
  });
  // Suggestions whose agreements are gone (or no longer visible) are left out.
  const linkSuggestions: LinkSuggestionView[] = (review?.result.links ?? []).flatMap((suggestion) => {
    const from = byId.get(suggestion.fromId);
    const to = byId.get(suggestion.toId);
    if (!from || !to || !touches([from.id, to.id], filters)) return [];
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

  const card = (entry: (typeof entries)[number]) =>
    review && (
      <IssueCard
        key={entry.index}
        lang={lang}
        dict={dict}
        spaceHref={spaceHref}
        reviewId={review.id}
        issue={entry.issue}
        index={entry.index}
        state={entry.state}
        byId={byId}
        agreementFixes={agreementFixes}
        userId={userId}
        left={left}
      />
    );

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
          <div className="flex flex-col gap-2 text-xs text-muted-foreground">
            <p>
              {t.lastReview.replace("{date}", `${date.format(new Date(review.created_at))} UTC`)}
              {" · "}
              <span className={changed ? "text-rb-orange-700" : "text-rb-green-700"}>
                {changed ? t.changed : t.upToDate}
              </span>
            </p>
            {changed && left > 0 && (
              <ReviewForm lang={lang} spaceId={space.id} label={t.rerun} disabled={space.agreements.length === 0} />
            )}
            {review.result.reviewed < review.result.total && (
              <p>
                {t.partial
                  .replace("{reviewed}", String(review.result.reviewed))
                  .replace("{total}", String(review.result.total))}
              </p>
            )}
            {leftOut.length > 0 && (
              <details className="group">
                <summary className="flex w-fit cursor-pointer list-none items-center gap-1 rounded-md py-0.5 font-medium text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
                  {leftOut.length === 1 ? t.leftOutOne : t.leftOut.replace("{count}", String(leftOut.length))}
                </summary>
                <p className="mt-1.5">{t.leftOutHint}</p>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {leftOut.map((agreement) => (
                    <li key={agreement.id}>
                      <AgreementChip spaceHref={spaceHref} agreement={agreement} />
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          {review.result.summary && (
            <div className="rounded-2xl border bg-card p-4 shadow-sm">
              <h2 className="mb-1 text-sm font-medium">{t.summary}</h2>
              <p className="text-sm whitespace-pre-line text-muted-foreground">{review.result.summary}</p>
            </div>
          )}

          {(issues.length > 0 || (review.result.links?.length ?? 0) > 0) && (
            <nav
              data-tour="reviewFilters"
              aria-label={t.filterLabel}
              className="flex flex-wrap items-center gap-1.5"
            >
              <Filter className="size-4 text-muted-foreground" aria-hidden />
              <ReviewChip href={filterHref({ category: null })} active={filters.category === null}>
                {t.filterAll}
                <span className="opacity-70">{countFor(null)}</span>
              </ReviewChip>
              {AGREEMENT_CATEGORIES.map((category) => {
                const count = countFor(category);
                if (count === 0 && filters.category !== category) return null;
                return (
                  <ReviewChip
                    key={category}
                    href={filterHref({ category })}
                    active={filters.category === category}
                  >
                    {dict.agreements.categories[category].label}
                    <span className="opacity-70">{count}</span>
                  </ReviewChip>
                );
              })}
              {userId && (
                <ReviewChip href={filterHref({ mine: !filters.mine })} active={filters.mine}>
                  {t.filterMine}
                </ReviewChip>
              )}
            </nav>
          )}

          {issues.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              {t.clean}
            </p>
          ) : open.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">
              {filtering ? t.filterEmpty : t.noneOpen}
            </p>
          ) : (
            REVIEW_ISSUE_TYPES.map((type) => {
              const group = open.filter((entry) => entry.issue.type === type);
              if (group.length === 0) return null;
              const hue = RAINBOW[ISSUE_HUES[type]];
              return (
                <section key={type} className="flex flex-col gap-2">
                  <h2 className="flex items-center gap-2 text-sm font-medium">
                    <span className={cn("size-2 rounded-full", hue.dot)} aria-hidden />
                    {t.types[type]} <span className="text-muted-foreground">· {group.length}</span>
                  </h2>
                  <ul className="flex flex-col gap-2">{group.map(card)}</ul>
                </section>
              );
            })
          )}

          {applied.length > 0 && (
            <FoldedGroup title={t.appliedSection} count={applied.length}>
              <ul className="flex flex-col gap-2">{applied.map(card)}</ul>
            </FoldedGroup>
          )}

          {outdated.length > 0 && (
            <FoldedGroup title={t.outdatedSection} count={outdated.length} hint={t.outdatedHint}>
              <ul className="flex flex-col gap-2">{outdated.map(card)}</ul>
            </FoldedGroup>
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

/** The current text of the field a fix targets. */
function fieldText(agreement: Agreement, field: ReviewFix["field"]): string {
  return normalizeText(field === "title" ? agreement.title : agreement.description);
}

/** The newest "Fix this agreement" correction made from its current text, or already applied to it. */
function findAgreementFix(
  agreement: Agreement,
  type: "spelling" | "clarity",
  agreementFixes: AgreementFix[],
): AgreementFix | undefined {
  const hash = buildAgreementFixInput(agreement, type).hash;
  return agreementFixes.find(
    (row) =>
      row.result.agreementId === agreement.id &&
      row.result.type === type &&
      (row.content_hash === hash || row.result.fixes.some((fix) => fieldText(agreement, fix.field) === fix.text)),
  );
}

function issueState(
  issue: ReviewIssue,
  byId: Map<string, Agreement>,
  reviewedAt: number,
  agreementFixes: AgreementFix[],
): IssueState {
  const agreements = issue.agreementIds.map((id) => byId.get(id));
  if (agreements.length === 0 || agreements.some((a) => !a)) return { kind: "outdated", reason: "removed" };
  const list = agreements as Agreement[];
  const first = list[0];

  // One-click fixes: compare the field with what was reviewed and with the fix.
  if (issue.fix) {
    const now = fieldText(first, issue.fix.field);
    if (now === issue.fix.text) return { kind: "applied" };
    if (now === issue.fix.original) return { kind: "open" };
    return { kind: "outdated", reason: "changed" };
  }
  // "Fix this agreement": applied once every fix of its correction is in place.
  if ((issue.type === "spelling" || issue.type === "clarity") && list.length === 1) {
    const done = findAgreementFix(first, issue.type, agreementFixes);
    if (done && done.result.fixes.length > 0 && done.result.fixes.every((fix) => fieldText(first, fix.field) === fix.text)) {
      return { kind: "applied" };
    }
    if (done) return { kind: "open" };
  }
  // Anything else: out of date once one of its agreements was edited after the review.
  if (list.some((a) => new Date(a.updated_at).getTime() > reviewedAt)) return { kind: "outdated", reason: "changed" };
  return { kind: "open" };
}

function IssueCard({
  lang,
  dict,
  spaceHref,
  reviewId,
  issue,
  index,
  state,
  byId,
  agreementFixes,
  userId,
  left,
}: {
  lang: Locale;
  dict: Dictionary;
  spaceHref: string;
  reviewId: string;
  issue: ReviewIssue;
  index: number;
  state: IssueState;
  byId: Map<string, Agreement>;
  agreementFixes: AgreementFix[];
  userId: string | null;
  left: number;
}) {
  const t = dict.review;
  const hue = RAINBOW[ISSUE_HUES[issue.type]];
  const outdated = state.kind === "outdated";
  const first = byId.get(issue.agreementIds[0]);

  return (
    <li
      className={cn(
        "flex flex-col gap-2 rounded-2xl border border-l-4 bg-card p-4 shadow-sm",
        hue.accent,
        outdated && "opacity-80",
      )}
    >
      <ul className="flex flex-wrap gap-1.5">
        {state.kind !== "open" && (
          <li className={cn("rounded-full px-2 py-0.5 text-xs font-medium", hue.chip)}>{t.types[issue.type]}</li>
        )}
        {issue.agreementIds.map((id) => {
          const agreement = byId.get(id);
          return (
            <li key={id}>
              {agreement ? (
                <AgreementChip spaceHref={spaceHref} agreement={agreement} />
              ) : (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{t.removed}</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-sm break-words">{issue.message}</p>
      {issue.fix ? (
        <FixBlock lang={lang} dict={dict} reviewId={reviewId} index={index} fix={issue.fix} agreement={first} userId={userId} />
      ) : (
        <>
          {issue.suggestion && (
            <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm break-words">
              <span className="font-medium">{t.suggestion}: </span>
              {issue.suggestion}
            </p>
          )}
          {outdated ? (
            <p className="text-xs text-muted-foreground">{state.reason === "removed" ? t.removedNote : t.stale}</p>
          ) : (
            (issue.type === "spelling" || issue.type === "clarity") &&
            issue.agreementIds.length === 1 && (
              <WholeAgreementFix
                lang={lang}
                dict={dict}
                reviewId={reviewId}
                index={index}
                type={issue.type}
                agreement={first}
                agreementFixes={agreementFixes}
                userId={userId}
                left={left}
              />
            )
          )}
        </>
      )}
      {outdated && issue.fix && state.reason === "removed" && (
        <p className="text-xs text-muted-foreground">{t.removedNote}</p>
      )}
    </li>
  );
}

function AgreementChip({ spaceHref, agreement }: { spaceHref: string; agreement: Agreement }) {
  const meta = CATEGORY_META[agreement.category];
  return (
    <Link
      href={agreementHref(spaceHref, agreement.category, agreement.id)}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium underline-offset-4 hover:underline",
        meta.chip,
      )}
    >
      <meta.icon className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{agreement.title}</span>
    </Link>
  );
}

function ReviewChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition",
        active
          ? "border-transparent bg-rb-blue-100 font-medium text-rb-blue-800"
          : "bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/** A group folded by default (applied or out-of-date suggestions). */
function FoldedGroup({
  title,
  count,
  hint,
  children,
}: {
  title: string;
  count: number;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group flex flex-col gap-2">
      <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-md py-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        {title} <span className="text-muted-foreground">· {count}</span>
      </summary>
      {hint && <p className="mb-2 text-xs text-muted-foreground">{hint}</p>}
      {children}
    </details>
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
  const current = agreement ? fieldText(agreement, fix.field) : null;
  const applied = current === fix.text;
  const applicable = current === fix.original;
  const field = fix.field === "title" ? t.fieldTitle : t.fieldDetails;
  const long = fix.original.length > INLINE_DIFF_MAX || fix.original.includes("\n") || fix.text.includes("\n");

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
      {long ? (
        <div className="flex flex-col gap-1.5 rounded-xl bg-muted/50 px-3 py-2 text-sm break-words">
          <p className="font-medium">
            {t.suggestion} ({field}):
          </p>
          <p>
            <span className="text-xs font-medium text-muted-foreground">{t.before}: </span>
            <TextDiff before={fix.original} after={fix.text} side="before" />
          </p>
          <p>
            <span className="text-xs font-medium text-muted-foreground">{t.after}: </span>
            <TextDiff before={fix.original} after={fix.text} side="after" />
          </p>
        </div>
      ) : (
        <p className="rounded-xl bg-muted/50 px-3 py-2 text-sm break-words">
          <span className="font-medium">
            {t.suggestion} ({field}):{" "}
          </span>
          <TextDiff before={fix.original} after={fix.text} side="both" />
        </p>
      )}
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

  const done = findAgreementFix(agreement, type, agreementFixes);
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
