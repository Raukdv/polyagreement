"use client";

import { Crown, LayoutGrid, Network, UserRound, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useId, useMemo, useState, useSyncExternalStore } from "react";
import { GROUP_COLOR, type MapEdge, type MapNode } from "@/components/map/map-types";
import { ANIMAL_ICONS } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import type { Dictionary } from "@/i18n/get-dictionary";
import { photoUrl } from "@/lib/photos";
import { BOND_GROUPS, type BondGroup } from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { map: Dictionary["map"]; bonds: Dictionary["bonds"] };

// Loaded after the page (React Flow is the heavy part); the cards view is the default.
const CardsMap = dynamic(() => import("@/components/map/cards-map"), {
  ssr: false,
  loading: () => <div className="h-[65vh] min-h-[420px] animate-pulse rounded-2xl bg-muted" />,
});

const W = 720;
const H = 540;
const CX = W / 2;
const CY = H / 2;
const NODE_R = 22;
const EXTERNAL_R = 16;

type Point = { x: number; y: number };

const rad = (deg: number) => (deg * Math.PI) / 180;
const at = (angle: number, r: number): Point => ({
  x: CX + r * Math.cos(rad(angle)),
  y: CY + r * Math.sin(rad(angle)),
});

/** Circular mean of angles in degrees; null for an empty list. */
function meanAngle(angles: number[]): number | null {
  if (angles.length === 0) return null;
  const x = angles.reduce((sum, a) => sum + Math.cos(rad(a)), 0);
  const y = angles.reduce((sum, a) => sum + Math.sin(rad(a)), 0);
  if (Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9) return angles[0];
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/**
 * Members on an inner ring, external people on an outer ring, each one
 * placed near the members they are bonded with. Deterministic: the same
 * space always draws the same map.
 */
export function layout(nodes: MapNode[], edges: MapEdge[]): Map<string, Point> {
  const positions = new Map<string, Point>();
  const members = nodes.filter((n) => n.kind === "member");
  const externals = nodes.filter((n) => n.kind === "external");
  const angleOf = new Map<string, number>();

  const innerR = externals.length ? (members.length > 4 ? 140 : 115) : members.length > 4 ? 190 : 150;
  members.forEach((m, i) => {
    if (members.length === 1) {
      positions.set(m.id, { x: CX, y: CY });
      angleOf.set(m.id, -90);
      return;
    }
    const angle = -90 + (360 / members.length) * i + (members.length === 2 ? 90 : 0);
    angleOf.set(m.id, angle);
    positions.set(m.id, at(angle, innerR));
  });

  if (externals.length) {
    const step = 360 / externals.length;
    const anchors = externals.map((e, i) => {
      const linked = edges
        .filter((edge) => edge.kind === "external" && edge.to === e.id)
        .map((edge) => angleOf.get(edge.from))
        .filter((a): a is number => a !== undefined);
      return { node: e, anchor: meanAngle(linked) ?? -90 + step * i };
    });
    anchors.sort((a, b) => a.anchor - b.anchor);
    // Evenly spaced slots, turned so they sit as close as possible to the anchors.
    const offset = meanAngle(anchors.map((a, i) => a.anchor - step * i)) ?? -90;
    anchors.forEach((a, i) => positions.set(a.node.id, at(offset + step * i, 228)));
  }
  return positions;
}

/**
 * viewBox around the people actually drawn, with room for names and labels,
 * so a small map is not lost in the middle of the full canvas.
 */
function fitBox(points: Point[]): string {
  if (points.length === 0) return `0 0 ${W} ${H}`;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const grow = (from: number, to: number, min: number) => {
    const extra = Math.max(0, min - (to - from)) / 2;
    return [from - extra, to + extra];
  };
  const [x0, x1] = grow(Math.min(...xs) - 90, Math.max(...xs) + 90, 360);
  const [y0, y1] = grow(Math.min(...ys) - 40, Math.max(...ys) + 64, 260);
  return `${x0} ${y0} ${x1 - x0} ${y1 - y0}`;
}

const NARROW = "(max-width: 639px)";
const subscribeNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
/** Phone-width screen; false on the server and during hydration. */
const useNarrow = () =>
  useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);

function short(name: string, max = 14) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

/** A member on the map: their photo or avatar animal in a circle of their tone. */
function MemberNode({ x, y, r, node }: { x: number; y: number; r: number; node: MapNode }) {
  const Icon = node.animal ? ANIMAL_ICONS[node.animal] : null;
  const size = r * 1.05;
  const src = photoUrl(node.photo);
  // Safe in url(#…) whatever characters useId uses.
  const clipId = `photo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={`var(--color-av-${node.hue})`} />
      {src ? (
        <>
          <clipPath id={clipId}>
            <circle cx={x} cy={y} r={r} />
          </clipPath>
          <image
            href={src}
            x={x - r}
            y={y - r}
            width={r * 2}
            height={r * 2}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
        </>
      ) : (
        Icon && <Icon x={x - size / 2} y={y - size / 2} size={size} strokeWidth={2} color="#0a0a0a" aria-hidden />
      )}
      {/* The ring on top, so a photo never covers it. */}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={`var(--color-rb-${node.hue}-400)`}
        strokeWidth={node.isSelf ? 3.5 : 2}
      />
    </>
  );
}

export function RelationshipMap({ nodes, edges, copy }: { nodes: MapNode[]; edges: MapEdge[]; copy: Copy }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<BondGroup>>(new Set());
  const [showExternals, setShowExternals] = useState(true);
  const [view, setView] = useState<"network" | "cards">("cards");

  const visibleNodes = useMemo(() => nodes.filter((n) => showExternals || n.kind === "member"), [nodes, showExternals]);
  const visibleEdges = useMemo(
    () => edges.filter((e) => !hidden.has(e.group) && (showExternals || e.kind === "member")),
    [edges, hidden, showExternals],
  );
  const positions = useMemo(() => layout(visibleNodes, visibleEdges), [visibleNodes, visibleEdges]);
  // On a phone: only the drawn area, and bigger text, or names end up a few pixels tall.
  const narrow = useNarrow();
  const viewBox = narrow ? fitBox([...positions.values()]) : `0 0 ${W} ${H}`;
  const k = narrow ? 1.3 : 1;
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const usedGroups = BOND_GROUPS.map((g) => g.group).filter((g) => edges.some((e) => e.group === g));
  const hasExternals = nodes.some((n) => n.kind === "external");
  const selectedNode = selected ? nodeById.get(selected) : undefined;
  const selectedEdges = selected ? visibleEdges.filter((e) => e.from === selected || e.to === selected) : [];
  const linked = new Set(selectedEdges.flatMap((e) => [e.from, e.to]));
  const showLabels = visibleEdges.length <= 10;
  // Crowded outer ring: shorter names under external people.
  const externalNameMax = visibleNodes.filter((n) => n.kind === "external").length > 16 ? 8 : 14;

  const typeText = (edge: MapEdge) =>
    [edge.label, ...edge.types.map((t) => copy.bonds.labels[t] ?? t)].filter(Boolean).join(", ");

  const toggleGroup = (group: BondGroup) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div data-tour="mapViews" className="inline-flex rounded-xl border bg-card p-0.5" role="group" aria-label={copy.map.view}>
          {(
            [
              ["cards", LayoutGrid, copy.map.viewCards],
              ["network", Network, copy.map.viewNetwork],
            ] as const
          ).map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                view === key ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
        <div data-tour="mapFilters" className="flex flex-wrap items-center gap-1.5" role="group" aria-label={copy.map.legend}>
          {usedGroups.map((group) => {
            const off = hidden.has(group);
            return (
              <button
                key={group}
                type="button"
                aria-pressed={!off}
                onClick={() => toggleGroup(group)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  off ? "text-muted-foreground/60 line-through" : "bg-card text-foreground",
                )}
              >
                <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: GROUP_COLOR[group] }} />
                {copy.bonds.groups[group]}
              </button>
            );
          })}
          {hasExternals && (
            <button
              type="button"
              aria-pressed={showExternals}
              onClick={() => {
                setShowExternals((v) => !v);
                setSelected(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                showExternals ? "bg-card text-foreground" : "text-muted-foreground/60 line-through",
              )}
            >
              <UserRound className="size-3.5" aria-hidden />
              {copy.map.externals}
            </button>
          )}
        </div>
      </div>

      <div data-tour="mapCanvas" className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {view === "cards" ? (
          <CardsMap
            // Remount with a fresh layout when the filters change.
            key={`${[...hidden].sort().join(",")}|${showExternals}`}
            nodes={visibleNodes}
            edges={visibleEdges}
            selected={selected}
            onSelect={setSelected}
            copy={copy}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <svg
              viewBox={viewBox}
              role="img"
              aria-label={copy.map.title}
              className="h-auto w-full touch-manipulation select-none"
              onClick={() => setSelected(null)}
            >
              <g>
                {visibleEdges.map((edge) => {
                  const a = positions.get(edge.from);
                  const b = positions.get(edge.to);
                  if (!a || !b) return null;
                  const active = !selected || edge.from === selected || edge.to === selected;
                  return (
                    <line
                      key={edge.id}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={GROUP_COLOR[edge.group]}
                      strokeWidth={selected && active ? 3.5 : 2.5}
                      strokeDasharray={edge.kind === "external" ? "6 5" : undefined}
                      strokeLinecap="round"
                      opacity={active ? 0.9 : 0.12}
                    />
                  );
                })}
              </g>
              <g>
                {visibleEdges.map((edge) => {
                  const a = positions.get(edge.from);
                  const b = positions.get(edge.to);
                  const active = selected ? edge.from === selected || edge.to === selected : showLabels;
                  if (!a || !b || !active) return null;
                  const text = short(edge.label ?? copy.bonds.labels[edge.types[0]] ?? "", 22);
                  const more = edge.label ? edge.types.length : edge.types.length - 1;
                  const full = more > 0 ? `${text} +${more}` : text;
                  const width = (full.length * 6.2 + 14) * k;
                  const x = (a.x + b.x) / 2;
                  const y = (a.y + b.y) / 2;
                  return (
                    <g key={edge.id} pointerEvents="none">
                      <rect
                        x={x - width / 2}
                        y={y - 10 * k}
                        width={width}
                        height={20 * k}
                        rx={10 * k}
                        fill="var(--card)"
                        stroke={GROUP_COLOR[edge.group]}
                        strokeOpacity={0.5}
                      />
                      <text x={x} y={y + 4 * k} textAnchor="middle" fontSize={11 * k} fill="currentColor">
                        {full}
                      </text>
                    </g>
                  );
                })}
              </g>
              <g>
                {visibleNodes.map((node) => {
                  const p = positions.get(node.id);
                  if (!p) return null;
                  const r = node.kind === "member" ? NODE_R : EXTERNAL_R;
                  const dim = selected !== null && node.id !== selected && !linked.has(node.id);
                  const isSelected = node.id === selected;
                  const select = () => setSelected(isSelected ? null : node.id);
                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={node.name}
                      className="cursor-pointer outline-none [&:focus-visible_.ring]:opacity-100"
                      opacity={dim ? 0.3 : 1}
                      onClick={(event) => {
                        event.stopPropagation();
                        select();
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          select();
                        }
                      }}
                    >
                      <circle
                        className="ring opacity-0"
                        cx={p.x}
                        cy={p.y}
                        r={r + 6}
                        fill="none"
                        stroke="var(--ring)"
                        strokeWidth={3}
                      />
                      {isSelected && (
                        <circle cx={p.x} cy={p.y} r={r + 5} fill="none" stroke="currentColor" strokeWidth={2} />
                      )}
                      {node.kind === "member" && node.animal ? (
                        <MemberNode x={p.x} y={p.y} r={r} node={node} />
                      ) : (
                        <>
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={r}
                            fill="var(--card)"
                            stroke="var(--muted-foreground)"
                            strokeWidth={1.5}
                            strokeDasharray="4 3"
                          />
                          <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={12} fill="var(--muted-foreground)">
                            {node.name.slice(0, 1).toUpperCase()}
                          </text>
                        </>
                      )}
                      <text
                        x={p.x}
                        y={p.y + r + 16 * k}
                        textAnchor="middle"
                        fontSize={(node.kind === "member" ? 13 : 11.5) * k}
                        fontWeight={node.kind === "member" ? 500 : 400}
                        fill={node.kind === "member" ? "currentColor" : "var(--muted-foreground)"}
                        stroke="var(--card)"
                        strokeWidth={4}
                        paintOrder="stroke"
                      >
                        {short(node.name, node.kind === "external" ? externalNameMax : 14)}
                        {node.isSelf ? ` (${copy.map.you})` : ""}
                      </text>
                      <title>{node.name}</title>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
        )}

        <aside className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm" aria-live="polite">
          {selectedNode ? (
            <>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-medium">
                    {selectedNode.kind === "external" && (
                      <UserRound className="size-4 text-muted-foreground" aria-hidden />
                    )}
                    {selectedNode.isOwner && <Crown className="size-4 text-muted-foreground" aria-hidden />}
                    <span className="truncate">{selectedNode.name}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedNode.kind === "external" ? copy.map.external : copy.map.member}
                  </p>
                  {selectedNode.note && (
                    <p className="mt-1 text-xs whitespace-pre-line text-muted-foreground">{selectedNode.note}</p>
                  )}
                </div>
                <Button variant="ghost" size="icon-xs" aria-label={copy.map.close} onClick={() => setSelected(null)}>
                  <X aria-hidden />
                </Button>
              </div>
              {selectedEdges.length === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.map.noBonds}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {selectedEdges.map((edge) => {
                    const otherId = edge.from === selected ? edge.to : edge.from;
                    return (
                      <li
                        key={edge.id}
                        className="flex flex-col gap-0.5 border-l-2 pl-2"
                        style={{ borderColor: GROUP_COLOR[edge.group] }}
                      >
                        <button
                          type="button"
                          className="w-fit text-left text-sm font-medium underline-offset-4 hover:underline"
                          onClick={() => setSelected(otherId)}
                        >
                          {nodeById.get(otherId)?.name}
                        </button>
                        <span className="text-xs text-muted-foreground">{typeText(edge)}</span>
                        {edge.names.map((n) => (
                          <span key={n.by} className="text-xs text-muted-foreground">
                            {copy.map.calls.replace("{who}", n.by).replace("{name}", n.name)}
                          </span>
                        ))}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{copy.map.selectHint}</p>
          )}
        </aside>
      </div>
    </div>
  );
}
