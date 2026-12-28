import { ArrowRight, FileText, FolderHeart, MailOpen, Plus, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PendingPanel } from "@/components/spaces/pending-panel";
import { RelationshipTypeTags } from "@/components/spaces/relationship-type-tags";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getMyInvitations, getPendingForMe, getSpaces } from "@/lib/dal";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function SpacesPage() {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{dict.spaces.title}</h1>
          <p className="text-sm text-muted-foreground">{dict.spaces.subtitle}</p>
        </div>
        <Link href={`/${lang}/spaces/new`} className={buttonVariants()} data-tour="spacesNew">
          <Plus aria-hidden />
          {dict.spaces.createTitle}
        </Link>
      </div>

      <Suspense fallback={null}>
        <InvitationsBanner lang={lang} dict={dict} />
      </Suspense>

      <Suspense fallback={null}>
        <Pending lang={lang} dict={dict} />
      </Suspense>

      <Suspense fallback={<ListSkeleton />}>
        <SpaceList lang={lang} dict={dict} />
        <SectionTour id="spaces" steps={dict.tours.sections.spaces} />
      </Suspense>
    </div>
  );
}

/** What waits for the signed-in person across their spaces, if anything. */
async function Pending({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const pending = await getPendingForMe(lang);
  return <PendingPanel lang={lang} pending={pending} copy={dict.pending} />;
}

/** Pending invitations addressed to the signed-in person, if any. */
async function InvitationsBanner({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const invitations = await getMyInvitations(lang);
  if (invitations.length === 0) return null;
  const copy = dict.invitations;
  const text =
    invitations.length === 1 ? copy.bannerOne : copy.bannerMany.replace("{count}", String(invitations.length));

  return (
    <Link
      href={`/${lang}/invitations`}
      data-tour="spacesInvites"
      className="group flex items-center gap-3 rounded-2xl border border-rb-violet-200 bg-rb-violet-50 px-4 py-3 transition outline-none hover:border-rb-violet-300 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rb-violet-100 text-rb-violet-700">
        <MailOpen className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium text-rb-violet-800">{text}</span>
      <span className="flex items-center gap-1 text-sm text-rb-violet-700">
        {copy.bannerAction}
        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

async function SpaceList({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const spaces = await getSpaces(lang);

  if (spaces.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-rainbow-icon text-neutral-950 ring-1 ring-black/5">
          <FolderHeart className="size-6" aria-hidden />
        </span>
        <div>
          <p className="font-medium">{dict.spaces.empty}</p>
          <p className="text-sm text-muted-foreground">{dict.spaces.emptyHint}</p>
        </div>
        <Link href={`/${lang}/spaces/new`} className={buttonVariants()}>
          <Plus aria-hidden />
          {dict.spaces.createTitle}
        </Link>
      </div>
    );
  }

  return (
    <ul data-tour="spacesList" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {spaces.map((space) => {
        const hue = RAINBOW[hueFor(space.id)];
        return (
          <li key={space.id}>
            <Link
              href={`/${lang}/spaces/${space.id}`}
              className={cn(
                "group flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm transition outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
                hue.hover,
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-semibold uppercase",
                    hue.chip,
                  )}
                >
                  {space.name.slice(0, 1)}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="line-clamp-2 font-medium break-words">{space.name}</span>
                  <Badge variant="secondary" className="w-fit font-mono text-[0.7rem] uppercase">
                    {dict.spaces.kinds[space.kind]}
                  </Badge>
                </div>
                <ArrowRight
                  className="mt-1 size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden
                />
              </div>
              <RelationshipTypeTags
                types={space.relationship_types}
                custom={space.custom_relationship_types}
                copy={dict.spaces.relationshipTypes}
              />
              {space.description && <p className="line-clamp-2 text-sm text-muted-foreground">{space.description}</p>}
              <div className="mt-auto flex gap-4 border-t pt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <FileText className="size-3.5" aria-hidden />
                  {space.agreementsCount} {dict.spaces.agreementsCount}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="size-3.5" aria-hidden />
                  {space.membersCount} {dict.spaces.membersCount}
                </span>
              </div>
            </Link>
          </li>
        );
      })}
      <li>
        <Link
          href={`/${lang}/spaces/new`}
          className="flex h-full min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-center text-muted-foreground transition outline-none hover:border-primary/40 hover:bg-primary/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-muted">
            <Plus className="size-5" aria-hidden />
          </span>
          <span className="font-medium">{dict.spaces.createTitle}</span>
          <span className="text-xs">{dict.spaces.newSpaceHint}</span>
        </Link>
      </li>
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
