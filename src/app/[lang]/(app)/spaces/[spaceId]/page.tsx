import { ArrowLeft, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategorySection } from "@/components/agreements/category-section";
import { ConfirmAction } from "@/components/confirm-action";
import { MembersPanel } from "@/components/spaces/members-panel";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { deleteSpace } from "@/lib/actions/spaces";
import { getSession, getSpace } from "@/lib/dal";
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
  const [space, { userId }] = await Promise.all([getSpace(lang, spaceId), getSession()]);
  if (!userId) notFound();
  const isOwner = space.owner_id === userId;

  return (
    <>
      <header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight break-words">{space.name}</h1>
            <Badge variant="secondary" className="font-mono text-[0.7rem] uppercase">
              {dict.spaces.kinds[space.kind]}
            </Badge>
          </div>
          {space.description && (
            <p className="max-w-2xl text-sm whitespace-pre-line text-muted-foreground">{space.description}</p>
          )}
        </div>
        {isOwner && (
          <ConfirmAction
            action={deleteSpace}
            fields={{ lang, spaceId: space.id }}
            title={dict.spaces.deleteTitle}
            description={dict.spaces.deleteDescription}
            confirmLabel={dict.common.delete}
            cancelLabel={dict.common.cancel}
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={dict.common.delete} title={dict.common.delete}>
                <Trash2 aria-hidden />
              </Button>
            }
          />
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="grid gap-4 md:grid-cols-2">
          {AGREEMENT_CATEGORIES.map((category) => (
            <CategorySection
              key={category}
              lang={lang}
              dict={dict}
              spaceId={space.id}
              category={category}
              agreements={space.agreements.filter((a) => a.category === category)}
              members={space.members}
              currentUserId={userId}
              isOwner={isOwner}
            />
          ))}
        </div>
        <div className="lg:order-none">
          <MembersPanel
            lang={lang}
            dict={dict}
            spaceId={space.id}
            members={space.members}
            currentUserId={userId}
            isOwner={isOwner}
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
