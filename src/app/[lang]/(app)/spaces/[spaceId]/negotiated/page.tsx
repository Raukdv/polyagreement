import { ArrowLeft, History } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChangeComparison } from "@/components/agreements/change-comparison";
import { ModuleOff } from "@/components/spaces/module-off";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getNegotiationLog, getSession, getSpace } from "@/lib/dal";
import { agreementHref, displayName } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function NegotiatedPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/negotiated">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<NegotiatedSkeleton />}>
        <NegotiatedView lang={lang} dict={dict} params={params} />
        <SectionTour id="negotiated" steps={dict.tours.sections.negotiated} />
      </Suspense>
    </div>
  );
}

async function NegotiatedView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, entries, { userId }] = await Promise.all([
    getSpace(lang, spaceId),
    getNegotiationLog(lang, spaceId),
    getSession(),
  ]);
  if (!userId) notFound();

  const spaceHref = `/${lang}/spaces/${space.id}`;
  if (!space.categories.includes("negotiable")) {
    return (
      <ModuleOff
        spaceHref={spaceHref}
        spaceName={space.name}
        title={dict.spaces.modules.offNegotiated}
        isOwner={space.owner_id === userId}
        copy={dict.spaces.modules}
      />
    );
  }
  const t = dict.negotiated;
  const nameOf = (id: string | null) =>
    id ? displayName(space.members.find((m) => m.user_id === id)?.profile) : "—";
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });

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
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-green-100 text-rb-green-800">
          <History className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.title} <span className="text-muted-foreground">· {entries.length}</span>
          </h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          {t.empty}
        </p>
      ) : (
        <ol data-tour="negotiatedList" className="flex flex-col gap-4">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-2xl border border-l-4 border-l-rb-green-300 bg-card p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <Link
                  href={agreementHref(spaceHref, "negotiable", entry.agreement_id)}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {entry.agreement_title}
                </Link>
                <time dateTime={entry.created_at} className="text-xs text-muted-foreground">
                  {date.format(new Date(entry.created_at))}
                </time>
              </div>
              <ChangeComparison
                before={{ title: entry.old_title, description: entry.old_description, needs: entry.old_needs }}
                after={{ title: entry.new_title, description: entry.new_description, needs: entry.new_needs }}
                labels={{
                  before: t.before,
                  after: t.after,
                  noDetails: dict.negotiation.noDetails,
                  needs: dict.agreements.needsField,
                }}
              />
              <p className="mt-3 text-xs text-muted-foreground">
                {t.proposedBy}: <span className="text-foreground">{nameOf(entry.proposer_id)}</span>
                {" · "}
                {t.acceptedBy}:{" "}
                <span className="text-foreground">{entry.accepted_by.map((id) => nameOf(id)).join(", ")}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function NegotiatedSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-72 animate-pulse rounded-lg bg-muted" />
      {[0, 1].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
