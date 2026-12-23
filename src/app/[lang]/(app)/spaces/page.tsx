import { ChevronRight, FolderHeart, Users, FileText } from "lucide-react";
import { RelationshipTypeTags } from "@/components/spaces/relationship-type-tags";
import Link from "next/link";
import { Suspense } from "react";
import { CreateSpaceForm } from "@/components/spaces/create-space-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSpaces } from "@/lib/dal";
import { RAINBOW, hueFor } from "@/lib/rainbow";
import { cn } from "@/lib/utils";

export default async function SpacesPage() {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{dict.spaces.title}</h1>
        <p className="text-sm text-muted-foreground">{dict.spaces.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<ListSkeleton />}>
          <SpaceList lang={lang} dict={dict} />
        </Suspense>

        <Card className="h-fit rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle>{dict.spaces.createTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateSpaceForm lang={lang} copy={dict.spaces} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function SpaceList({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const spaces = await getSpaces(lang);

  if (spaces.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-rainbow-soft text-foreground ring-1 ring-black/5">
          <FolderHeart className="size-6" aria-hidden />
        </span>
        <div>
          <p className="font-medium">{dict.spaces.empty}</p>
          <p className="text-sm text-muted-foreground">{dict.spaces.emptyHint}</p>
        </div>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {spaces.map((space) => (
        <li key={space.id}>
          <Link
            href={`/${lang}/spaces/${space.id}`}
            className={cn(
              "group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
              RAINBOW[hueFor(space.id)].hover,
            )}
          >
            <span
              aria-hidden
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-semibold uppercase",
                RAINBOW[hueFor(space.id)].chip,
              )}
            >
              {space.name.slice(0, 1)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium">{space.name}</span>
                <Badge variant="secondary" className="font-mono text-[0.7rem] uppercase">
                  {dict.spaces.kinds[space.kind]}
                </Badge>
              </div>
              <RelationshipTypeTags
                types={space.relationship_types}
                custom={space.custom_relationship_types}
                copy={dict.spaces.relationshipTypes}
              />
              {space.description && (
                <p className="line-clamp-2 text-sm text-muted-foreground">{space.description}</p>
              )}
              <div className="flex gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <FileText className="size-3.5" aria-hidden />
                  {space.agreementsCount} {dict.spaces.agreementsCount}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="size-3.5" aria-hidden />
                  {space.membersCount} {dict.spaces.membersCount}
                </span>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
      ))}
    </div>
  );
}
