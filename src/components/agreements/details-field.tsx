"use client";

import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import type { Dictionary } from "@/i18n/get-dictionary";
import { AGREEMENT_DETAILS_MAX, AI_DETAILS_LIMIT } from "@/lib/types";
import { cn } from "@/lib/utils";

/** From here on, also say how close the hard maximum is. */
const NEAR_MAX = AGREEMENT_DETAILS_MAX - 200;
/** From here on, say how much room is left before the AI limit. */
const NEAR_AI = AI_DETAILS_LIMIT - 100;

type Props = Omit<React.ComponentProps<typeof Textarea>, "maxLength" | "onInput"> & {
  copy: Dictionary["agreements"];
};

/**
 * Agreement details with a counter for the AI review: up to 500 characters
 * its fixes apply directly; past that it turns yellow, because fixing them
 * costs one more daily review ("Fix this agreement"). Hard limit: 4000.
 */
export function DetailsField({ copy, defaultValue, className, ...props }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [count, setCount] = useState(typeof defaultValue === "string" ? defaultValue.length : 0);
  const id = props.id ?? props.name;

  // A form reset (after creating an agreement) empties the field without an input event.
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onReset = () => setTimeout(() => setCount(ref.current?.value.length ?? 0));
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  const long = count > AI_DETAILS_LIMIT;
  const countId = `${id}-count`;

  return (
    <div className="flex flex-col gap-1">
      <Textarea
        ref={ref}
        maxLength={AGREEMENT_DETAILS_MAX}
        defaultValue={defaultValue}
        onInput={(event) => setCount(event.currentTarget.value.length)}
        aria-describedby={countId}
        className={cn(long && "border-rb-yellow-300 focus-visible:border-rb-yellow-400", className)}
        {...props}
      />
      <div
        id={countId}
        aria-live="polite"
        className={cn(
          "flex items-start justify-between gap-3 text-xs",
          long ? "rounded-lg bg-rb-yellow-100 px-2 py-1.5 text-rb-yellow-800" : "text-muted-foreground",
        )}
      >
        <span>
          {long
            ? copy.detailsAiExtra
            : count >= NEAR_AI
              ? copy.detailsAiHint.replace("{max}", String(AI_DETAILS_LIMIT))
              : null}
          {count >= NEAR_MAX && ` ${copy.detailsMaxNear.replace("{max}", String(AGREEMENT_DETAILS_MAX))}`}
        </span>
        <span className="shrink-0 tabular-nums">
          {copy.detailsCount
            .replace("{count}", String(count))
            .replace("{max}", String(long ? AGREEMENT_DETAILS_MAX : AI_DETAILS_LIMIT))}
        </span>
      </div>
    </div>
  );
}
