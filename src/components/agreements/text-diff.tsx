import { diffWords } from "@/lib/diff";
import { cn } from "@/lib/utils";

type Props = {
  before: string;
  after: string;
  /** "before" shows what was removed; "after" what was added; "both" shows both inline. */
  side: "before" | "after" | "both";
  className?: string;
};

/** A word diff: unchanged words plain, changes highlighted. */
export function TextDiff({ before, after, side, className }: Props) {
  const parts = diffWords(before, after);
  return (
    <span className={cn("whitespace-pre-line break-words", className)}>
      {parts.map((part, index) => {
        if (part.kind === "same") return <span key={index}>{part.text}</span>;
        if (side !== "after" && part.kind === "removed") {
          return (
            <del
              key={index}
              className={cn(
                "rounded-sm bg-rb-red-100 text-rb-red-800 decoration-rb-red-600/60",
                // Inline view: a gap so "esta" + "está" do not read as one word.
                side === "both" && "me-1",
              )}
            >
              {part.text}
            </del>
          );
        }
        if (side !== "before" && part.kind === "added") {
          return (
            <ins key={index} className="rounded-sm bg-rb-green-100 text-rb-green-800 no-underline">
              {part.text}
            </ins>
          );
        }
        return null;
      })}
    </span>
  );
}
