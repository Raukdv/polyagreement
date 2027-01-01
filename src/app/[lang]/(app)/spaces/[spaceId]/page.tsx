import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryCard } from "@/components/agreements/category-card";
import { PeopleSummary } from "@/components/people/people-summary";
import { SafeWordsCard } from "@/components/safe-words/safe-words-card";
import { ReminderPanel } from "@/components/spaces/reminder-panel";
import { SpaceHeader } from "@/components/spaces/space-header";
import { SpaceSearch } from "@/components/spaces/space-search";
import { SpaceTools } from "@/components/spaces/space-tools";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace, getMyReminder, getNegotiationLog, getSpaceNotes, getSpaceRounds } from "@/lib/dal";
import { notePlainText } from "@/lib/note-body";
import { toSearchItem, type NoteSearchItem, type SearchItem, type SearchOption } from "@/lib/search";
import {
  displayName,
  roundParties,
  type AgreementCategory,
  type SpaceDetail,
  type SpaceNote,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function SpacePage({ params }: PageProps<"/[lang]/spaces/[spaceId]">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/${lang}/spaces`}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        {dict.common.back}
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <SpaceDetail lang={lang} dict={dict} params={params} />
        <SectionTour id="space" steps={dict.tours.sections.space} />
      </Suspense>
    </div>
  );
}

/** Small heading over each group of the space page. */
const SECTION_TITLE = "text-xs font-medium tracking-wide text-muted-foreground uppercase";

async function SpaceDetail({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, { userId }, negotiated, reminder, rounds, notes] = await Promise.all([
    getSpace(lang, spaceId),
    getSession(),
    getNegotiationLog(lang, spaceId),
    getMyReminder(lang, spaceId),
    getSpaceRounds(lang, spaceId),
    getSpaceNotes(lang, spaceId),
  ]);
  if (!userId) notFound();
  // Open check-in: the viewer's agreements still without an answer.
  const memberIds = space.members.map((m) => m.user_id);
  const round = rounds.open
    ? {
        left: space.agreements.filter(
          (a) =>
            roundParties(a, memberIds).includes(userId) &&
            !rounds.open!.answers.some((x) => x.agreementId === a.id && x.userId === userId),
        ).length,
      }
    : null;
  const isOwner = space.owner_id === userId;
  const search = searchData(space, notes, userId, dict);

  return (
    <>
      <div data-tour="spaceHeader">
        <SpaceHeader
          lang={lang}
          space={{
            id: space.id,
            name: space.name,
            description: space.description,
            kind: space.kind,
            relationship_types: space.relationship_types,
            custom_relationship_types: space.custom_relationship_types,
            categories: space.categories,
            safeWordsEnabled: space.safeWordsEnabled,
            hiddenCounts: space.hiddenCounts,
            hiddenSafeWords: space.hiddenSafeWords,
          }}
          isOwner={isOwner}
          copy={{
            spaces: dict.spaces,
            categories: dict.agreements.categories,
            common: dict.common,
            pdf: dict.pdf,
          }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="space-agreements" data-tour="spaceCategories" className="flex flex-col gap-3">
            <h2 id="space-agreements" className={SECTION_TITLE}>
              {dict.spaces.sectionAgreements}
            </h2>
            <SpaceSearch
              lang={lang}
              spaceId={space.id}
              items={search.items}
              notes={search.notes}
              members={search.members}
              externals={search.externals}
              values={search.values}
              copy={dict.search}
              statusLabels={dict.history.status}
              categoryLabels={search.categoryLabels}
            >
              <div className="grid gap-4 md:grid-cols-2">
                {space.categories.map((category) => (
                  <CategoryCard
                    key={category}
                    lang={lang}
                    dict={dict}
                    spaceId={space.id}
                    kind={space.kind}
                    category={category}
                    agreements={space.agreements.filter((a) => a.category === category)}
                    currentUserId={userId}
                  />
                ))}
                {space.safeWordsEnabled && (
                  <SafeWordsCard lang={lang} spaceId={space.id} safeWords={space.safeWords} copy={dict.safeWords} />
                )}
              </div>
            </SpaceSearch>
          </section>
          <section aria-labelledby="space-tools" data-tour="spaceTools" className="flex flex-col gap-3">
            <h2 id="space-tools" className={SECTION_TITLE}>
              {dict.spaces.sectionTools}
            </h2>
            <SpaceTools
              lang={lang}
              spaceId={space.id}
              negotiatedCount={negotiated.length}
              notesCount={notes.length}
              linksCount={space.links.length}
              categories={space.categories}
              round={round}
              dict={dict}
            />
          </section>
        </div>
        <div className="flex flex-col gap-4 lg:pt-7">
          <div data-tour="spacePeople">
            <PeopleSummary lang={lang} dict={dict} space={space} currentUserId={userId} />
          </div>
          <div data-tour="spaceReminders">
            <ReminderPanel
              lang={lang}
              spaceId={space.id}
              reminder={reminder}
              copy={{ reminders: dict.reminders, common: dict.common }}
            />
          </div>
        </div>
      </div>
    </>
  );
}

/** What the space search needs: only what the viewer can already read (RLS). */
function searchData(space: SpaceDetail, spaceNotes: SpaceNote[], userId: string, dict: Dictionary) {
  const items: SearchItem[] = space.agreements.map((a) => toSearchItem(a, userId));
  const notes: NoteSearchItem[] = spaceNotes.map((n) => ({
    id: n.id,
    text: notePlainText(n.body),
    people: [n.authorId, ...n.participantIds].map((id) => `m:${id}`),
  }));

  const byLabel = (a: SearchOption, b: SearchOption) => a.label.localeCompare(b.label);
  const members: SearchOption[] = space.members
    .map((m) => ({ value: `m:${m.user_id}`, label: displayName(m.profile) }))
    .sort(byLabel);
  const externals: SearchOption[] = space.externals.map((e) => ({ value: `x:${e.id}`, label: e.name })).sort(byLabel);

  // Only the values some principle uses.
  const used = new Map<string, string>();
  for (const a of space.agreements) {
    for (const t of a.valueTags) {
      const label = t.catalog_key
        ? dict.values.catalogLabels[t.catalog_key]
        : space.valueTags.find((v) => v.id === t.custom_tag_id)?.label;
      if (label) used.set(t.catalog_key ? `c:${t.catalog_key}` : `t:${t.custom_tag_id}`, label);
    }
  }
  const values: SearchOption[] = [...used].map(([value, label]) => ({ value, label })).sort(byLabel);

  const categoryLabels = Object.fromEntries(
    space.categories.map((c) => [c, dict.agreements.categories[c].label]),
  ) as Record<AgreementCategory, string>;

  return { items, notes, members, externals, values, categoryLabels };
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-9 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
