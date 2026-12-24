"use client";

import { ArrowRight, Info } from "lucide-react";
import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import type { AgreementCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  category: AgreementCategory;
  label: string;
  concept: string;
  example: string;
  infoLabel: string;
  exampleLabel: string;
  /** "More in the guide" link. */
  guide?: { href: string; label: string };
  className?: string;
};

/**
 * (i) button next to a category name: what the category means and one
 * example. A popover, not a tooltip, so it also opens with a tap on mobile.
 */
export function CategoryInfo({ category, label, concept, example, infoLabel, exampleLabel, guide, className }: Props) {
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${infoLabel}: ${label}`}
        title={infoLabel}
        className={cn(
          "relative z-10 inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted data-popup-open:text-foreground",
          className,
        )}
      >
        <Info className="size-4" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <PopoverTitle className="flex items-center gap-2">
          <span className={cn("flex size-6 items-center justify-center rounded-lg", meta.chip)}>
            <Icon className="size-3.5" aria-hidden />
          </span>
          {label}
        </PopoverTitle>
        <PopoverDescription className="mt-2">{concept}</PopoverDescription>
        <p className={cn("mt-2 rounded-lg px-2.5 py-1.5 text-xs", meta.surface)}>
          <span className="font-medium">{exampleLabel}:</span> “{example}”
        </p>
        {guide && (
          <Link
            href={guide.href}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-2 hover:underline"
          >
            {guide.label}
            <ArrowRight className="size-3" aria-hidden />
          </Link>
        )}
      </PopoverContent>
    </Popover>
  );
}
