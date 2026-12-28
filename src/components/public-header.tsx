import { BookOpen } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

export function PublicHeader({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4">
      <Brand href={`/${lang}`} name={dict.common.appName} />
      <div className="flex items-center gap-2">
        <GuideLink lang={lang} label={dict.common.guide} />
        <LanguageSwitcher lang={lang} label={dict.common.language} />
        <ThemeToggle copy={dict.common.theme} />
      </div>
    </header>
  );
}

/** Link to the public guide (also used in the signed-in header). */
export function GuideLink({ lang, label }: { lang: Locale; label: string }) {
  return (
    <Link
      href={`/${lang}/guide`}
      title={label}
      className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <BookOpen className="size-4" aria-hidden />
      <span className="sr-only sm:not-sr-only">{label}</span>
    </Link>
  );
}
