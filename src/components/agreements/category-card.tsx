import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { CategoryInfo } from "@/components/agreements/category-info";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { CategoryPreviewList } from "@/components/agreements/category-preview-list";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { categorySlug, type Agreement, type AgreementCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  category: AgreementCategory;
  agreements: Agreement[];
};

/**
 * Summary of one category on the space page. The whole card opens the
 * category view (stretched link); titles and "show more" sit above it.
 */
export function CategoryCard({ lang, dict, spaceId, category, agreements }: Props) {
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const copy = dict.agreements.categories[category];
  const href = `/${lang}/spaces/${spaceId}/${categorySlug(category)}`;
  const items = agreements
    .map((a) => ({ id: a.id, title: a.title }))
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
              example={copy.example}
              infoLabel={dict.agreements.infoLabel}
              exampleLabel={dict.agreements.exampleLabel}
            />
          </div>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
        </div>
      </header>

      {items.length > 0 ? (
        <CategoryPreviewList
          items={items}
          href={href}
          dot={meta.dot}
          showMoreLabel={dict.agreements.showMore}
          showLessLabel={dict.agreements.showLess}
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
