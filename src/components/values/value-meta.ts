import { CircleCheck, CircleDot, CircleX, type LucideIcon } from "lucide-react";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { AgreementValueTag, SpaceValueTag, Stance } from "@/lib/types";

/** Colour and icon of each stance (full class names, for Tailwind). */
export const STANCE_META: Record<Stance, { icon: LucideIcon; chip: string; ink: string; active: string }> = {
  share: {
    icon: CircleCheck,
    chip: "bg-rb-green-100 text-rb-green-800",
    ink: "text-rb-green-700",
    active: "border-rb-green-300 bg-rb-green-100 text-rb-green-800",
  },
  nuance: {
    icon: CircleDot,
    chip: "bg-rb-yellow-100 text-rb-yellow-800",
    ink: "text-rb-yellow-700",
    active: "border-rb-yellow-300 bg-rb-yellow-100 text-rb-yellow-800",
  },
  disagree: {
    icon: CircleX,
    chip: "bg-rb-red-100 text-rb-red-800",
    ink: "text-rb-red-700",
    active: "border-rb-red-300 bg-rb-red-100 text-rb-red-800",
  },
};

/** Visible label of a value on a principle (catalog translation or custom label). */
export function valueLabel(
  tag: Pick<AgreementValueTag, "catalog_key" | "custom_tag_id">,
  custom: SpaceValueTag[],
  copy: Dictionary["values"],
): string {
  if (tag.catalog_key) return copy.catalogLabels[tag.catalog_key];
  return custom.find((t) => t.id === tag.custom_tag_id)?.label ?? "";
}
