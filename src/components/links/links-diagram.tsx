"use client";

import { ArrowRight, X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { DRAWN_RELATION, KIND_COLOR, type LinkEdge, type LinkNode } from "@/components/links/links-types";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import { otherEnd, relationFrom } from "@/lib/links";
import { AGREEMENT_LINK_KINDS, LINK_RELATIONS, type AgreementLinkKind } from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { links: Dictionary["links"]; agreements: Dictionary["agreements"] };

// React Flow is the heavy part: only in the browser, after the page.
const LinksFlow = dynamic(() => import("@/components/links/links-flow"), {
  ssr: false,
  loading: () => <div className="h-[65vh] min-h-[420px] animate-pulse rounded-2xl bg-muted" />,
});

export function LinksDiagram({ nodes, edges, copy }: { nodes: LinkNode[]; edges: LinkEdge[]; copy: Copy }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<AgreementLinkKind>>(new Set());
  const [showUnlinked, setShowUnlinked] = useState(false);

  const visibleEdges = useMemo(() => edges.filter((e) => !hidden.has(e.kind)), [edges, hidden]);
  const visibleNodes = useMemo(() => {
    if (showUnlinked) return nodes;
    const linked = new Set(visibleEdges.flatMap((e) => [e.from_id, e.to_id]));
    return nodes.filter((n) => linked.has(n.id));
  }, [nodes, visibleEdges, showUnlinked]);
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const usedKinds = AGREEMENT_LINK_KINDS.filter((k) => edges.some((e) => e.kind === k));
  const hasUnlinked = nodes.some((n) => !edges.some((e) => e.from_id === n.id || e.to_id === n.id));
  const selectedNode = selected && visibleNodes.some((n) => n.id === selected) ? nodeById.get(selected) : undefined;

  const selectedGroups = selectedNode
    ? LINK_RELATIONS.map((relation) => ({
        relation,
        items: visibleEdges.filter(
          (e) =>
            (e.from_id === selectedNode.id || e.to_id === selectedNode.id) &&
            relationFrom(e, selectedNode.id) === relation,
        ),
      })).filter((g) => g.items.length > 0)
    : [];

  const toggleKind = (kind: AgreementLinkKind) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={copy.links.legend}>
        {usedKinds.map((kind) => {
          const off = hidden.has(kind);
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={!off}
              onClick={() => toggleKind(kind)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                off ? "text-muted-foreground/60 line-through" : "bg-card text-foreground",
              )}
            >
              <svg aria-hidden width="22" height="8" viewBox="0 0 22 8" className="shrink-0">
                <line
                  x1="1"
                  y1="4"
                  x2={kind === "related" ? 21 : 16}
                  y2="4"
                  stroke={KIND_COLOR[kind]}
                  strokeWidth="2"
                  strokeDasharray={kind === "related" ? "4 3" : undefined}
                />
                {kind !== "related" && <polygon points="15,0 21,4 15,8" fill={KIND_COLOR[kind]} />}
              </svg>
              {copy.links.relations[DRAWN_RELATION[kind]]}
            </button>
          );
        })}
        {hasUnlinked && (
          <button
            type="button"
            aria-pressed={showUnlinked}
            onClick={() => setShowUnlinked((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              showUnlinked ? "bg-card text-foreground" : "text-muted-foreground",
            )}
          >
            {copy.links.showUnlinked}
          </button>
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <LinksFlow
          // Remount with a fresh layout when the filters change.
          key={`${[...hidden].sort().join(",")}|${showUnlinked}`}
          nodes={visibleNodes}
          edges={visibleEdges}
          selected={selectedNode?.id ?? null}
          onSelect={setSelected}
          copy={copy}
        />

        <aside className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm" aria-live="polite">
          {selectedNode ? (
            <>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className={cn("text-xs font-medium", CATEGORY_META[selectedNode.category].ink)}>
                    {copy.agreements.categories[selectedNode.category].label}
                  </p>
                  <p className="font-medium text-pretty break-words">{selectedNode.title}</p>
                  {selectedNode.excerpt && (
                    <p className="mt-1 line-clamp-4 text-xs whitespace-pre-line text-muted-foreground">
                      {selectedNode.excerpt}
                    </p>
                  )}
                </div>
                <Button variant="ghost" size="icon-xs" aria-label={copy.links.close} onClick={() => setSelected(null)}>
                  <X aria-hidden />
                </Button>
              </div>
              {selectedGroups.length === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.links.noLinks}</p>
              ) : (
                <dl className="flex flex-col gap-2">
                  {selectedGroups.map(({ relation, items }) => (
                    <div key={relation} className="flex flex-col gap-1">
                      <dt className="text-xs font-medium text-muted-foreground">{copy.links.relations[relation]}</dt>
                      {items.map((edge) => {
                        const other = nodeById.get(otherEnd(edge, selectedNode.id));
                        if (!other) return null;
                        return (
                          <dd
                            key={edge.id}
                            className="border-l-2 pl-2"
                            style={{ borderColor: KIND_COLOR[edge.kind] }}
                          >
                            <button
                              type="button"
                              className="w-fit text-left text-sm font-medium break-words underline-offset-4 hover:underline"
                              onClick={() => setSelected(other.id)}
                            >
                              {other.title}
                            </button>
                          </dd>
                        );
                      })}
                    </div>
                  ))}
                </dl>
              )}
              <Link
                href={selectedNode.href}
                className="inline-flex w-fit items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
              >
                {copy.links.open}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{copy.links.selectHint}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
