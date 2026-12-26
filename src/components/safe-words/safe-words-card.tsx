import { ArrowRight, OctagonPause, Plus } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { RAINBOW } from "@/lib/rainbow";
import type { SafeWord } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Words shown on the card; the rest live on their page. */
const PREVIEW = 3;

type Props = { lang: Locale; spaceId: string; safeWords: SafeWord[]; copy: Dictionary["safeWords"] };

/**
 * Safe words of the space, next to the four categories. The whole card opens
 * their page (stretched link); words and "add" sit above it.
 */
export function SafeWordsCard({ lang, spaceId, safeWords, copy }: Props) {
  const href = `/${lang}/spaces/${spaceId}/safe-words`;
  const total = safeWords.length;
  const preview = safeWords.slice(0, PREVIEW);
  const hue = RAINBOW.teal;

  return (
    <article
      data-tour="spaceSafeWords"
      className={cn(
        "group relative flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm transition md:col-span-2",
        "hover:-translate-y-0.5 hover:shadow-md has-[.stretched-link:focus-visible]:ring-3 has-[.stretched-link:focus-visible]:ring-ring/50",
        hue.hover,
      )}
    >
      <header className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", hue.chip)}>
          <OctagonPause className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-medium">
            {copy.title} <span className="text-muted-foreground">· {total}</span>
          </h3>
          <p className="text-xs text-muted-foreground">{copy.cardHint}</p>
        </div>
      </header>

      {preview.length > 0 ? (
        <ul className="relative z-10 grid gap-0.5 sm:grid-cols-2 lg:grid-cols-3">
          {preview.map((w) => (
            <li key={w.id} className="min-w-0">
              <Link
                href={`${href}#safe-word-${w.id}`}
                className="-mx-1.5 flex flex-col rounded-lg px-1.5 py-1 text-sm transition hover:bg-muted"
              >
                <span className="flex items-center gap-2 font-medium">
                  <span className={cn("size-1.5 shrink-0 rounded-full", hue.dot)} aria-hidden />
                  <span className="truncate">{w.word}</span>
                </span>
                <span className="line-clamp-1 pl-3.5 text-xs text-muted-foreground">{w.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Link
          href={`${href}#new-safe-word`}
          className="relative z-10 flex items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-2.5 text-sm text-muted-foreground transition outline-none hover:border-solid hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Plus className="size-4" aria-hidden />
          {copy.startHere}
          <span className="sr-only">: {copy.title}</span>
        </Link>
      )}

      <Link
        href={href}
        className="stretched-link mt-auto flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground outline-none transition group-hover:text-foreground after:absolute after:inset-0 after:rounded-2xl"
      >
        {total > PREVIEW ? copy.openAll.replace("{n}", String(total)) : copy.open}
        <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </article>
  );
}
