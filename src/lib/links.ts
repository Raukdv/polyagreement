import type { Agreement, AgreementCategory, AgreementLink, AgreementLinkKind, LinkRelation } from "@/lib/types";

/**
 * Links between agreements, read from one of the two. The database stores
 * from → to with a kind; people see it from the agreement they are on:
 *   origin     from "comes from" to,   to "gives rise to" from
 *   conditions from "conditions" to,   to "is conditioned by" from
 *   related    both "related to"
 */

type LinkEnds = Pick<AgreementLink, "from_id" | "to_id" | "kind">;

export function relationFrom(link: LinkEnds, agreementId: string): LinkRelation {
  if (link.kind === "related") return "related";
  const outgoing = link.from_id === agreementId;
  if (link.kind === "origin") return outgoing ? "comes_from" : "gives_rise_to";
  return outgoing ? "conditions" : "conditioned_by";
}

/** The other agreement of a link. */
export function otherEnd(link: LinkEnds, agreementId: string): string {
  return link.from_id === agreementId ? link.to_id : link.from_id;
}

/** What to store for "agreementId <relation> targetId". */
export function linkFromRelation(
  agreementId: string,
  targetId: string,
  relation: LinkRelation,
): { from_id: string; to_id: string; kind: AgreementLinkKind } {
  switch (relation) {
    case "comes_from":
      return { from_id: agreementId, to_id: targetId, kind: "origin" };
    case "gives_rise_to":
      return { from_id: targetId, to_id: agreementId, kind: "origin" };
    case "conditions":
      return { from_id: agreementId, to_id: targetId, kind: "conditions" };
    case "conditioned_by":
      return { from_id: targetId, to_id: agreementId, kind: "conditions" };
    case "related":
      return { from_id: agreementId, to_id: targetId, kind: "related" };
  }
}

/**
 * Principles shape the rest; non-negotiables and boundaries frame what can be
 * negotiated. Lower rank = more fundamental.
 */
export const CATEGORY_RANK: Record<AgreementCategory, number> = { base: 0, non_negotiable: 1, boundary: 2, negotiable: 3 };
const RANK = CATEGORY_RANK;

/** The relation offered first when linking an agreement of one category to another. */
export function suggestedRelation(from: AgreementCategory, to: AgreementCategory): LinkRelation {
  if (from === to) return "related";
  const down = RANK[from] < RANK[to];
  const [upper, lower] = down ? [from, to] : [to, from];
  // A principle gives rise to everything else; a non-negotiable gives rise to boundaries.
  const origin = upper === "base" || (upper === "non_negotiable" && lower === "boundary");
  if (origin) return down ? "gives_rise_to" : "comes_from";
  // Non-negotiables and boundaries condition negotiables.
  return down ? "conditions" : "conditioned_by";
}

/** Links of one agreement. */
export function linksOf(links: AgreementLink[], agreementId: string): AgreementLink[] {
  return links.filter((l) => l.from_id === agreementId || l.to_id === agreementId);
}

/** Whether two agreements are already linked, in either direction. */
export function areLinked(links: Pick<AgreementLink, "from_id" | "to_id">[], a: string, b: string): boolean {
  return links.some((l) => (l.from_id === a && l.to_id === b) || (l.from_id === b && l.to_id === a));
}

/**
 * UI hint only (RLS decides) for linking from or to an agreement: principles,
 * its author, someone involved, or the space owner if the whole space sees it.
 */
export function canManageLinks(
  agreement: Pick<Agreement, "category" | "visibility" | "author_id" | "participants">,
  userId: string,
  isOwner: boolean,
): boolean {
  return (
    agreement.category === "base" ||
    (isOwner && agreement.visibility === "space") ||
    agreement.author_id === userId ||
    agreement.participants.some((p) => p.user_id === userId)
  );
}
