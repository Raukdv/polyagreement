import { ArrowLeft, Waypoints } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { LinksDiagram } from "@/components/links/links-diagram";
import { DRAWN_RELATION, KIND_COLOR, drawnEnds, type LinkEdge, type LinkNode } from "@/components/links/links-types";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace } from "@/lib/dal";
import { categorySlug } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

const EXCERPT_MAX = 280;

export default async function LinksPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/links">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<LinksSkeleton />}>
        <LinksView lang={lang} dict={dict} params={params} />
        <SectionTour id="links" steps={dict.tours.sections.links} />
      </Suspense>
    </div>
  );
}

async function LinksView({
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

  const t = dict.links;
  const spaceHref = `/${lang}/spaces/${space.id}`;

  const nodes: LinkNode[] = space.agreements.map((a) => ({
    id: a.id,
    title: a.title,
    category: a.category,
    excerpt: a.description
      ? a.description.length > EXCERPT_MAX
        ? `${a.description.slice(0, EXCERPT_MAX - 1)}…`
        : a.description
      : null,
    href: `${spaceHref}/${categorySlug(a.category)}#agreement-${a.id}`,
  }));
  const known = new Set(nodes.map((n) => n.id));
  const edges: LinkEdge[] = space.links
    .filter((l) => known.has(l.from_id) && known.has(l.to_id))
    .map((l) => ({ id: l.id, from_id: l.from_id, to_id: l.to_id, kind: l.kind }));
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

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
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-teal-100 text-rb-teal-700">
          <Waypoints className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      {edges.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-4 text-sm text-muted-foreground">{t.empty}</p>
      ) : (
        <>
          <div data-tour="linksDiagram">
            <LinksDiagram nodes={nodes} edges={edges} copy={{ links: t, agreements: dict.agreements }} />
          </div>

          <section data-tour="linksList" className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
            <h2 className="font-medium">
              {t.label} <span className="text-muted-foreground">· {edges.length}</span>
            </h2>
            <ul className="flex flex-col divide-y">
              {edges.map((edge) => {
                const { source, target } = drawnEnds(edge);
                const a = nodeById.get(source)!;
                const b = nodeById.get(target)!;
                return (
                  <li key={edge.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-2 text-sm">
                    <EndLink node={a} />
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <span
                        aria-hidden
                        className="h-0.5 w-4 shrink-0 rounded-full"
                        style={{ background: KIND_COLOR[edge.kind] }}
                      />
                      {t.relations[DRAWN_RELATION[edge.kind]]}
                    </span>
                    <EndLink node={b} />
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </>
  );
}

function EndLink({ node }: { node: LinkNode }) {
  return (
    <Link
      href={node.href}
      className="inline-flex min-w-0 items-center gap-1.5 font-medium underline-offset-4 hover:underline"
    >
      <span className={cn("size-2 shrink-0 rounded-full", CATEGORY_META[node.category].dot)} aria-hidden />
      <span className="break-words">{node.title}</span>
    </Link>
  );
}

function LinksSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="h-96 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
