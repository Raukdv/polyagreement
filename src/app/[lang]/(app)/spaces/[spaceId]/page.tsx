import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryCard } from "@/components/agreements/category-card";
import { NegotiatedLink } from "@/components/agreements/negotiated-link";
import { ReviewLink } from "@/components/review/review-link";
import { ValuesLink } from "@/components/values/values-link";
import { MapLink } from "@/components/map/map-link";
import { ExternalPeoplePanel } from "@/components/spaces/external-people-panel";
import { MembersPanel } from "@/components/spaces/members-panel";
import { ReminderPanel } from "@/components/spaces/reminder-panel";
import { SpaceHeader } from "@/components/spaces/space-header";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace, getMyReminder, getNegotiationLog } from "@/lib/dal";
import { AGREEMENT_CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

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

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="grid gap-4 md:grid-cols-2">
          {AGREEMENT_CATEGORIES.map((category) => (
            <CategoryCard
              key={category}
              lang={lang}
              dict={dict}
              spaceId={space.id}
              category={category}
              agreements={space.agreements.filter((a) => a.category === category)}
              currentUserId={userId}
            />
          ))}
          <NegotiatedLink lang={lang} spaceId={space.id} count={negotiated.length} copy={dict.negotiated} />
          <ValuesLink lang={lang} spaceId={space.id} copy={dict.values} />
          <MapLink lang={lang} spaceId={space.id} copy={dict.map} />
          <ReviewLink lang={lang} spaceId={space.id} copy={dict.review} />
        </div>
        <div className="flex flex-col gap-4 lg:order-none">
          <MembersPanel
            lang={lang}
            dict={dict}
            spaceId={space.id}
            members={space.members}
            bonds={space.bonds}
            currentUserId={userId}
            isOwner={isOwner}
          />
          <ExternalPeoplePanel
            lang={lang}
            dict={dict}
            spaceId={space.id}
            externals={space.externals}
            members={space.members}
            currentUserId={userId}
            isOwner={isOwner}
          />
          <ReminderPanel
            lang={lang}
            spaceId={space.id}
            reminder={reminder}
            copy={{ reminders: dict.reminders, common: dict.common }}
          />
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
