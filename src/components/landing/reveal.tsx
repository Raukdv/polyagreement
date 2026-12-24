"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Fades its content up when it scrolls into view. Content is visible by
 * default: only elements that start below the fold are hidden, and only after
 * hydration, so nothing stays hidden if JavaScript fails. With reduced motion
 * it does nothing (the CSS lives inside prefers-reduced-motion: no-preference).
 *
 * The effect can stop and start again without a remount: Next keeps a page
 * hidden in <Activity> after navigating away and shows it again on Back. So
 * the cleanup always puts the element back to its neutral, visible state, and
 * a run that decides not to animate clears any hidden state too.
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  /** Milliseconds, for staggering siblings. */
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.reveal === "shown") return;
    // Neutral state: no attribute, fully visible.
    const reset = () => {
      if (el.dataset.reveal === "hidden") delete el.dataset.reveal;
    };
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      el.getBoundingClientRect().top < window.innerHeight
    ) {
      reset();
      return;
    }

    el.dataset.reveal = "hidden";
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          el.dataset.reveal = "shown";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      reset();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn("reveal", className)}
      style={delay ? ({ "--motion-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
