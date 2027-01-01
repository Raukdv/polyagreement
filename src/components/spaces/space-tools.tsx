import {
  ClipboardList,
  Compass,
  History,
  LayoutTemplate,
  Network,
  Sparkles,
  StickyNote,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { AgreementCategory } from "@/lib/types";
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
  /** Full row with its description shown (the check-in), and an optional status chip. */
  wide?: boolean;
  status?: { label: string; tone: string };
  /** Shown only while the space uses this category. */
  needs?: AgreementCategory;
};

/**
 * Compact links to the space tools: the check-in as a full row on top, then
 * negotiated, notes, values, map, links, AI review and templates. Each one's description is the tooltip and is read
 * by screen readers; the tour explains them on first visit. Negotiated needs
 * Negotiables and values needs Principles: without them they don't show.
 */
export function SpaceTools({
  lang,
  spaceId,
  negotiatedCount,
  notesCount,
  linksCount,
  categories,
  round,
  dict,
}: {
  lang: Locale;
  spaceId: string;
  negotiatedCount: number;
  notesCount: number;
  linksCount: number;
  categories: AgreementCategory[];
  /** Open check-in: how many agreements the viewer still has to answer. */
  round: { left: number } | null;
  dict: Dictionary;
}) {
  const tools: Tool[] = [
    {
      path: "round",
      icon: ClipboardList,
      chip: "bg-rb-teal-100 text-rb-teal-800",
      hover: "hover:border-rb-teal-300",
      title: dict.round.title,
      hint: dict.round.cardHint,
      wide: true,
      status: round
        ? round.left > 0
          ? {
              label: round.left === 1 ? dict.round.bannerLeftOne : dict.round.bannerLeft.replace("{count}", String(round.left)),
              tone: "bg-rb-orange-100 text-rb-orange-800",
            }
          : { label: dict.round.bannerDone, tone: "bg-rb-teal-100 text-rb-teal-800" }
        : undefined,
    },
    {
      path: "negotiated",
      icon: History,
      chip: "bg-rb-green-100 text-rb-green-800",
      hover: "hover:border-rb-green-300",
      title: dict.negotiated.title,
      hint: dict.negotiated.hint,
      count: negotiatedCount,
      needs: "negotiable",
    },
    {
      path: "notes",
      icon: StickyNote,
      chip: "bg-rb-yellow-100 text-rb-yellow-800",
      hover: "hover:border-rb-yellow-300",
      title: dict.spaceNotes.title,
      hint: dict.spaceNotes.cardHint,
      count: notesCount,
    },
    {
      path: "values",
      icon: Compass,
      chip: "bg-rb-teal-100 text-rb-teal-700",
      hover: "hover:border-rb-teal-300",
      title: dict.values.title,
      hint: dict.values.cardHint,
      needs: "base",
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
      {tools.filter((tool) => !tool.needs || categories.includes(tool.needs)).map((tool) => {
        const Icon = tool.icon;
        return (
          <li key={tool.path} className={cn("flex", tool.wide && "col-span-2 sm:col-span-3")}>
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
                {tool.wide ? (
                  <span className="block text-xs font-normal text-muted-foreground">{tool.hint}</span>
                ) : (
                  <span className="sr-only">: {tool.hint}</span>
                )}
              </span>
              {tool.status && (
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", tool.status.tone)}>
                  {tool.status.label}
                </span>
              )}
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
