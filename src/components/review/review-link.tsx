import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

/** Card on the space page that opens the AI review. */
export function ReviewLink({
  lang,
  spaceId,
  copy,
  className,
}: {
  lang: Locale;
  spaceId: string;
  copy: Dictionary["review"];
  className?: string;
}) {
  return (
    <Link
      href={`/${lang}/spaces/${spaceId}/review`}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-sm transition outline-none hover:-translate-y-0.5 hover:border-rb-orange-300 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rb-orange-100 text-rb-orange-700">
        <Sparkles className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{copy.title}</span>
        <span className="block text-xs text-muted-foreground">{copy.cardHint}</span>
      </span>
      <ArrowRight
        className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden
      />
    </Link>
  );
}
