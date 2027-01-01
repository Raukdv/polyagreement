import { CategoryInfo } from "@/components/agreements/category-info";
import { ArrowLeft, Plus, History, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewAgreementForm } from "@/components/agreements/agreement-form";
import { AgreementItem } from "@/components/agreements/agreement-item";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { CategorySearch } from "@/components/agreements/category-search";
import { FilterChip } from "@/components/agreements/filter-chip";
import { valueLabel } from "@/components/values/value-meta";
import { ModuleOff } from "@/components/spaces/module-off";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { buildConversationInput, isReviewConfigured } from "@/lib/ai/review";
import { getMyConversationPreps, getSession, getSpace } from "@/lib/dal";
import { toSearchItem, type SearchOption } from "@/lib/search";
import {
  categoryFromSlug,
  categorySlug,
  conversationMode,
  displayName,
  valueKeyOf,
  type Agreement,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<"/[lang]/spaces/[spaceId]/[category]">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<CategorySkeleton />}>
        <CategoryView lang={lang} dict={dict} params={params} searchParams={searchParams} />
        <SectionTour id="category" steps={dict.tours.sections.category} />
      </Suspense>
    </div>
  );
}

async function CategoryView({
  lang,
  dict,
  params,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string; category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ spaceId, category: slug }, query] = await Promise.all([params, searchParams]);
  const category = categoryFromSlug(slug);
  if (!category) notFound();

  const [space, { userId }] = await Promise.all([getSpace(lang, spaceId), getSession()]);
  if (!userId) notFound();

  const isOwner = space.owner_id === userId;
  if (!space.categories.includes(category)) {
    return (
      <ModuleOff
        spaceHref={`/${lang}/spaces/${space.id}`}
        spaceName={space.name}
        title={dict.spaces.modules.offCategory.replace("{category}", dict.agreements.categories[category].label)}
        isOwner={isOwner}
        copy={dict.spaces.modules}
      />
    );
  }
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const copy = dict.agreements.categories[category];
  const inCategory = space.agreements.filter((a) => a.category === category);
  // Principles can be filtered by value (?value=honesty or ?value=c-<tag id>).
  const values = category === "base" ? valuesInUse(inCategory) : [];
  const wanted = typeof query.value === "string" ? query.value : null;
  const activeValue = values.find((v) => v.key === wanted) ?? null;
  // The rest can be filtered by an external person they affect (?external=<id>).
  const externalsInUse =
    category === "base"
      ? []
      : space.externals
          .map((e) => ({ person: e, count: inCategory.filter((a) => a.externalIds.includes(e.id)).length }))
          .filter((e) => e.count > 0);
  const wantedExternal = typeof query.external === "string" ? query.external : null;
  const activeExternal = externalsInUse.find((e) => e.person.id === wantedExternal)?.person ?? null;
  const agreements = activeValue
    ? inCategory.filter((a) => a.valueTags.some((t) => valueKeyOf(t) === activeValue.key))
    : activeExternal
      ? inCategory.filter((a) => a.externalIds.includes(activeExternal.id))
      : inCategory;
  // Opened from another page (?focus=<id>, see agreementHref): that agreement goes first.
  const focusId = typeof query.focus === "string" ? query.focus : null;
  const focused = agreements.find((a) => a.id === focusId) ?? null;
  const ordered = focused ? [focused, ...agreements.filter((a) => a !== focused)] : agreements;
  // "Prepare the conversation": only for agreements with an open proposal or a review due.
  const talkable = isReviewConfigured()
    ? agreements.flatMap((a) => {
        const mode = conversationMode(a);
        return mode ? [{ agreement: a, mode }] : [];
      })
    : [];
  const myPreps = talkable.length > 0 ? await getMyConversationPreps(lang, space.id) : null;
  const conversations = new Map(
    talkable.map(({ agreement, mode }) => {
      const prep = myPreps?.preps.get(agreement.id) ?? null;
      const hash = buildConversationInput(agreement, mode, space.agreements, space.links, lang).hash;
      return [agreement.id, { mode, prep, current: prep?.content_hash === hash, left: myPreps?.left ?? 0 }];
    }),
  );
  const itemCopy = {
    agreements: dict.agreements,
    notes: dict.notes,
    participants: dict.participants,
    externals: dict.externals,
    links: dict.links,
    safeWords: dict.safeWords,
    negotiation: dict.negotiation,
    values: dict.values,
    history: dict.history,
    reviewDate: dict.reviewDate,
    conversation: dict.conversation,
    common: dict.common,
  };
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const categoryHref = `${spaceHref}/${slug}`;
  // Category search: over the agreements listed (after the chips), in the browser.
  const searchItems = agreements.map((a) => toSearchItem(a, userId));
  const inUse = new Set(searchItems.flatMap((item) => item.people));
  const searchMembers: SearchOption[] = space.members
    .filter((m) => inUse.has(`m:${m.user_id}`))
    .map((m) => ({ value: `m:${m.user_id}`, label: displayName(m.profile) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      <nav data-tour="categoryNav" aria-label={dict.agreements.categoriesNav} className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-2">
          {space.categories.map((c) => {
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

      <header data-tour="categoryHeader" className="flex items-start gap-4">
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", meta.chip)}>
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight">
              {copy.label} <span className="text-muted-foreground">· {inCategory.length}</span>
            </h1>
            <CategoryInfo
              category={category}
              label={copy.label}
              concept={copy.concept}
              example={copy.examples[space.kind]}
              infoLabel={dict.agreements.infoLabel}
              exampleLabel={dict.agreements.exampleLabel}
              guide={{ href: `/${lang}/guide#agreements`, label: dict.agreements.guideMore }}
            />
          </div>
          <p className="text-sm text-muted-foreground">{copy.hint}</p>
          {category === "negotiable" && (
            <Link
              href={`${spaceHref}/negotiated`}
              className="mt-0.5 inline-flex items-center gap-1 py-0.5 text-sm font-medium text-rb-green-800 underline-offset-4 hover:underline"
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
        <section aria-label={copy.label} className="flex flex-col gap-3">
          {inCategory.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
              {dict.agreements.empty}
            </p>
          ) : (
            <CategorySearch
              items={searchItems}
              members={searchMembers}
              showStatus={category !== "base"}
              copy={dict.search}
              statusLabels={dict.history.status}
              filters={
                <>
                  {externalsInUse.length > 0 && (
                    <nav data-tour="categoryFilters" aria-label={dict.externals.filterLabel} className="flex flex-wrap items-center gap-1.5">
                      <UserRound className="size-4 text-muted-foreground" aria-hidden />
                      <span className="sr-only">{dict.externals.filterLabel}</span>
                      <FilterChip base={categoryHref} param="external" value={null} active={!activeExternal}>
                        {dict.externals.filterAll}
                      </FilterChip>
                      {externalsInUse.map(({ person, count }) => (
                        <FilterChip
                          key={person.id}
                          base={categoryHref}
                          param="external"
                          value={person.id}
                          active={activeExternal?.id === person.id}
                        >
                          {person.name}
                          <span className="opacity-70">{count}</span>
                        </FilterChip>
                      ))}
                    </nav>
                  )}
                  {values.length > 0 && (
                    <nav data-tour="categoryFilters" aria-label={dict.values.filterLabel} className="flex flex-wrap items-center gap-1.5">
                      <Sparkles className="size-4 text-muted-foreground" aria-hidden />
                      <span className="sr-only">{dict.values.filterLabel}</span>
                      <FilterChip base={categoryHref} param="value" value={null} active={!activeValue}>
                        {dict.values.filterAll}
                      </FilterChip>
                      {values.map((v) => (
                        <FilterChip
                          key={v.key}
                          base={categoryHref}
                          param="value"
                          value={v.key}
                          active={activeValue?.key === v.key}
                        >
                          {valueLabel(v.tag, space.valueTags, dict.values)}
                          <span className="opacity-70">{v.count}</span>
                        </FilterChip>
                      ))}
                    </nav>
                  )}
                </>
              }
            >
              {agreements.length === 0 ? (
                <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
                  {activeValue
                    ? dict.values.filterEmpty
                    : activeExternal
                      ? dict.externals.filterEmpty
                      : dict.agreements.empty}
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {ordered.map((agreement) => {
                    const isAuthor = agreement.author_id === userId;
                    return (
                      <AgreementItem
                        key={agreement.id}
                        lang={lang}
                        agreement={agreement}
                        accent={meta.accent}
                        focused={agreement === focused}
                        canEdit={isAuthor}
                        canDelete={isAuthor || (isOwner && agreement.visibility === "space")}
                        members={space.members}
                        customTags={space.valueTags}
                        externals={space.externals}
                        allAgreements={space.agreements}
                        links={space.links}
                        safeWords={space.safeWords}
                        currentUserId={userId}
                        isOwner={isOwner}
                        conversation={conversations.get(agreement.id) ?? null}
                        copy={itemCopy}
                      />
                    );
                  })}
                </ul>
              )}
            </CategorySearch>
          )}
        </section>

        <aside
          id="new-agreement"
          data-tour="categoryNew"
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
            copy={{ agreements: dict.agreements, reviewDate: dict.reviewDate, common: dict.common }}
          />
        </aside>
      </div>
    </>
  );
}

/** Values used on the principles, most used first. */
function valuesInUse(principles: Agreement[]) {
  const byKey = new Map<string, { key: string; tag: Agreement["valueTags"][number]; count: number }>();
  for (const principle of principles) {
    for (const tag of principle.valueTags) {
      const key = valueKeyOf(tag);
      const entry = byKey.get(key);
      if (entry) entry.count++;
      else byKey.set(key, { key, tag, count: 1 });
    }
  }
  return [...byKey.values()].sort((a, b) => b.count - a.count);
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
