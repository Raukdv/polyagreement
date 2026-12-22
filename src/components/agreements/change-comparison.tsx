import { TextDiff } from "@/components/agreements/text-diff";
import { cn } from "@/lib/utils";

type Version = { title: string; description: string | null };

type Props = {
  before: Version;
  after: Version;
  labels: { before: string; after: string; noDetails: string };
  className?: string;
};

/** Agreement before and after a change, side by side (stacked on mobile). */
export function ChangeComparison({ before, after, labels, className }: Props) {
  return (
    <div className={cn("grid gap-2 sm:grid-cols-2", className)}>
      {(["before", "after"] as const).map((side) => {
        const own = side === "before" ? before : after;
        return (
          <div key={side} className="min-w-0 rounded-xl border bg-background/70 p-3">
            <p className="mb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {side === "before" ? labels.before : labels.after}
            </p>
            <p className="text-sm font-medium">
              <TextDiff before={before.title} after={after.title} side={side} />
            </p>
            {before.description || after.description ? (
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                <TextDiff before={before.description ?? ""} after={after.description ?? ""} side={side} />
              </p>
            ) : null}
            {!own.description && (before.description || after.description) ? (
              <p className="mt-1 text-xs text-muted-foreground italic">{labels.noDetails}</p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
