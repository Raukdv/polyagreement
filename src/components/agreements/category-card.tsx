import { ArrowRight, CalendarClock, CircleCheck, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { CategoryInfo } from "@/components/agreements/category-info";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import {
  agreementParties,
  agreementStatus,
  agreementHref,
  categorySlug,
  type Agreement,
  type AgreementCategory,
  type SpaceKind,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/** Titles shown on the card; the rest live in the category view. */
const PREVIEW = 3;

type Props = {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  /** Picks the example that fits the space (relationship, work, other). */
  kind: SpaceKind;
  category: AgreementCategory;
  agreements: Agreement[];
  currentUserId: string;
};

/**
 * Summary of one category on the space page. The whole card opens the
 * category view (stretched link); titles and "new agreement" sit above it.
 */
export function CategoryCard({ lang, dict, spaceId, kind, category, agreements, currentUserId }: Props) {
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const copy = dict.agreements.categories[category];
  const href = `/${lang}/spaces/${spaceId}/${categorySlug(category)}`;
  const mine = (a: Agreement) => agreementParties(a).includes(currentUserId);
  // Open negotiations are only loaded for their parties (RLS).
  const toReview = agreements.filter(
    (a) =>
      a.negotiation?.status === "open" && mine(a) && !a.negotiation.votes.some((v) => v.user_id === currentUserId),
  ).length;
  const toConfirm = agreements.filter(
    (a) => agreementStatus(a) === "proposed" && mine(a) && !a.confirmedBy.includes(currentUserId),
  ).length;
  // Review date reached: everyone who sees the agreement can confirm or check it again.
  const dueReview = agreements.filter((a) => a.reviewPending).length;
  const preview = agreements.slice(-PREVIEW).reverse();
  const total = agreements.length;

  return (
    <article
      className={cn(
        "group relative flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm transition",
        "hover:-translate-y-0.5 hover:shadow-md has-[.stretched-link:focus-visible]:ring-3 has-[.stretched-link:focus-visible]:ring-ring/50",
        meta.hover,
      )}
    >
      <header className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", meta.chip)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <h3 className="font-medium">
              {copy.label} <span className="text-muted-foreground">· {total}</span>
            </h3>
            <CategoryInfo
              category={category}
              label={copy.label}
              concept={copy.concept}
              example={copy.examples[kind]}
              infoLabel={dict.agreements.infoLabel}
              exampleLabel={dict.agreements.exampleLabel}
              guide={{ href: `/${lang}/guide#agreements`, label: dict.agreements.guideMore }}
            />
          </div>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
          {(toReview > 0 || toConfirm > 0 || dueReview > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {toConfirm > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-rb-green-100 px-2 py-0.5 text-xs font-medium text-rb-green-800">
                  <CircleCheck className="size-3.5" aria-hidden />
                  {toConfirm === 1
                    ? dict.agreements.toConfirmOne
                    : dict.agreements.toConfirm.replace("{n}", String(toConfirm))}
                </span>
              )}
              {dueReview > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-rb-orange-100 px-2 py-0.5 text-xs font-medium text-rb-orange-800">
                  <CalendarClock className="size-3.5" aria-hidden />
                  {dueReview === 1
                    ? dict.reviewDate.toReviewOne
                    : dict.reviewDate.toReview.replace("{n}", String(dueReview))}
                </span>
              )}
              {toReview > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-rb-yellow-100 px-2 py-0.5 text-xs font-medium text-rb-yellow-800">
                  <Scale className="size-3.5" aria-hidden />
                  {toReview === 1
                    ? dict.negotiation.pendingVotesOne
                    : dict.negotiation.pendingVotes.replace("{n}", String(toReview))}
                </span>
              )}
            </div>
          )}
        </div>
      </header>

      {preview.length > 0 && (
        <ul className="relative z-10 flex flex-col gap-0.5">
          {preview.map((item) => (
            <li key={item.id}>
              <Link
                href={agreementHref(`/${lang}/spaces/${spaceId}`, category, item.id)}
                className="-mx-1.5 flex items-start gap-2 rounded-lg px-1.5 py-1 text-sm transition hover:bg-muted"
              >
                <span className={cn("mt-[0.45rem] size-1.5 shrink-0 rounded-full", meta.dot)} aria-hidden />
                <span className="line-clamp-2 min-w-0 flex-1 break-words">{item.title}</span>
                {item.reviewPending && item.negotiation?.status !== "open" && (
                  <span className="mt-0.5 shrink-0 rounded-full bg-rb-orange-100 px-1.5 py-px text-[0.7rem] font-medium text-rb-orange-800">
                    {dict.reviewDate.due}
                  </span>
                )}
                {item.negotiation?.status === "open" && (
                  <span className="mt-0.5 shrink-0 rounded-full bg-rb-yellow-100 px-1.5 py-px text-[0.7rem] font-medium text-rb-yellow-800">
                    {dict.negotiation.inReview}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {total < PREVIEW && (
        <Link
          href={`${href}#new-agreement`}
          className="relative z-10 flex items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-2.5 text-sm text-muted-foreground transition outline-none hover:border-solid hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Plus className="size-4" aria-hidden />
          {total === 0 ? dict.agreements.startHere : dict.agreements.newTitle}
          <span className="sr-only">: {copy.label}</span>
        </Link>
      )}

      <Link
        href={href}
        className="stretched-link mt-auto flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground outline-none transition group-hover:text-foreground after:absolute after:inset-0 after:rounded-2xl"
      >
        {total > PREVIEW ? dict.agreements.openAll.replace("{n}", String(total)) : dict.agreements.open}
        <span className="sr-only">: {copy.label}</span>
        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </article>
  );
}
