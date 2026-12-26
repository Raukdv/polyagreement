import { Compass, History, LayoutTemplate, Network, Sparkles, Waypoints, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

type Tool = {
  path: string;
  icon: LucideIcon;
  /** Icon chip and hover border, from the rainbow palette. */
  chip: string;
  hover: string;
  title: string;
  hint: string;
  count?: number;
};

/**
 * Compact links to the space tools (negotiated, values, map, links, AI
 * review, templates). Each one's description is the tooltip and is read
 * by screen readers; the tour explains them on first visit.
 */
export function SpaceTools({
  lang,
  spaceId,
  negotiatedCount,
  linksCount,
  dict,
}: {
  lang: Locale;
  spaceId: string;
  negotiatedCount: number;
  linksCount: number;
  dict: Dictionary;
}) {
  const tools: Tool[] = [
    {
      path: "negotiated",
      icon: History,
      chip: "bg-rb-green-100 text-rb-green-800",
      hover: "hover:border-rb-green-300",
      title: dict.negotiated.title,
      hint: dict.negotiated.hint,
      count: negotiatedCount,
    },
    {
      path: "values",
      icon: Compass,
      chip: "bg-rb-teal-100 text-rb-teal-700",
      hover: "hover:border-rb-teal-300",
      title: dict.values.title,
      hint: dict.values.cardHint,
    },
    {
      path: "map",
      icon: Network,
      chip: "bg-rb-violet-100 text-rb-violet-700",
      hover: "hover:border-rb-violet-300",
      title: dict.map.title,
      hint: dict.map.cardHint,
    },
    {
      path: "links",
      icon: Waypoints,
      chip: "bg-rb-teal-100 text-rb-teal-700",
      hover: "hover:border-rb-teal-300",
      title: dict.links.title,
      hint: dict.links.cardHint,
      count: linksCount,
    },
    {
      path: "review",
      icon: Sparkles,
      chip: "bg-rb-orange-100 text-rb-orange-700",
      hover: "hover:border-rb-orange-300",
      title: dict.review.title,
      hint: dict.review.cardHint,
    },
    {
      path: "templates",
      icon: LayoutTemplate,
      chip: "bg-rb-blue-100 text-rb-blue-700",
      hover: "hover:border-rb-blue-300",
      title: dict.templates.title,
      hint: dict.templates.cardHint,
    },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {tools.map((tool) => {
        const Icon = tool.icon;
        return (
          <li key={tool.path} className="flex">
            <Link
              href={`/${lang}/spaces/${spaceId}/${tool.path}`}
              title={tool.hint}
              className={cn(
                "group flex w-full items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 shadow-sm transition outline-none hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
                tool.hover,
              )}
            >
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tool.chip)}>
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-sm leading-snug font-medium">
                {tool.title}
                <span className="sr-only">: {tool.hint}</span>
              </span>
              {tool.count !== undefined && tool.count > 0 && (
                <span className="shrink-0 rounded-full bg-muted px-1.5 py-px text-xs text-muted-foreground tabular-nums">
                  {tool.count}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
