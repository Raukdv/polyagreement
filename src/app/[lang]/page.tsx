import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { PublicHeader } from "@/components/public-header";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
import { AGREEMENT_CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function LandingPage() {
  const { lang, dict } = await getI18n();

  return (
    <>
      <PublicHeader lang={lang} dict={dict} />
      <main className="relative isolate mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pt-8 pb-16 sm:pt-16">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-4 top-0 -z-10 h-72 rounded-full bg-rainbow-soft opacity-50 blur-3xl"
        />
        <section className="flex flex-col gap-5">
          <span className="w-fit rounded-full bg-rainbow-soft px-3 py-1 font-mono text-xs tracking-wide text-foreground uppercase ring-1 ring-black/5">
            {dict.landing.eyebrow}
          </span>
          <h1 className="max-w-2xl text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
            {dict.landing.title}
          </h1>
          <p className="max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
            {dict.landing.subtitle}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href={`/${lang}/signup`} className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
              {dict.landing.ctaPrimary}
            </Link>
            <Link
              href={`/${lang}/login`}
              className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5")}
            >
              {dict.landing.ctaSecondary}
            </Link>
          </div>
          <Link
            href={`/${lang}/guide`}
            className="w-fit text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {dict.landing.guideLink}
          </Link>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AGREEMENT_CATEGORIES.map((category) => {
            const meta = CATEGORY_META[category];
            const Icon = meta.icon;
            const copy = dict.agreements.categories[category];
            return (
              <div key={category} className={cn("flex flex-col gap-3 rounded-2xl border border-l-4 bg-card p-4 shadow-sm", meta.accent)}>
                <span className={cn("flex size-9 items-center justify-center rounded-xl", meta.chip)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <div>
                  <h2 className="font-medium">{copy.label}</h2>
                  <p className="text-sm text-muted-foreground">{copy.hint}</p>
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </>
  );
}
