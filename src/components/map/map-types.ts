import type { BondGroup, BondType } from "@/lib/types";
import type { AvatarAnimal } from "@/lib/avatars";
import type { RainbowHue } from "@/lib/rainbow";

export type MapNode = {
  id: string;
  kind: "member" | "external";
  name: string;
  hue: RainbowHue;
  /** Members: their avatar animal. External people have none. */
  animal: AvatarAnimal | null;
  /** Members who chose their Google photo: its path in the avatars bucket. */
  photo: string | null;
  isSelf: boolean;
  isOwner: boolean;
  note: string | null;
};

export type MapEdge = {
  id: string;
  kind: "member" | "external";
  from: string;
  to: string;
  types: BondType[];
  /** Group of the first type: colours the line. */
  group: BondGroup;
  label: string | null;
  /** "Alex → «girlfriend»": how each side calls the other. */
  names: { by: string; name: string }[];
};

/** Line colour per bond group (rainbow tokens, emitted as static CSS variables). */
export const GROUP_COLOR: Record<BondGroup, string> = {
  affective: "var(--color-rb-red-600)",
  friendship: "var(--color-rb-orange-600)",
  family: "var(--color-rb-green-600)",
  living: "var(--color-rb-teal-600)",
  professional: "var(--color-rb-blue-600)",
};
