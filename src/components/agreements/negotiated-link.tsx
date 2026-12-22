import { ArrowRight, History } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

/** Wide card on the space page that opens the "Negotiated" history. */
export function NegotiatedLink({
  lang,
  spaceId,
  count,
  copy,
  className,
}: {
  lang: Locale;
  spaceId: string;
  count: number;
  copy: Dictionary["negotiated"];
  className?: string;
}) {
  return (
    <Link
      href={`/${lang}/spaces/${spaceId}/negotiated`}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-sm transition outline-none hover:-translate-y-0.5 hover:border-rb-green-300 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rb-green-100 text-rb-green-800">
        <History className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">
          {copy.title} <span className="text-muted-foreground">· {count}</span>
        </span>
        <span className="block text-xs text-muted-foreground">{copy.hint}</span>
      </span>
      <ArrowRight
        className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden
      />
    </Link>
  );
}
