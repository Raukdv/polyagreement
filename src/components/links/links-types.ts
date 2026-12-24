import type { AgreementCategory, AgreementLink, AgreementLinkKind, LinkRelation } from "@/lib/types";

/** One agreement in the links diagram. */
export type LinkNode = {
  id: string;
  title: string;
  category: AgreementCategory;
  /** Start of the details, for the side panel. */
  excerpt: string | null;
  /** Category page, at the agreement. */
  href: string;
};

/** One link, as stored: from → to with a kind. */
export type LinkEdge = Pick<AgreementLink, "id" | "from_id" | "to_id" | "kind">;

/**
 * Line colour per kind. Hex, not CSS variables: React Flow builds arrow
 * marker ids from the colour. Teal and orange are rb-teal-600 and rb-orange-600.
 */
export const KIND_COLOR: Record<AgreementLinkKind, string> = {
  origin: "#00989a",
  conditions: "#be6517",
  related: "#8b8f98",
};

/**
 * Drawn direction: an origin arrow goes from where the agreement comes from
 * to the agreement (principle → boundary); a condition from what conditions
 * to what is conditioned. Related has no direction.
 */
export function drawnEnds(edge: LinkEdge): { source: string; target: string } {
  return edge.kind === "origin"
    ? { source: edge.to_id, target: edge.from_id }
    : { source: edge.from_id, target: edge.to_id };
}

/** How each drawn line reads, from its source to its target. */
export const DRAWN_RELATION: Record<AgreementLinkKind, LinkRelation> = {
  origin: "gives_rise_to",
  conditions: "conditions",
  related: "related",
};
