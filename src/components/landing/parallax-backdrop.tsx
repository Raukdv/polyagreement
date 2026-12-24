"use client";

import { useEffect, useRef } from "react";

/**
 * Soft rainbow blobs behind the landing page. Each layer moves at its own
 * speed while scrolling (--depth) and drifts slowly. One passive scroll
 * listener writes a single CSS variable per frame; nothing runs with
 * reduced motion.
 */
export function ParallaxBackdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      el.style.setProperty("--parallax", String(Math.min(window.scrollY, 2000)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="parallax-layer absolute inset-x-[-10%] -top-24 h-96 [--depth:0.12]">
        <div className="blob-drift size-full rounded-full bg-rainbow-soft opacity-50 blur-3xl" />
      </div>
      <div className="parallax-layer absolute top-40 -right-32 size-[26rem] [--depth:0.3]">
        <div className="blob-drift size-full rounded-full bg-rb-violet-200 opacity-45 blur-3xl [animation-delay:-6s]" />
      </div>
      <div className="parallax-layer absolute top-[46rem] -left-40 size-[28rem] [--depth:0.2]">
        <div className="blob-drift size-full rounded-full bg-rb-teal-100 opacity-70 blur-3xl [animation-delay:-11s]" />
      </div>
      <div className="parallax-layer absolute top-[80rem] -right-24 size-[24rem] [--depth:0.16]">
        <div className="blob-drift size-full rounded-full bg-rb-yellow-100 opacity-70 blur-3xl [animation-delay:-3s]" />
      </div>
    </div>
  );
}
