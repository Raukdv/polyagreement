import { ArrowLeft, FolderPlus } from "lucide-react";
import Link from "next/link";
import { NewSpaceWizard } from "@/components/spaces/create-space-form";
import { buttonVariants } from "@/components/ui/button";
import { templateGroupLabels, templateViews } from "@/content/templates";
import { getI18n } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function NewSpacePage() {
  const { lang, dict } = await getI18n();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link
        href={`/${lang}/spaces`}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        {dict.spaces.title}
      </Link>

      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rainbow-icon text-neutral-950 ring-1 ring-black/5">
          <FolderPlus className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{dict.spaces.createTitle}</h1>
          <p className="text-sm text-muted-foreground">{dict.spaces.wizard.subtitle}</p>
        </div>
      </header>

      <div data-tour="wizardForm" className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <NewSpaceWizard
          lang={lang}
          copy={dict.spaces}
          common={dict.common}
          templates={templateViews(lang)}
          templateGroups={templateGroupLabels(lang)}
          templateCopy={{ templates: dict.templates, categories: dict.agreements.categories }}
        />
      </div>
      <SectionTour id="spaceNew" steps={dict.tours.sections.spaceNew} />
    </div>
  );
}
