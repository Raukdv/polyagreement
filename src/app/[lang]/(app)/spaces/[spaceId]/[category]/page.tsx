import { CategoryInfo } from "@/components/agreements/category-info";
import { ArrowLeft, Plus, History } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewAgreementForm } from "@/components/agreements/agreement-form";
import { AgreementItem } from "@/components/agreements/agreement-item";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace } from "@/lib/dal";
import { AGREEMENT_CATEGORIES, categoryFromSlug, categorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function CategoryPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/[category]">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<CategorySkeleton />}>
        <CategoryView lang={lang} dict={dict} params={params} />
      </Suspense>
    </div>
  );
}

async function CategoryView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string; category: string }>;
}) {
  const { spaceId, category: slug } = await params;
  const category = categoryFromSlug(slug);
  if (!category) notFound();

  const [space, { userId }] = await Promise.all([getSpace(lang, spaceId), getSession()]);
  if (!userId) notFound();

  const isOwner = space.owner_id === userId;
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const copy = dict.agreements.categories[category];
  const agreements = space.agreements.filter((a) => a.category === category);
  const itemCopy = {
    agreements: dict.agreements,
    notes: dict.notes,
    participants: dict.participants,
    negotiation: dict.negotiation,
    common: dict.common,
  };
  const spaceHref = `/${lang}/spaces/${space.id}`;

  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      <nav aria-label={dict.agreements.categoriesNav} className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2">
          {AGREEMENT_CATEGORIES.map((c) => {
            const current = c === category;
            const CIcon = CATEGORY_META[c].icon;
            const count = space.agreements.filter((a) => a.category === c).length;
            return (
              <li key={c}>
                <Link
                  href={`${spaceHref}/${categorySlug(c)}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition",
                    current
                      ? cn(CATEGORY_META[c].chip, "border-transparent font-medium")
                      : "bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <CIcon className="size-4" aria-hidden />
                  {dict.agreements.categories[c].label}
                  <span className="opacity-70">{count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <header className="flex items-start gap-4">
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", meta.chip)}>
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              {copy.label} <span className="text-muted-foreground">· {agreements.length}</span>
            </h1>
            <CategoryInfo
              category={category}
              label={copy.label}
              concept={copy.concept}
              example={copy.example}
              infoLabel={dict.agreements.infoLabel}
              exampleLabel={dict.agreements.exampleLabel}
            />
          </div>
          <p className="text-sm text-muted-foreground">{copy.hint}</p>
          {category === "negotiable" && (
            <Link
              href={`${spaceHref}/negotiated`}
              className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-rb-green-800 underline-offset-4 hover:underline"
            >
              <History className="size-4" aria-hidden />
              {dict.negotiated.open}
            </Link>
          )}
        </div>
        <a href="#new-agreement" className={cn(buttonVariants({ size: "sm" }), "lg:hidden")}>
          <Plus aria-hidden />
          <span className="sr-only sm:not-sr-only">{dict.agreements.newTitle}</span>
        </a>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label={copy.label}>
          {agreements.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
              {dict.agreements.empty}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {agreements.map((agreement) => {
                const isAuthor = agreement.author_id === userId;
                return (
                  <AgreementItem
                    key={agreement.id}
                    lang={lang}
                    agreement={agreement}
                    accent={meta.accent}
                    canEdit={isAuthor}
                    canDelete={isAuthor || isOwner}
                    members={space.members}
                    currentUserId={userId}
                    isOwner={isOwner}
                    copy={itemCopy}
                  />
                );
              })}
            </ul>
          )}
        </section>

        <aside
          id="new-agreement"
          aria-labelledby="new-agreement-title"
          className="scroll-mt-24 rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-20"
        >
          <div className="mb-4">
            <h2 id="new-agreement-title" className="font-medium">
              {dict.agreements.newTitle}
            </h2>
            <p className="text-xs text-muted-foreground">
              {dict.agreements.newIn} {copy.label}
            </p>
          </div>
          <NewAgreementForm
            lang={lang}
            spaceId={space.id}
            category={category}
            members={space.members}
            currentUserId={userId}
            copy={{ agreements: dict.agreements, common: dict.common }}
          />
        </aside>
      </div>
    </>
  );
}

function CategorySkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-9 w-full max-w-xl animate-pulse rounded-full bg-muted" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
