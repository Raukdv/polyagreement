import { diffWords } from "@/lib/diff";
import { cn } from "@/lib/utils";

type Props = {
  before: string;
  after: string;
  /** "before" shows what was removed; "after" shows what was added. */
  side: "before" | "after";
  className?: string;
};

/** One side of a word diff: unchanged words plain, changes highlighted. */
export function TextDiff({ before, after, side, className }: Props) {
  const parts = diffWords(before, after);
  return (
    <span className={cn("whitespace-pre-line break-words", className)}>
      {parts.map((part, index) => {
        if (part.kind === "same") return <span key={index}>{part.text}</span>;
        if (side === "before" && part.kind === "removed") {
          return (
            <del key={index} className="rounded-sm bg-rb-red-100 text-rb-red-800 decoration-rb-red-600/60">
              {part.text}
            </del>
          );
        }
        if (side === "after" && part.kind === "added") {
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
