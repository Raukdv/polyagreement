import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, PenLine, RefreshCw, UsersRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { HeroMap } from "@/components/landing/hero-map";
import { ParallaxBackdrop } from "@/components/landing/parallax-backdrop";
import { Reveal } from "@/components/landing/reveal";
import { PublicHeader } from "@/components/public-header";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
import { RAINBOW, type RainbowHue } from "@/lib/rainbow";
import { AGREEMENT_CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One hue and icon per step; the four category hues stay for the categories. */
const STEPS: { icon: LucideIcon; hue: RainbowHue }[] = [
  { icon: UsersRound, hue: "teal" },
  { icon: PenLine, hue: "orange" },
  { icon: RefreshCw, hue: "green" },
];

function rise(ms: number): CSSProperties {
  return { "--motion-delay": `${ms}ms` } as CSSProperties;
}

export default async function LandingPage() {
  const { lang, dict } = await getI18n();
  const copy = dict.landing;
  const bondLabels = dict.bonds.labels;

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-x-clip">
      <ParallaxBackdrop />
      <PublicHeader lang={lang} dict={dict} />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-20 px-4 pt-8 pb-20 sm:gap-28 sm:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5">
            <span className="motion-rise w-fit rounded-full bg-rainbow-soft px-3 py-1 font-mono text-xs tracking-wide text-foreground uppercase ring-1 ring-black/5">
              {copy.eyebrow}
            </span>
            <h1
              className="motion-rise max-w-2xl text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl"
              style={rise(80)}
            >
              {copy.title}
            </h1>
            <p className="motion-rise max-w-xl text-base text-pretty text-muted-foreground sm:text-lg" style={rise(160)}>
              {copy.subtitle}
            </p>
            <div className="motion-rise flex flex-col gap-2 sm:flex-row" style={rise(240)}>
              <Link href={`/${lang}/signup`} className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                {copy.ctaPrimary}
              </Link>
              <Link href={`/${lang}/login`} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5")}>
                {copy.ctaSecondary}
              </Link>
            </div>
            <Link
              href={`/${lang}/guide`}
              className="motion-rise w-fit py-0.5 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              style={rise(320)}
            >
              {copy.guideLink}
            </Link>
          </div>

          <div className="motion-rise" style={rise(200)}>
            <HeroMap
              caption={copy.mapCaption}
              ariaLabel={copy.mapLabel}
              noAccount={copy.mapNoAccount}
              groups={dict.bonds.groups}
              labels={{
                partner: bondLabels.partner,
                romantic: bondLabels.romantic,
                metamor: bondLabels.metamor,
                siblings: bondLabels.siblings,
                businessPartners: bondLabels.business_partners,
                friends: bondLabels.friends,
              }}
            />
          </div>
        </section>

        <section aria-labelledby="landing-how" className="flex flex-col gap-6">
          <SectionHeading id="landing-how" eyebrow={copy.howEyebrow} title={copy.howTitle} />
          <ol className="grid gap-3 md:grid-cols-3">
            {copy.steps.map((step, index) => {
              const { icon: Icon, hue } = STEPS[index];
              const tone = RAINBOW[hue];
              return (
                <li key={step.title}>
                  <Reveal delay={index * 120} className="h-full">
                    <div className="flex h-full flex-col gap-3 rounded-2xl border bg-card/90 p-5 shadow-sm">
                      <div className="flex items-center gap-3">
                        <span className={cn("flex size-10 items-center justify-center rounded-xl", tone.chip)}>
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <span className={cn("font-mono text-sm", tone.ink)}>0{index + 1}</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <h3 className="font-medium">{step.title}</h3>
                        <p className="text-sm text-pretty text-muted-foreground">{step.text}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="landing-categories" className="flex flex-col gap-6">
          <SectionHeading id="landing-categories" eyebrow={copy.categoriesEyebrow} title={copy.categoriesTitle}>
            {copy.categoriesIntro}
          </SectionHeading>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {AGREEMENT_CATEGORIES.map((category, index) => {
              const meta = CATEGORY_META[category];
              const Icon = meta.icon;
              const label = dict.agreements.categories[category];
              return (
                <Reveal key={category} delay={index * 100} className="h-full">
                  <Link
                    href={`/${lang}/guide#guide-${category}`}
                    className={cn(
                      "group flex h-full flex-col gap-3 rounded-2xl border border-l-4 bg-card p-4 shadow-sm transition outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:hover:-translate-y-0.5",
                      meta.accent,
                      meta.hover,
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={cn("flex size-9 items-center justify-center rounded-xl", meta.chip)}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <ArrowUpRight
                        className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"
                        aria-hidden
                      />
                    </div>
                    <div>
                      <h3 className="font-medium">{label.label}</h3>
                      <p className="text-sm text-muted-foreground">{label.hint}</p>
                    </div>
                    <p className={cn("mt-auto rounded-lg px-3 py-2 text-sm", meta.surface)}>
                      <span className={cn("block font-mono text-xs tracking-wide uppercase", meta.ink)}>
                        {copy.exampleLabel} · {copy.exampleContexts[category]}
                      </span>
                      {copy.examples[category]}
                    </p>
                  </Link>
                </Reveal>
              );
            })}
          </div>
          <Link
            href={`/${lang}/guide#agreements`}
            className="w-fit py-0.5 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {copy.categoriesMore}
          </Link>
        </section>

        <Reveal>
          <section
            aria-labelledby="landing-cta"
            className="relative isolate overflow-hidden rounded-3xl border bg-card px-6 py-10 text-center shadow-sm sm:py-14"
          >
            <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-rainbow" />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 left-1/2 -z-10 h-56 w-[36rem] -translate-x-1/2 rounded-full bg-rainbow-soft opacity-50 blur-3xl"
            />
            <h2 id="landing-cta" className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              {copy.ctaTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-pretty text-muted-foreground">{copy.ctaText}</p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <Link href={`/${lang}/signup`} className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                {copy.ctaPrimary}
              </Link>
              <Link href={`/${lang}/guide`} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5")}>
                {copy.ctaGuide}
              </Link>
            </div>
          </section>
        </Reveal>
      </main>
    </div>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <Reveal className="flex max-w-2xl flex-col gap-2">
      <span className="font-mono text-xs tracking-wide text-muted-foreground uppercase">{eyebrow}</span>
      <h2 id={id} className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {title}
      </h2>
      {children && <p className="text-pretty text-muted-foreground">{children}</p>}
    </Reveal>
  );
}
