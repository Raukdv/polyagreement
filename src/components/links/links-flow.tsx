"use client";

import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type OnSelectionChangeFunc,
} from "@xyflow/react";
import { LayoutGrid } from "lucide-react";
import { memo, useCallback, useMemo, useState } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { DRAWN_RELATION, KIND_COLOR, drawnEnds, type LinkEdge, type LinkNode } from "@/components/links/links-types";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

type Copy = { links: Dictionary["links"]; agreements: Dictionary["agreements"] };

type CardData = {
  node: LinkNode;
  categoryLabel: string;
  count: number;
  active: boolean;
  dim: boolean;
  vertical: boolean;
};
type CardNode = Node<CardData, "agreement">;

const CARD_W = 240;
const CARD_H = 92;

/**
 * Layers (dagre): principles first, what they give rise to after. Left to right,
 * or top to bottom on a phone, where a wide diagram would shrink the cards to unreadable.
 */
export function layoutPositions(nodes: LinkNode[], edges: LinkEdge[], vertical = false) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: vertical ? "TB" : "LR",
    nodesep: 28,
    ranksep: vertical ? 64 : 120,
    marginx: 20,
    marginy: 20,
  });
  g.setDefaultEdgeLabel(() => ({}));
  for (const n of nodes) g.setNode(n.id, { width: CARD_W, height: CARD_H });
  for (const e of edges) {
    const { source, target } = drawnEnds(e);
    g.setEdge(source, target);
  }
  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const n of nodes) {
    const p = g.node(n.id);
    // dagre gives the centre; React Flow wants the top-left corner.
    positions.set(n.id, { x: p.x - CARD_W / 2, y: p.y - CARD_H / 2 });
  }
  return positions;
}

const hidden = { opacity: 0, width: 6, height: 6, minWidth: 0, minHeight: 0, border: 0 } as const;

const AgreementCard = memo(function AgreementCard({ data }: NodeProps<CardNode>) {
  const { node, categoryLabel, count, active, dim, vertical } = data;
  const meta = CATEGORY_META[node.category];
  const Icon = meta.icon;

  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-xl border border-l-4 bg-card px-3 py-2 text-card-foreground shadow-sm transition-[opacity,box-shadow]",
        active && "shadow-md ring-2 ring-ring",
        dim && "opacity-35",
      )}
      style={{ width: CARD_W, height: CARD_H, borderLeftColor: `var(--color-rb-${meta.hue}-400)` }}
    >
      <p className={cn("flex items-center gap-1 text-[11px] font-medium", meta.ink)}>
        <Icon className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate">{categoryLabel}</span>
        {count > 0 && <span className="ml-auto shrink-0 text-muted-foreground">{count}</span>}
      </p>
      <p className="line-clamp-2 text-sm leading-snug font-medium break-words" title={node.title}>
        {node.title}
      </p>
      <Handle type="target" position={vertical ? Position.Top : Position.Left} isConnectable={false} style={hidden} />
      <Handle
        type="source"
        position={vertical ? Position.Bottom : Position.Right}
        isConnectable={false}
        style={hidden}
      />
    </div>
  );
});

const nodeTypes = { agreement: AgreementCard };

type Props = {
  nodes: LinkNode[];
  edges: LinkEdge[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  copy: Copy;
};

function Flow({ nodes, edges, selected, onSelect, copy }: Props) {
  const { fitView } = useReactFlow();

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const e of edges) for (const id of [e.from_id, e.to_id]) c.set(id, (c.get(id) ?? 0) + 1);
    return c;
  }, [edges]);

  const buildNodes = useCallback((): CardNode[] => {
    // Phone-width screen. This view is loaded with ssr: false, so window is there.
    const vertical = window.matchMedia("(max-width: 639px)").matches;
    const positions = layoutPositions(nodes, edges, vertical);
    return nodes.map((node) => ({
      id: node.id,
      type: "agreement",
      position: positions.get(node.id) ?? { x: 0, y: 0 },
      data: {
        node,
        categoryLabel: copy.agreements.categories[node.category].label,
        count: counts.get(node.id) ?? 0,
        active: false,
        dim: false,
        vertical,
      },
    }));
  }, [nodes, edges, counts, copy]);

  // The parent remounts this view when the filters change, so the initial layout is enough here.
  const [initialCards] = useState(buildNodes);
  const [cards, setCards, onNodesChange] = useNodesState<CardNode>(initialCards);

  const linked = useMemo(() => {
    if (!selected) return null;
    return new Set(edges.filter((e) => e.from_id === selected || e.to_id === selected).flatMap((e) => [e.from_id, e.to_id]));
  }, [edges, selected]);

  const shownCards = useMemo(
    () =>
      cards.map((card) => ({
        ...card,
        data: { ...card.data, active: card.id === selected, dim: linked !== null && !linked.has(card.id) },
      })),
    [cards, selected, linked],
  );

  const flowEdges = useMemo(
    (): Edge[] =>
      edges.map((edge) => {
        const { source, target } = drawnEnds(edge);
        const touches = edge.from_id === selected || edge.to_id === selected;
        const active = !selected || touches;
        const color = KIND_COLOR[edge.kind];
        return {
          id: edge.id,
          source,
          target,
          type: "smoothstep",
          selectable: false,
          // Labels only around the chosen agreement, so the diagram stays readable.
          label: selected && touches ? copy.links.relations[DRAWN_RELATION[edge.kind]] : undefined,
          labelStyle: { fontSize: 11, fill: color, fontWeight: 600 },
          labelBgStyle: { fill: "var(--card)" },
          labelBgPadding: [4, 2] as [number, number],
          markerEnd:
            edge.kind === "related" ? undefined : { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
          style: {
            stroke: color,
            strokeWidth: selected && touches ? 3 : 2,
            strokeDasharray: edge.kind === "related" ? "6 5" : undefined,
            opacity: active ? 0.9 : 0.12,
          },
        };
      }),
    [edges, selected, copy],
  );

  const onSelectionChange = useCallback<OnSelectionChangeFunc<CardNode>>(
    ({ nodes: picked }) => {
      if (picked.length) onSelect(picked[0].id);
    },
    [onSelect],
  );

  const relayout = () => {
    setCards(buildNodes());
    requestAnimationFrame(() => void fitView({ padding: 0.15, duration: 300 }));
  };

  return (
    <ReactFlow
      nodes={shownCards}
      edges={flowEdges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onSelectionChange={onSelectionChange}
      onPaneClick={() => onSelect(null)}
      nodesConnectable={false}
      deleteKeyCode={null}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      minZoom={0.25}
      maxZoom={1.8}
      colorMode="light"
    >
      <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="var(--border)" />
      <Controls showInteractive={false} />
      <MiniMap
        pannable
        zoomable
        className="hidden sm:block"
        nodeColor={(n) => `var(--color-rb-${CATEGORY_META[(n as CardNode).data.node.category].hue}-200)`}
      />
      <Panel position="top-right">
        <Button variant="outline" size="sm" onClick={relayout} className="bg-card">
          <LayoutGrid aria-hidden />
          {copy.links.relayout}
        </Button>
      </Panel>
    </ReactFlow>
  );
}

/** Diagram of the links between agreements: draggable cards, arrows, zoom and minimap. */
export default function LinksFlow(props: Props) {
  return (
    <div className="h-[65vh] min-h-[420px] overflow-hidden rounded-2xl border bg-card shadow-sm">
      <ReactFlowProvider>
        <Flow {...props} />
      </ReactFlowProvider>
    </div>
  );
}
