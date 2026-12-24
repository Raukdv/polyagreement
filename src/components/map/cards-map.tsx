"use client";

import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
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
import { Crown, LayoutGrid, UserRound } from "lucide-react";
import { memo, useCallback, useMemo, useState } from "react";
import { GROUP_COLOR, type MapEdge, type MapNode } from "@/components/map/map-types";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

type Copy = { map: Dictionary["map"]; bonds: Dictionary["bonds"] };

/** One bond, as a row inside a person's card. */
type Row = {
  key: string;
  otherName: string;
  text: string;
  names: string;
  color: string;
};

type CardData = {
  person: MapNode;
  rows: Row[];
  active: boolean;
  dim: boolean;
  copy: Copy;
};
type CardNode = Node<CardData, "person">;

const CARD_W = 248;
const HEADER_H = 52;
const NOTE_H = 30;
const ROW_H = 46;

const rowKey = (edgeId: string, nodeId: string) => `${edgeId}:${nodeId}`;

function cardHeight(person: MapNode, rows: number) {
  return HEADER_H + (person.note ? NOTE_H : 0) + Math.max(rows, 1) * ROW_H + 10;
}

/**
 * Layered layout (dagre): members first, external people after the members they know.
 * Left to right, or top to bottom on a phone, where a wide map would shrink the cards to unreadable.
 */
export function layoutPositions(nodes: MapNode[], edges: MapEdge[], rowsOf: Map<string, Row[]>, vertical = false) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: vertical ? "TB" : "LR",
    nodesep: 36,
    ranksep: vertical ? 72 : 140,
    marginx: 20,
    marginy: 20,
  });
  g.setDefaultEdgeLabel(() => ({}));
  for (const n of nodes)
    g.setNode(n.id, {
      width: CARD_W,
      height: cardHeight(n, rowsOf.get(n.id)?.length ?? 0),
    });
  for (const e of edges) g.setEdge(e.from, e.to);
  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const n of nodes) {
    const p = g.node(n.id);
    // dagre gives the centre; React Flow wants the top-left corner.
    positions.set(n.id, {
      x: p.x - CARD_W / 2,
      y: p.y - cardHeight(n, rowsOf.get(n.id)?.length ?? 0) / 2,
    });
  }
  return positions;
}

const hidden = {
  opacity: 0,
  width: 6,
  height: 6,
  minWidth: 0,
  minHeight: 0,
  border: 0,
} as const;

const PersonCard = memo(function PersonCard({ data }: NodeProps<CardNode>) {
  const { person, rows, active, dim, copy } = data;
  const isMember = person.kind === "member";

  return (
    <div
      className={cn(
        "rounded-xl border bg-card text-card-foreground shadow-sm transition-[opacity,box-shadow]",
        !isMember && "border-dashed",
        active && "shadow-md ring-2 ring-ring",
        dim && "opacity-35",
      )}
      style={{ width: CARD_W }}
    >
      <div className="flex items-center gap-2 border-b px-3 py-2" style={{ minHeight: HEADER_H - 1 }}>
        {isMember ? (
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
            style={{
              background: `var(--color-rb-${person.hue}-100)`,
              color: `var(--color-rb-${person.hue}-800)`,
              boxShadow: `inset 0 0 0 ${person.isSelf ? 3 : 1.5}px var(--color-rb-${person.hue}-400)`,
            }}
          >
            {person.name.slice(0, 1).toUpperCase()}
          </span>
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground">
            <UserRound className="size-4" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-sm font-medium">
            {person.isOwner && <Crown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            <span className="truncate">{person.name}</span>
            {person.isSelf && <span className="shrink-0 text-muted-foreground">({copy.map.you})</span>}
          </p>
          <p className="text-[11px] text-muted-foreground">{isMember ? copy.map.member : copy.map.external}</p>
        </div>
      </div>
      {person.note && (
        <p className="line-clamp-1 px-3 pt-1.5 text-[11px] text-muted-foreground" title={person.note}>
          {person.note}
        </p>
      )}
      <ul className="py-1">
        {rows.length === 0 && <li className="px-3 py-2 text-xs text-muted-foreground">{copy.map.noBonds}</li>}
        {rows.map((row) => (
          <li key={row.key} className="relative flex items-center gap-2 px-3" style={{ height: ROW_H }}>
            <span aria-hidden className="h-7 w-1 shrink-0 rounded-full" style={{ background: row.color }} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-xs font-medium">{row.otherName}</span>
              <span className="block truncate text-[11px] text-muted-foreground" title={row.names || row.text}>
                {row.text}
              </span>
            </span>
            {/* Both sides on every row, so a line can leave from whichever side faces the other card. */}
            <Handle id={`${row.key}-l-s`} type="source" position={Position.Left} isConnectable={false} style={hidden} />
            <Handle id={`${row.key}-l-t`} type="target" position={Position.Left} isConnectable={false} style={hidden} />
            <Handle
              id={`${row.key}-r-s`}
              type="source"
              position={Position.Right}
              isConnectable={false}
              style={hidden}
            />
            <Handle
              id={`${row.key}-r-t`}
              type="target"
              position={Position.Right}
              isConnectable={false}
              style={hidden}
            />
          </li>
        ))}
      </ul>
    </div>
  );
});

const nodeTypes = { person: PersonCard };

/** Phone-width screen. Only called in the browser: this view is loaded with ssr: false. */
const isNarrow = () => window.matchMedia("(max-width: 639px)").matches;

// On a phone the cards are stacked and their lines loop out to one side:
// no zooming in past 1, so the loops stay inside the canvas.
const fitOptions = () => ({ padding: 0.15, ...(isNarrow() ? { maxZoom: 1 } : {}) });

type Props = {
  nodes: MapNode[];
  edges: MapEdge[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  copy: Copy;
};

function Flow({ nodes, edges, selected, onSelect, copy }: Props) {
  const { fitView } = useReactFlow();

  const rowsOf = useMemo(() => {
    const name = new Map(nodes.map((n) => [n.id, n.name]));
    const typeText = (edge: MapEdge) =>
      [edge.label, ...edge.types.map((t) => copy.bonds.labels[t] ?? t)].filter(Boolean).join(", ");
    const rows = new Map<string, Row[]>(nodes.map((n) => [n.id, []]));
    for (const edge of edges) {
      const names = edge.names.map((n) => copy.map.calls.replace("{who}", n.by).replace("{name}", n.name)).join(" · ");
      for (const [self, other] of [
        [edge.from, edge.to],
        [edge.to, edge.from],
      ]) {
        rows.get(self)?.push({
          key: rowKey(edge.id, self),
          otherName: name.get(other) ?? "",
          text: typeText(edge),
          names,
          color: GROUP_COLOR[edge.group],
        });
      }
    }
    return rows;
  }, [nodes, edges, copy]);

  const buildNodes = useCallback((): CardNode[] => {
    const positions = layoutPositions(nodes, edges, rowsOf, isNarrow());
    return nodes.map((person) => ({
      id: person.id,
      type: "person",
      position: positions.get(person.id) ?? { x: 0, y: 0 },
      data: {
        person,
        rows: rowsOf.get(person.id) ?? [],
        active: false,
        dim: false,
        copy,
      },
    }));
  }, [nodes, edges, rowsOf, copy]);

  // The parent remounts this view when the filters change, so the initial layout is enough here.
  const [initialCards] = useState(buildNodes);
  const [cards, setCards, onNodesChange] = useNodesState<CardNode>(initialCards);

  const linked = useMemo(() => {
    if (!selected) return null;
    return new Set(edges.filter((e) => e.from === selected || e.to === selected).flatMap((e) => [e.from, e.to]));
  }, [edges, selected]);

  const shownCards = useMemo(
    () =>
      cards.map((card) => ({
        ...card,
        data: {
          ...card.data,
          active: card.id === selected,
          dim: linked !== null && !linked.has(card.id),
        },
      })),
    [cards, selected, linked],
  );

  // Lines leave from the side of each row that faces the other card.
  const flowEdges = useMemo((): Edge[] => {
    const centre = new Map(cards.map((c) => [c.id, c.position.x + CARD_W / 2]));
    return edges.map((edge) => {
      const from = rowKey(edge.id, edge.from);
      const to = rowKey(edge.id, edge.to);
      const dx = (centre.get(edge.to) ?? 0) - (centre.get(edge.from) ?? 0);
      const [sourceSide, targetSide] = Math.abs(dx) < CARD_W * 0.6 ? ["r", "r"] : dx > 0 ? ["r", "l"] : ["l", "r"];
      const active = !selected || edge.from === selected || edge.to === selected;
      return {
        id: edge.id,
        source: edge.from,
        target: edge.to,
        sourceHandle: `${from}-${sourceSide}-s`,
        targetHandle: `${to}-${targetSide}-t`,
        type: "smoothstep",
        selectable: false,
        style: {
          stroke: GROUP_COLOR[edge.group],
          strokeWidth: selected && active ? 3 : 2,
          strokeDasharray: edge.kind === "external" ? "6 5" : undefined,
          opacity: active ? 0.9 : 0.12,
        },
      };
    });
  }, [cards, edges, selected]);

  const onSelectionChange = useCallback<OnSelectionChangeFunc<CardNode>>(
    ({ nodes: picked }) => {
      if (picked.length) onSelect(picked[0].id);
    },
    [onSelect],
  );

  const relayout = () => {
    setCards(buildNodes());
    requestAnimationFrame(() => void fitView({ ...fitOptions(), duration: 300 }));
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
      fitViewOptions={fitOptions()}
      minZoom={0.3}
      maxZoom={1.8}
      colorMode="light"
    >
      <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color="var(--border)" />
      <Controls showInteractive={false} />
      <MiniMap
        pannable
        zoomable
        className="hidden sm:block"
        nodeColor={(n) => {
          const person = (n as CardNode).data.person;
          return person.kind === "member" ? `var(--color-rb-${person.hue}-200)` : "var(--muted)";
        }}
      />
      <Panel position="top-right">
        <Button variant="outline" size="sm" onClick={relayout} className="bg-card">
          <LayoutGrid aria-hidden />
          {copy.map.relayout}
        </Button>
      </Panel>
    </ReactFlow>
  );
}

/** Cards view of the map: draggable person cards, one row per bond, zoom and minimap. */
export default function CardsMap(props: Props) {
  return (
    <div className="h-[65vh] min-h-[420px] overflow-hidden rounded-2xl border bg-card shadow-sm">
      <ReactFlowProvider>
        <Flow {...props} />
      </ReactFlowProvider>
    </div>
  );
}
