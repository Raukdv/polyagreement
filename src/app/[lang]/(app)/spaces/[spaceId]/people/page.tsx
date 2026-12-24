import { ArrowLeft, Network, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { bondRowsBySpace } from "@/components/people/bond-rows";
import { ExternalCard, MemberCard } from "@/components/people/people-cards";
import { InvitePopover } from "@/components/invitations/invite-popover";
import { PendingInvitations } from "@/components/invitations/pending-invitations";
import { AddExternalForm } from "@/components/spaces/external-person-forms";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace, getSpaceInvitations } from "@/lib/dal";
import { displayName, EXTERNAL_PEOPLE_MAX } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function PeoplePage({ params }: PageProps<"/[lang]/spaces/[spaceId]/people">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<PeopleSkeleton />}>
        <PeopleView lang={lang} dict={dict} params={params} />
        <SectionTour id="people" steps={dict.tours.sections.people} />
      </Suspense>
    </div>
  );
}

async function PeopleView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, { userId }, invitations] = await Promise.all([
    getSpace(lang, spaceId),
    getSession(),
    getSpaceInvitations(lang, spaceId),
  ]);
  if (!userId) notFound();

  const isOwner = space.owner_id === userId;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const rows = bondRowsBySpace(space, userId, dict);
  const nameOf = new Map(space.members.map((m) => [m.user_id, displayName(m.profile)]));
  // The signed-in person first, then the owner, then everyone else.
  const members = [...space.members].sort(
    (a, b) =>
      Number(b.user_id === userId) - Number(a.user_id === userId) ||
      Number(b.role === "owner") - Number(a.role === "owner"),
  );
  const myBond = (otherId: string) =>
    space.bonds.find(
      (b) => (b.user_a === userId && b.user_b === otherId) || (b.user_b === userId && b.user_a === otherId),
    );
  const externalsFull = space.externals.length >= EXTERNAL_PEOPLE_MAX;

  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      {/* On a phone the map button goes under the hint, so the hint keeps the full width. */}
      <header className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-3 sm:grid-cols-[auto_1fr_auto]">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-orange-100 text-rb-orange-700">
          <Users className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{dict.members.title}</h1>
          <p className="text-sm text-muted-foreground">{dict.members.pageHint}</p>
        </div>
        <Link
          href={`${spaceHref}/map`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "col-start-2 justify-self-start sm:col-start-3")}
          data-tour="peopleMap"
        >
          <Network aria-hidden />
          {dict.members.openMap}
        </Link>
      </header>

      <section aria-labelledby="members-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="members-title" className="font-medium">
            {dict.members.inSpace} <span className="text-muted-foreground">· {space.members.length}</span>
          </h2>
          <div data-tour="peopleInvite">
            <InvitePopover lang={lang} spaceId={space.id} copy={dict.invitations} />
          </div>
        </div>
        <div data-tour="peopleMembers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {members.map((member) => (
            <MemberCard
              key={member.user_id}
              lang={lang}
              dict={dict}
              spaceId={space.id}
              member={member}
              rows={rows.get(member.user_id) ?? []}
              myBond={member.user_id === userId ? undefined : myBond(member.user_id)}
              currentUserId={userId}
              isOwner={isOwner}
            />
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{dict.invitations.anyMemberHint}</p>
      </section>

      <PendingInvitations
        lang={lang}
        dict={dict}
        invitations={invitations}
        nameOf={nameOf}
        currentUserId={userId}
        isOwner={isOwner}
      />

      <section data-tour="peopleExternals" aria-labelledby="externals-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="externals-title" className="font-medium">
              {dict.externals.title} <span className="text-muted-foreground">· {space.externals.length}</span>
            </h2>
            <p className="text-xs text-muted-foreground">{dict.externals.hint}</p>
          </div>
          {externalsFull ? (
            <p className="text-xs text-muted-foreground">
              {dict.externals.limit.replace("{max}", String(EXTERNAL_PEOPLE_MAX))}
            </p>
          ) : (
            <AddExternalForm lang={lang} spaceId={space.id} copy={dict.externals} />
          )}
        </div>
        {space.externals.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
            <UserRound className="size-5 shrink-0" aria-hidden />
            {dict.externals.emptyLong}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {space.externals.map((person) => (
              <ExternalCard
                key={person.id}
                lang={lang}
                dict={dict}
                person={person}
                rows={rows.get(person.id) ?? []}
                addedBy={person.created_by ? nameOf.get(person.created_by) : undefined}
                currentUserId={userId}
                isOwner={isOwner}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function PeopleSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
