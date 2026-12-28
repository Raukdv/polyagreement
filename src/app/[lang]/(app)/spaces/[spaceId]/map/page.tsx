import { ArrowLeft, Network, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GROUP_COLOR, type MapEdge, type MapNode } from "@/components/map/map-types";
import { RelationshipMap } from "@/components/map/relationship-map";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace } from "@/lib/dal";
import { personLook } from "@/lib/avatars";
import { hueFor } from "@/lib/rainbow";
import { BOND_GROUPS, displayName, type BondGroup, type BondType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

const GROUP_OF = new Map<BondType, BondGroup>(
  BOND_GROUPS.flatMap((g) => g.keys.map((key) => [key, g.group] as [BondType, BondGroup])),
);

export default async function MapPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/map">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<MapSkeleton />}>
        <MapView lang={lang} dict={dict} params={params} />
        <SectionTour id="map" steps={dict.tours.sections.map} />
      </Suspense>
    </div>
  );
}

async function MapView({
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

  const t = dict.map;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  const memberIds = new Set(space.members.map((m) => m.user_id));
  const nameOf = new Map(space.members.map((m) => [m.user_id, displayName(m.profile)]));

  const nodes: MapNode[] = [
    ...space.members.map((m): MapNode => {
      const look = personLook(m.user_id, m.profile?.avatar);
      return {
        id: m.user_id,
        kind: "member",
        name: displayName(m.profile),
        hue: look.hue,
        animal: look.animal,
        photo: m.profile?.photo_path ?? null,
        isSelf: m.user_id === userId,
        isOwner: m.role === "owner",
        note: null,
      };
    }),
    ...space.externals.map(
      (e): MapNode => ({
        id: e.id,
        kind: "external",
        name: e.name,
        hue: hueFor(e.id),
        animal: null,
        photo: null,
        isSelf: false,
        isOwner: false,
        note: e.note,
      }),
    ),
  ];

  const edges: MapEdge[] = [
    ...space.bonds
      .filter((b) => memberIds.has(b.user_a) && memberIds.has(b.user_b))
      .map(
        (b): MapEdge => ({
          id: `m-${b.user_a}-${b.user_b}`,
          kind: "member",
          from: b.user_a,
          to: b.user_b,
          types: b.types,
          group: GROUP_OF.get(b.types[0]) ?? "affective",
          label: b.label,
          names: [
            ...(b.name_by_a ? [{ by: nameOf.get(b.user_a) ?? "", name: b.name_by_a }] : []),
            ...(b.name_by_b ? [{ by: nameOf.get(b.user_b) ?? "", name: b.name_by_b }] : []),
          ],
        }),
      ),
    ...space.externals.flatMap((e) =>
      e.bonds
        .filter((b) => memberIds.has(b.user_id))
        .map(
          (b): MapEdge => ({
            id: `e-${e.id}-${b.user_id}`,
            kind: "external",
            from: b.user_id,
            to: e.id,
            types: b.types,
            group: GROUP_OF.get(b.types[0]) ?? "affective",
            label: null,
            names: b.name ? [{ by: nameOf.get(b.user_id) ?? "", name: b.name }] : [],
          }),
        ),
    ),
  ];

  const nodeName = new Map(nodes.map((n) => [n.id, n.name]));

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
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-violet-100 text-rb-violet-700">
          <Network className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      {edges.length === 0 && (
        <p className="rounded-2xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
          {t.empty}{" "}
          <Link href={spaceHref} className="font-medium text-foreground underline-offset-4 hover:underline">
            {t.goToPeople}
          </Link>
        </p>
      )}

      <RelationshipMap nodes={nodes} edges={edges} copy={{ map: t, bonds: dict.bonds }} />

      {edges.length > 0 && (
        <section data-tour="mapList" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
          <h2 className="font-medium">
            {t.listTitle} <span className="text-muted-foreground">· {edges.length}</span>
          </h2>
          <ul className="flex flex-col divide-y">
            {edges.map((edge) => (
              <li key={edge.id} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="flex items-center gap-2 text-sm font-medium sm:w-64 sm:shrink-0">
                  <span
                    aria-hidden
                    className="h-0.5 w-4 shrink-0 rounded-full"
                    style={{ background: GROUP_COLOR[edge.group] }}
                  />
                  <span className="truncate">
                    {nodeName.get(edge.from)} ↔ {nodeName.get(edge.to)}
                  </span>
                  {edge.kind === "external" && (
                    <UserRound className="size-3.5 shrink-0 text-muted-foreground" aria-label={t.external} />
                  )}
                </span>
                <span className="text-sm text-muted-foreground">
                  {[edge.label, ...edge.types.map((key) => dict.bonds.labels[key] ?? key)].filter(Boolean).join(", ")}
                  {edge.names.map((n) => ` · ${t.calls.replace("{who}", n.by).replace("{name}", n.name)}`).join("")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function MapSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="h-96 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
