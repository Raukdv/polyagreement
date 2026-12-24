import { ArrowRight, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { CategoryInfo } from "@/components/agreements/category-info";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { CategoryPreviewList } from "@/components/agreements/category-preview-list";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { categorySlug, type Agreement, type AgreementCategory, type SpaceKind } from "@/lib/types";
import { cn } from "@/lib/utils";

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
 * category view (stretched link); titles and "show more" sit above it.
 */
export function CategoryCard({ lang, dict, spaceId, kind, category, agreements, currentUserId }: Props) {
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const copy = dict.agreements.categories[category];
  const href = `/${lang}/spaces/${spaceId}/${categorySlug(category)}`;
  // Open negotiations are only loaded for their parties (RLS).
  const open = agreements.filter((a) => a.negotiation?.status === "open");
  const toReview = open.filter(
    (a) =>
      (a.author_id === currentUserId || a.participants.some((p) => p.user_id === currentUserId)) &&
      !a.negotiation?.votes.some((v) => v.user_id === currentUserId),
  ).length;
  const items = agreements
    .map((a) => ({ id: a.id, title: a.title, inReview: a.negotiation?.status === "open" }))
    .reverse();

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
            <h2 className="font-medium">
              {copy.label} <span className="text-muted-foreground">· {agreements.length}</span>
            </h2>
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
          {toReview > 0 && (
            <p className="mt-1.5 flex w-fit items-center gap-1 rounded-full bg-rb-yellow-100 px-2 py-0.5 text-xs font-medium text-rb-yellow-800">
              <Scale className="size-3.5" aria-hidden />
              {toReview === 1
                ? dict.negotiation.pendingVotesOne
                : dict.negotiation.pendingVotes.replace("{n}", String(toReview))}
            </p>
          )}
        </div>
      </header>

      {items.length > 0 ? (
        <CategoryPreviewList
          items={items}
          href={href}
          dot={meta.dot}
          showMoreLabel={dict.agreements.showMore}
          showLessLabel={dict.agreements.showLess}
          inReviewLabel={dict.negotiation.inReview}
        />
      ) : (
        <p className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">
          <Plus className="size-4" aria-hidden />
          {dict.agreements.startHere}
        </p>
      )}

      <Link
        href={href}
        className="stretched-link mt-auto flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground outline-none transition group-hover:text-foreground after:absolute after:inset-0 after:rounded-2xl"
      >
        {dict.agreements.open}
        <span className="sr-only">: {copy.label}</span>
        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </article>
  );
}
