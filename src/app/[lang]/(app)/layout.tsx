import { LogOut } from "lucide-react";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SubmitButton } from "@/components/submit-button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { logout } from "@/lib/actions/auth";
import { getMyProfile } from "@/lib/dal";
import { displayName } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { lang, dict } = await getI18n();

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Brand href={`/${lang}/spaces`} name={dict.common.appName} />
          <div className="flex items-center gap-2">
            <LanguageSwitcher lang={lang} label={dict.common.language} />
            <Suspense fallback={<div className="h-7 w-20 animate-pulse rounded-lg bg-muted" />}>
              <UserMenu lang={lang} dict={dict} />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-16">{children}</main>
    </>
  );
}

async function UserMenu({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const profile = await getMyProfile(lang);
  return (
    <form action={logout} className="flex items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <span className="hidden max-w-40 truncate text-sm text-muted-foreground sm:inline">
        {displayName(profile)}
      </span>
      <SubmitButton variant="ghost" size="icon-sm" aria-label={dict.auth.logout} title={dict.auth.logout}>
        <LogOut aria-hidden />
      </SubmitButton>
    </form>
  );
}
