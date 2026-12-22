import { ArrowRight, House } from "lucide-react";
import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

/** The four category tiles, as a quiet nod to what the app holds. */
const TILES = [
  { category: "base", tilt: "-rotate-6" },
  { category: "negotiable", tilt: "rotate-3" },
  { category: "non_negotiable", tilt: "-rotate-3" },
  { category: "boundary", tilt: "rotate-6" },
] as const;

/** Localized 404 page body, shared by the not-found boundaries. */
export function NotFoundView({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center px-4 py-4">
        <Brand href={`/${lang}`} name={dict.common.appName} />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="flex w-full max-w-lg flex-col items-center gap-6 text-center">
          <div className="flex gap-2" aria-hidden>
            {TILES.map(({ category, tilt }) => {
              const { icon: Icon, chip } = CATEGORY_META[category];
              return (
                <span
                  key={category}
                  className={cn("flex size-12 items-center justify-center rounded-2xl shadow-sm sm:size-14", chip, tilt)}
                >
                  <Icon className="size-5 sm:size-6" />
                </span>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
            <p className="font-mono text-xs font-medium tracking-widest text-muted-foreground uppercase">
              {dict.notFound.eyebrow}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{dict.notFound.title}</h1>
            <p className="text-pretty text-muted-foreground">{dict.notFound.description}</p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link href={`/${lang}/spaces`} className={cn(buttonVariants({ size: "lg" }), "h-10")}>
              {dict.notFound.spaces}
              <ArrowRight aria-hidden />
            </Link>
            <Link href={`/${lang}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10")}>
              <House aria-hidden />
              {dict.notFound.home}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
