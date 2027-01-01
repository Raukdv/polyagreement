import { ArrowLeft, LayoutTemplate } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApplyTemplateForm } from "@/components/templates/apply-template-form";
import { SectionTour } from "@/components/tours/tour-provider";
import { buttonVariants } from "@/components/ui/button";
import { suggestTemplates, templateGroupLabels, templateViews } from "@/content/templates";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, getSpace } from "@/lib/dal";
import { cn } from "@/lib/utils";

export default async function TemplatesPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/templates">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<TemplatesSkeleton />}>
        <TemplatesView lang={lang} dict={dict} params={params} />
        <SectionTour id="templates" steps={dict.tours.sections.templates} />
      </Suspense>
    </div>
  );
}

async function TemplatesView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, { userId }] = await Promise.all([getSpace(lang, spaceId), getSession()]);
  if (!userId) notFound();

  const t = dict.templates;
  // Only agreements of the categories the space uses; templates left empty go away.
  const templates = templateViews(lang)
    .map((tpl) => ({ ...tpl, items: tpl.items.filter((item) => space.categories.includes(item.category)) }))
    .filter((tpl) => tpl.items.length > 0);
  const suggested = suggestTemplates(space.kind, space.relationship_types).filter((id) =>
    templates.some((tpl) => tpl.id === id),
  );

  return (
    <>
      <Link
        href={`/${lang}/spaces/${space.id}`}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-blue-100 text-rb-blue-700">
          <LayoutTemplate className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      <ApplyTemplateForm
        lang={lang}
        spaceId={space.id}
        templates={templates}
        groups={templateGroupLabels(lang)}
        suggested={suggested}
        existingTitles={space.agreements.map((a) => a.title)}
        copy={{ templates: t, categories: dict.agreements.categories }}
      />
    </>
  );
}

function TemplatesSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="h-64 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
