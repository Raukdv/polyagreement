import { ArrowRight, Waypoints } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

/** Card on the space page that opens the links between agreements. */
export function LinksLink({
  lang,
  spaceId,
  count,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  count: number;
  copy: Dictionary["links"];
}) {
  return (
    <Link
      href={`/${lang}/spaces/${spaceId}/links`}
      className="group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-sm transition outline-none hover:-translate-y-0.5 hover:border-rb-teal-300 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rb-teal-100 text-rb-teal-700">
        <Waypoints className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{copy.title}</span>
        <span className="block text-xs text-muted-foreground">
          {count === 0 ? copy.cardHint : count === 1 ? copy.countOne : copy.count.replace("{count}", String(count))}
        </span>
      </span>
      <ArrowRight
        className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden
      />
    </Link>
  );
}
