"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const COLLAPSED = 3;

type Props = {
  /** Newest first. */
  items: { id: string; title: string; inReview?: boolean }[];
  /** Category view URL; each title links to its agreement there. */
  href: string;
  dot: string;
  /** "Ver {n} más" style label. */
  showMoreLabel: string;
  showLessLabel: string;
  /** Badge for agreements with an open negotiation. */
  inReviewLabel: string;
};

/** Agreement titles on a category card; expands from 4 items on. */
export function CategoryPreviewList({ items, href, dot, showMoreLabel, showLessLabel, inReviewLabel }: Props) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const hidden = items.length - COLLAPSED;
  const visible = expanded ? items : items.slice(0, COLLAPSED);

  return (
    <div className="flex flex-col gap-1.5">
      <ul
        id={listId}
        className={cn(
          "relative z-10 flex flex-col gap-0.5",
          expanded && "-mr-2 max-h-56 overflow-y-auto overscroll-contain pr-2",
        )}
      >
        {visible.map((item) => (
          <li key={item.id}>
            <Link
              href={`${href}#agreement-${item.id}`}
              className="-mx-1.5 flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm transition hover:bg-muted"
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", dot)} aria-hidden />
              <span className="truncate">{item.title}</span>
              {item.inReview && (
                <span className="shrink-0 rounded-full bg-rb-yellow-100 px-1.5 py-px text-[0.7rem] font-medium text-rb-yellow-800">
                  {inReviewLabel}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      {hidden > 0 && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((v) => !v)}
          className="relative z-10 flex w-fit items-center gap-1 rounded-md text-xs font-medium text-muted-foreground transition outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {expanded ? showLessLabel : showMoreLabel.replace("{n}", String(hidden))}
          <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} aria-hidden />
        </button>
      )}
    </div>
  );
}
