"use client";

import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import type { Dictionary } from "@/i18n/get-dictionary";
import { AGREEMENT_NEEDS_MAX } from "@/lib/types";

type Props = Omit<React.ComponentProps<typeof Textarea>, "maxLength" | "onInput" | "name"> & {
  copy: Dictionary["agreements"];
};

/** "What I need and how" (not on principles), with a character counter. */
export function NeedsField({ copy, defaultValue, ...props }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [count, setCount] = useState(typeof defaultValue === "string" ? defaultValue.length : 0);
  const countId = `${props.id ?? "needs"}-count`;

  // A form reset (after creating an agreement) empties the field without an input event.
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onReset = () => setTimeout(() => setCount(ref.current?.value.length ?? 0));
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  return (
    <div className="flex flex-col gap-1">
      <Textarea
        ref={ref}
        name="needs"
        maxLength={AGREEMENT_NEEDS_MAX}
        defaultValue={defaultValue}
        onInput={(event) => setCount(event.currentTarget.value.length)}
        aria-describedby={countId}
        placeholder={copy.needsPlaceholder}
        {...props}
      />
      <p id={countId} aria-live="polite" className="self-end text-xs text-muted-foreground tabular-nums">
        {copy.detailsCount.replace("{count}", String(count)).replace("{max}", String(AGREEMENT_NEEDS_MAX))}
      </p>
    </div>
  );
}
