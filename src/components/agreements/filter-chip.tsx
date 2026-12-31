"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Filters a chip replaces; the rest of the URL (the search) is kept. */
const CHIP_PARAMS = ["value", "external", "focus"];

/**
 * A filter chip of a category page (?value= or ?external=). It keeps what the
 * category search put in the URL, so choosing a chip does not clear the search.
 */
export function FilterChip({
  base,
  param,
  value,
  active,
  children,
}: {
  /** The category page path, without a query. */
  base: string;
  param: "value" | "external";
  /** null for "All". */
  value: string | null;
  active: boolean;
  children: ReactNode;
}) {
  const params = useSearchParams();
  const next = new URLSearchParams(params);
  for (const name of CHIP_PARAMS) next.delete(name);
  if (value) next.set(param, value);
  const query = next.toString();

  return (
    <Link
      href={query ? `${base}?${query}` : base}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition",
        active
          ? "border-transparent bg-rb-blue-100 font-medium text-rb-blue-800"
          : "bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
