import type { BondRow } from "@/components/people/people-cards";
import type { Dictionary } from "@/i18n/get-dictionary";
import { displayName, type SpaceDetail } from "@/lib/types";

/**
 * Every bond of every person (members and external people), seen from each
 * side, with the signed-in person's bonds first.
 */
export function bondRowsBySpace(space: SpaceDetail, currentUserId: string, dict: Dictionary) {
  const memberIds = new Set(space.members.map((m) => m.user_id));
  const name = new Map<string, string>([
    ...space.members.map((m) => [m.user_id, displayName(m.profile)] as [string, string]),
    ...space.externals.map((e) => [e.id, e.name] as [string, string]),
  ]);
  const externalIds = new Set(space.externals.map((e) => e.id));
  const avatar = new Map(space.members.map((m) => [m.user_id, m.profile?.avatar ?? null]));
  const photo = new Map(space.members.map((m) => [m.user_id, m.profile?.photo_path ?? null]));
  const calls = (who: string, called: string) => dict.map.calls.replace("{who}", who).replace("{name}", called);
  const rows = new Map<string, BondRow[]>([...name.keys()].map((id) => [id, []]));

  const push = (self: string, other: string, row: Omit<BondRow, "key" | "otherId" | "otherName" | "otherAvatar" | "otherPhoto" | "otherIsExternal" | "withMe">, id: string) =>
    rows.get(self)?.push({
      ...row,
      key: `${id}:${self}`,
      otherId: other,
      otherName: name.get(other) ?? "",
      otherAvatar: avatar.get(other) ?? null,
      otherPhoto: photo.get(other) ?? null,
      otherIsExternal: externalIds.has(other),
      withMe: other === currentUserId,
    });

  for (const b of space.bonds) {
    if (!memberIds.has(b.user_a) || !memberIds.has(b.user_b)) continue;
    const names = [
      ...(b.name_by_a ? [calls(name.get(b.user_a) ?? "", b.name_by_a)] : []),
      ...(b.name_by_b ? [calls(name.get(b.user_b) ?? "", b.name_by_b)] : []),
    ];
    const id = `m-${b.user_a}-${b.user_b}`;
    push(b.user_a, b.user_b, { label: b.label, types: b.types, names }, id);
    push(b.user_b, b.user_a, { label: b.label, types: b.types, names }, id);
  }
  for (const e of space.externals) {
    for (const b of e.bonds) {
      if (!memberIds.has(b.user_id)) continue;
      const names = b.name ? [calls(name.get(b.user_id) ?? "", b.name)] : [];
      const id = `e-${e.id}-${b.user_id}`;
      push(b.user_id, e.id, { label: null, types: b.types, names }, id);
      push(e.id, b.user_id, { label: null, types: b.types, names }, id);
    }
  }
  // Bonds with the signed-in person first, then members before external people.
  for (const list of rows.values()) {
    list.sort((a, b) => Number(b.withMe) - Number(a.withMe) || Number(a.otherIsExternal) - Number(b.otherIsExternal));
  }
  return rows;
}
