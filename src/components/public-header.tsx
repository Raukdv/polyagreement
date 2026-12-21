import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";

export function PublicHeader({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4">
      <Brand href={`/${lang}`} name={dict.common.appName} />
      <LanguageSwitcher lang={lang} label={dict.common.language} />
    </header>
  );
}
