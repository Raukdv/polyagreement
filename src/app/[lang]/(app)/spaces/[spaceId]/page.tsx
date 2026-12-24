import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryCard } from "@/components/agreements/category-card";
import { NegotiatedLink } from "@/components/agreements/negotiated-link";
import { ReviewLink } from "@/components/review/review-link";
import { ValuesLink } from "@/components/values/values-link";
import { MapLink } from "@/components/map/map-link";
import { LinksLink } from "@/components/links/links-link";
import { TemplatesLink } from "@/components/templates/templates-link";
import { PeopleSummary } from "@/components/people/people-summary";
import { ReminderPanel } from "@/components/spaces/reminder-panel";
import { SpaceHeader } from "@/components/spaces/space-header";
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
        <div className="flex flex-col gap-4">
          <div data-tour="spaceCategories" className="grid gap-4 md:grid-cols-2">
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
          <div data-tour="spaceTools" className="grid gap-4 md:grid-cols-2">
            <NegotiatedLink lang={lang} spaceId={space.id} count={negotiated.length} copy={dict.negotiated} />
            <ValuesLink lang={lang} spaceId={space.id} copy={dict.values} />
            <MapLink lang={lang} spaceId={space.id} copy={dict.map} />
            <LinksLink lang={lang} spaceId={space.id} count={space.links.length} copy={dict.links} />
            <ReviewLink lang={lang} spaceId={space.id} copy={dict.review} />
            <TemplatesLink lang={lang} spaceId={space.id} copy={dict.templates} />
          </div>
        </div>
        <div className="flex flex-col gap-4 lg:order-none">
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
