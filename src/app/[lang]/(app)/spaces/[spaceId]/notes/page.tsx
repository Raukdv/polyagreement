import { ArrowLeft, ShieldCheck, StickyNote } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { NotesBoard } from "@/components/notes/notes-board";
import type { NoteAgreement, NotePerson } from "@/components/notes/note-style";
import { SectionTour } from "@/components/tours/tour-provider";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace, getSpaceNotes } from "@/lib/dal";
import { agreementHref, displayName } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function NotesPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/notes">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<NotesSkeleton />}>
        <NotesView lang={lang} dict={dict} params={params} />
        <SectionTour id="notes" steps={dict.tours.sections.notes} />
      </Suspense>
    </div>
  );
}

async function NotesView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, notes, { userId }] = await Promise.all([
    getSpace(lang, spaceId),
    getSpaceNotes(lang, spaceId),
    getSession(),
  ]);
  if (!userId) notFound();

  const t = dict.spaceNotes;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const people: NotePerson[] = space.members
    .map((m) => ({
      id: m.user_id,
      name: displayName(m.profile),
      avatar: m.profile?.avatar ?? null,
      photo: m.profile?.photo_path ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  // Only agreements the viewer can see, in the categories the space uses.
  const agreements: NoteAgreement[] = space.agreements.map((a) => ({
    id: a.id,
    title: a.title,
    href: agreementHref(spaceHref, a.category, a.id),
    dot: CATEGORY_META[a.category].dot,
    categoryLabel: dict.agreements.categories[a.category].label,
  }));

  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-yellow-100 text-rb-yellow-800">
          <StickyNote className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.title} <span className="text-muted-foreground">· {notes.length}</span>
          </h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5" aria-hidden />
            {t.privacy}
          </p>
        </div>
      </header>

      <NotesBoard
        lang={lang}
        spaceId={space.id}
        notes={notes}
        people={people}
        agreements={agreements}
        currentUserId={userId}
        isOwner={space.owner_id === userId}
        copy={{ notes: t, common: dict.common, someone: dict.history.someone }}
      />
    </>
  );
}

function NotesSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="h-28 max-w-2xl animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
