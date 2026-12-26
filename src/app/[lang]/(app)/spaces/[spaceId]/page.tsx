import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryCard } from "@/components/agreements/category-card";
import { PeopleSummary } from "@/components/people/people-summary";
import { ReminderPanel } from "@/components/spaces/reminder-panel";
import { SpaceHeader } from "@/components/spaces/space-header";
import { SpaceTools } from "@/components/spaces/space-tools";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace, getMyReminder, getNegotiationLog } from "@/lib/dal";
import { AGREEMENT_CATEGORIES } from "@/lib/types";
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
  const [space, { userId }, negotiated, reminder] = await Promise.all([
    getSpace(lang, spaceId),
    getSession(),
    getNegotiationLog(lang, spaceId),
    getMyReminder(lang, spaceId),
  ]);
  if (!userId) notFound();
  const isOwner = space.owner_id === userId;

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
          }}
          isOwner={isOwner}
          copy={{ spaces: dict.spaces, common: dict.common, pdf: dict.pdf }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="space-agreements" data-tour="spaceCategories" className="flex flex-col gap-3">
            <h2 id="space-agreements" className={SECTION_TITLE}>
              {dict.spaces.sectionAgreements}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {AGREEMENT_CATEGORIES.map((category) => (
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
            </div>
          </section>
          <section aria-labelledby="space-tools" data-tour="spaceTools" className="flex flex-col gap-3">
            <h2 id="space-tools" className={SECTION_TITLE}>
              {dict.spaces.sectionTools}
            </h2>
            <SpaceTools
              lang={lang}
              spaceId={space.id}
              negotiatedCount={negotiated.length}
              linksCount={space.links.length}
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
