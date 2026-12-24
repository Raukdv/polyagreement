import { ArrowUp, Briefcase, ChevronDown, ExternalLink, HeartHandshake, Info, MessageCircleHeart, ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { PublicHeader } from "@/components/public-header";
import { buttonVariants } from "@/components/ui/button";
import {
  GUIDE_SOURCES,
  SOURCE_NUMBER,
  getGuide,
  type GuideCard,
  type GuideContent,
  type GuideSection,
  type GuideSectionId,
} from "@/content/guide";
import { getI18n } from "@/i18n/server";
import { RAINBOW, type RainbowHue } from "@/lib/rainbow";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, dict } = await getI18n();
  const guide = getGuide(lang);
  return { title: `${guide.metaTitle} · ${dict.common.appName}`, description: guide.intro };
}

const SECTION_STYLE: Record<GuideSectionId, { icon: typeof ScrollText; hue: RainbowHue }> = {
  agreements: { icon: ScrollText, hue: "teal" },
  enm: { icon: HeartHandshake, hue: "violet" },
  professional: { icon: Briefcase, hue: "orange" },
  communication: { icon: MessageCircleHeart, hue: "green" },
};

/** Public guide: basics of agreements, ethical non-monogamy, professional agreements and communication. */
export default async function GuidePage() {
  const { lang, dict } = await getI18n();
  const guide = getGuide(lang);

  return (
    <>
      <PublicHeader lang={lang} dict={dict} />
      <main id="top" className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 pt-6 pb-16 sm:pt-10">
        <header className="flex flex-col gap-4">
          <span className="w-fit rounded-full bg-rainbow-soft px-3 py-1 font-mono text-xs tracking-wide uppercase ring-1 ring-black/5">
            {guide.eyebrow}
          </span>
          <h1 className="max-w-3xl text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
            {guide.title}
          </h1>
          <p className="max-w-2xl text-base text-pretty text-muted-foreground">{guide.intro}</p>
          <nav aria-label={guide.tocLabel} className="flex flex-wrap gap-2 pt-1">
            {guide.sections.map((section) => {
              const style = SECTION_STYLE[section.id];
              const Icon = style.icon;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm shadow-xs transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    RAINBOW[style.hue].hover,
                  )}
                >
                  <Icon className={cn("size-4", RAINBOW[style.hue].ink)} aria-hidden />
                  {section.title}
                </a>
              );
            })}
          </nav>
        </header>

        {guide.sections.map((section) => (
          <Section key={section.id} section={section} guide={guide} />
        ))}

        <aside className="flex gap-3 rounded-2xl border bg-muted/40 p-4 text-sm" aria-labelledby="guide-disclaimer">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div>
            <h2 id="guide-disclaimer" className="font-medium">
              {guide.disclaimerTitle}
            </h2>
            <p className="mt-1 text-muted-foreground">{guide.disclaimer}</p>
          </div>
        </aside>

        <section aria-labelledby="guide-sources" className="flex flex-col gap-3">
          <h2 id="guide-sources" className="text-xl font-semibold tracking-tight">
            {guide.sourcesTitle}
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">{guide.sourcesIntro}</p>
          <ol className="flex flex-col gap-2 text-sm">
            {GUIDE_SOURCES.map((source, index) => (
              <li key={source.key} id={`source-${index + 1}`} className="flex scroll-mt-24 gap-2">
                <span className="w-6 shrink-0 text-right font-mono text-xs leading-5 text-muted-foreground">
                  {index + 1}.
                </span>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-words underline-offset-2 hover:underline focus-visible:underline"
                >
                  {source.label}
                  <ExternalLink className="ml-1 inline size-3 text-muted-foreground" aria-hidden />
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">{guide.ctaTitle}</h2>
            <p className="text-sm text-muted-foreground">{guide.ctaText}</p>
          </div>
          {/* Signed-out people are sent to the login page by the proxy. */}
          <Link href={`/${lang}/spaces`} className={cn(buttonVariants({ size: "lg" }), "shrink-0")}>
            {guide.ctaButton}
          </Link>
        </section>
      </main>
    </>
  );
}

function Section({ section, guide }: { section: GuideSection; guide: GuideContent }) {
  const style = SECTION_STYLE[section.id];
  const Icon = style.icon;
  const headingId = `${section.id}-title`;

  return (
    <section id={section.id} aria-labelledby={headingId} className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", RAINBOW[style.hue].chip)}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id={headingId} className="text-2xl font-semibold tracking-tight">
            {section.title}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-pretty text-muted-foreground">{section.intro}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {section.cards.map((card) => (
          <Card key={card.title} card={card} guide={guide} />
        ))}
      </div>
      <a
        href="#top"
        className="inline-flex w-fit items-center gap-1 py-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
      >
        <ArrowUp className="size-3" aria-hidden />
        {guide.backToTop}
      </a>
    </section>
  );
}

function Card({ card, guide }: { card: GuideCard; guide: GuideContent }) {
  const meta = card.category ? CATEGORY_META[card.category] : null;
  const CategoryIcon = meta?.icon;

  return (
    <article
      id={card.category ? `guide-${card.category}` : undefined}
      className={cn("flex scroll-mt-20 flex-col gap-2 rounded-2xl border bg-card p-4 shadow-sm", meta && ["border-l-4", meta.accent])}
    >
      <h3 className="flex items-center gap-2 font-medium">
        {meta && CategoryIcon && (
          <span className={cn("flex size-6 items-center justify-center rounded-lg", meta.chip)}>
            <CategoryIcon className="size-3.5" aria-hidden />
          </span>
        )}
        {card.title}
      </h3>
      <p className="text-sm text-pretty">{card.summary}</p>
      {card.example && (
        <p className={cn("rounded-lg px-3 py-2 text-sm", meta ? meta.surface : "bg-muted/60")}>
          <span className="font-medium">{guide.exampleLabel}:</span> {card.example}
        </p>
      )}
      {card.more && card.more.length > 0 && (
        <details className="group">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md py-0.5 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            {guide.readMore}
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted-foreground marker:text-muted-foreground/60">
            {card.more.map((item) => (
              <li key={item} className="text-pretty">
                {item}
              </li>
            ))}
          </ul>
        </details>
      )}
      {card.sources && card.sources.length > 0 && (
        <p className="mt-auto pt-1 text-xs text-muted-foreground">
          {guide.sourcesLabel}:{" "}
          {card.sources.map((key, i) => {
            const n = SOURCE_NUMBER[key];
            return (
              <span key={key}>
                {i > 0 && " "}
                <a
                  href={`#source-${n}`}
                  className="rounded font-mono underline-offset-2 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  [{n}]
                </a>
              </span>
            );
          })}
        </p>
      )}
    </article>
  );
}
