import type { Dictionary } from "@/i18n/get-dictionary";
import type { RelationshipType } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Read-only chips with a space's relationship types. Renders nothing when there are none. */
export function RelationshipTypeTags({
  types,
  custom,
  copy,
  className,
}: {
  types: RelationshipType[];
  custom: string[];
  copy: Dictionary["spaces"]["relationshipTypes"];
  className?: string;
}) {
  if (types.length === 0 && custom.length === 0) return null;
  return (
    <ul aria-label={copy.label} className={cn("flex flex-wrap gap-1.5", className)}>
      {types.map((key) => (
        <li key={key} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
          {copy.labels[key]}
        </li>
      ))}
      {custom.map((label) => (
        <li key={label} className="rounded-full border border-primary/30 px-2 py-0.5 text-xs text-primary">
          {label}
        </li>
      ))}
    </ul>
  );
}
