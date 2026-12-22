import { ArrowRight, Fence, Handshake, House, MessagesSquare, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

/** Category colors, as a quiet nod to what the app holds. */
const TILES = [
  { icon: Handshake, className: "bg-sky-100 text-sky-700 -rotate-6" },
  { icon: MessagesSquare, className: "bg-amber-100 text-amber-700 rotate-3" },
  { icon: ShieldAlert, className: "bg-rose-100 text-rose-700 -rotate-3" },
  { icon: Fence, className: "bg-violet-100 text-violet-700 rotate-6" },
];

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
            {TILES.map(({ icon: Icon, className }, i) => (
              <span
                key={i}
                className={cn("flex size-12 items-center justify-center rounded-2xl shadow-sm sm:size-14", className)}
              >
                <Icon className="size-5 sm:size-6" />
              </span>
            ))}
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
