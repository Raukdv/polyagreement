import type { CSSProperties } from "react";
import { Network } from "lucide-react";
import { GROUP_COLOR } from "@/components/map/map-types";
import { ANIMAL_ICONS } from "@/components/person-avatar";
import type { AvatarAnimal } from "@/lib/avatars";
import type { RainbowHue } from "@/lib/rainbow";
import type { BondGroup } from "@/lib/types";

/**
 * Decorative bonds map for the landing page. Made-up people, same look as the
 * real network map (members with their avatar animal, dashed person without account,
 * line colour by bond group). Pure SVG + CSS: nodes pop in, lines draw and
 * nodes float gently; with reduced motion it renders in its final state.
 */

type Person = { id: string; name: string; x: number; y: number; hue: RainbowHue | null; animal?: AvatarAnimal };

const PEOPLE: Person[] = [
  { id: "alex", name: "Alex", x: 168, y: 160, hue: "violet", animal: "cat" },
  { id: "sam", name: "Sam", x: 322, y: 64, hue: "blue", animal: "dog" },
  { id: "kai", name: "Kai", x: 70, y: 64, hue: "teal", animal: "turtle" },
  { id: "rio", name: "Río", x: 312, y: 246, hue: "orange", animal: "rabbit" },
  // No account (external person).
  { id: "noa", name: "Noa", x: 72, y: 252, hue: null },
];

function HeroAnimal({ animal }: { animal: AvatarAnimal }) {
  const Icon = ANIMAL_ICONS[animal];
  const size = R * 1.05;
  return <Icon x={-size / 2} y={-size / 2} size={size} strokeWidth={2} color="#0a0a0a" aria-hidden />;
}

export type HeroMapLabels = {
  partner: string;
  romantic: string;
  metamor: string;
  siblings: string;
  businessPartners: string;
  friends: string;
};

/** at: where the label sits along the line (0 = from, 1 = to); 0.5 by default. */
type Edge = { from: string; to: string; group: BondGroup; label: keyof HeroMapLabels; external?: boolean; at?: number };

const EDGES: Edge[] = [
  { from: "alex", to: "sam", group: "affective", label: "partner" },
  // Off-centre so the long label clears "Alex" when the text grows on phones.
  { from: "alex", to: "rio", group: "affective", label: "romantic", at: 0.6 },
  { from: "sam", to: "rio", group: "affective", label: "metamor" },
  { from: "alex", to: "kai", group: "family", label: "siblings" },
  { from: "kai", to: "sam", group: "professional", label: "businessPartners" },
  { from: "rio", to: "noa", group: "friendship", label: "friends", external: true },
];

const LEGEND: BondGroup[] = ["affective", "friendship", "family", "professional"];

const R = 24;
const NODE_STEP = 150;
const EDGE_START = 650;
const EDGE_STEP = 140;

function delay(ms: number, float?: number): CSSProperties {
  return { "--motion-delay": `${ms}ms`, ...(float !== undefined && { "--float-delay": `${float}ms` }) } as CSSProperties;
}

export function HeroMap({
  labels,
  groups,
  caption,
  ariaLabel,
  noAccount,
}: {
  labels: HeroMapLabels;
  groups: Record<BondGroup, string>;
  caption: string;
  ariaLabel: string;
  noAccount: string;
}) {
  const byId = new Map(PEOPLE.map((p) => [p.id, p]));

  return (
    <figure className="relative mx-auto w-full max-w-md rounded-3xl border bg-card/85 p-4 shadow-lg backdrop-blur-sm lg:max-w-none">
      <figcaption className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="flex size-6 items-center justify-center rounded-lg bg-rb-violet-100 text-rb-violet-700">
          <Network className="size-3.5" aria-hidden />
        </span>
        {caption}
      </figcaption>

      <svg viewBox="0 0 390 300" role="img" aria-label={ariaLabel} className="mt-2 h-auto w-full text-foreground">
        <g>
          {EDGES.map((edge, i) => {
            const a = byId.get(edge.from)!;
            const b = byId.get(edge.to)!;
            return (
              <path
                key={`${edge.from}-${edge.to}`}
                d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`}
                pathLength={1}
                fill="none"
                stroke={GROUP_COLOR[edge.group]}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray={edge.external ? "0.03 0.025" : undefined}
                className={edge.external ? "hm-fade" : "hm-draw"}
                style={delay(EDGE_START + i * EDGE_STEP)}
              />
            );
          })}
        </g>

        <g>
          {PEOPLE.map((person, i) => (
            <g key={person.id} transform={`translate(${person.x} ${person.y})`}>
              <g className="hm-node" style={delay(i * NODE_STEP, -i * 1300)}>
                {person.hue && person.animal ? (
                  <>
                    <circle
                      r={R}
                      fill={`var(--color-rb-${person.hue}-200)`}
                      stroke={`var(--color-rb-${person.hue}-400)`}
                      strokeWidth={person.id === "alex" ? 3.5 : 2}
                    />
                    <HeroAnimal animal={person.animal} />
                  </>
                ) : (
                  <>
                    <circle r={R} fill="var(--card)" stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="4 3" />
                    <text y={4} textAnchor="middle" fontSize={12} fill="var(--muted-foreground)">
                      {person.name.slice(0, 1)}
                    </text>
                  </>
                )}
                <text
                  y={R + 16}
                  textAnchor="middle"
                  className={person.hue ? "hm-name" : "hm-name hm-name-muted"}
                  fontWeight={person.hue ? 500 : 400}
                  fill={person.hue ? "currentColor" : "var(--muted-foreground)"}
                  stroke="var(--card)"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {person.name}
                </text>
              </g>
            </g>
          ))}
        </g>

        <g>
          {EDGES.map((edge, i) => {
            const a = byId.get(edge.from)!;
            const b = byId.get(edge.to)!;
            return (
              <text
                key={`${edge.from}-${edge.to}`}
                x={a.x + (b.x - a.x) * (edge.at ?? 0.5)}
                y={a.y + (b.y - a.y) * (edge.at ?? 0.5) + 4}
                textAnchor="middle"
                fill={GROUP_COLOR[edge.group]}
                stroke="var(--card)"
                strokeWidth={4}
                paintOrder="stroke"
                className="hm-fade hm-label"
                style={delay(EDGE_START + i * EDGE_STEP + 450)}
              >
                {labels[edge.label]}
              </text>
            );
          })}
        </g>
      </svg>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {LEGEND.map((group) => (
          <li key={group} className="flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: GROUP_COLOR[group] }} />
            {groups[group]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-full border border-dashed border-muted-foreground" />
          {noAccount}
        </li>
      </ul>
    </figure>
  );
}
