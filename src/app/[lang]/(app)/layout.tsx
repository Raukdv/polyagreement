import { LogOut } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { NotificationsBell } from "@/components/notifications-bell";
import { PersonAvatar } from "@/components/person-avatar";
import { GuideLink } from "@/components/public-header";
import { SubmitButton } from "@/components/submit-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { TourButton, TourHydrator, TourProvider } from "@/components/tours/tour-provider";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { logout } from "@/lib/actions/auth";
import { consentPath } from "@/lib/consent";
import { getMyProfile, getNeedsConsent, getNotifications, getTourState } from "@/lib/dal";
import { displayName } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { lang, dict } = await getI18n();

  return (
    <TourProvider lang={lang} copy={dict.tours.ui}>
      <Suspense fallback={null}>
        <ConsentGate lang={lang} />
      </Suspense>
      <Suspense fallback={null}>
        <TourState lang={lang} />
      </Suspense>
      <header className="sticky top-0 z-30 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Brand href={`/${lang}/spaces`} name={dict.common.appName} compact />
          <div className="flex items-center gap-2">
            <span data-tour="headerGuide" className="flex">
              <GuideLink lang={lang} label={dict.common.guide} />
            </span>
            <LanguageSwitcher lang={lang} label={dict.common.language} />
            <ThemeToggle copy={dict.common.theme} />
            <TourButton label={dict.tours.ui.replay} />
            <span data-tour="headerBell" className="flex">
              <Suspense fallback={<div className="size-8 animate-pulse rounded-lg bg-muted" />}>
                <NotificationsMenu lang={lang} dict={dict} />
              </Suspense>
            </span>
            <Suspense fallback={<div className="h-8 w-16 animate-pulse rounded-lg bg-muted sm:w-28" />}>
              <UserMenu lang={lang} dict={dict} />
            </Suspense>
          </div>
        </div>
        <div aria-hidden className="h-0.5 bg-rainbow opacity-70" />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-16">{children}</main>
    </TourProvider>
  );
}

/** Backstop for sessions that skipped the login and callback check: accept the terms first. */
async function ConsentGate({ lang }: { lang: Locale }) {
  if (await getNeedsConsent(lang)) redirect(consentPath(lang));
  return null;
}

async function TourState({ lang }: { lang: Locale }) {
  const state = await getTourState(lang);
  return <TourHydrator state={state} />;
}

async function NotificationsMenu({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const feed = await getNotifications(lang);
  return <NotificationsBell lang={lang} copy={dict.notifications} initial={feed} />;
}

async function UserMenu({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const profile = await getMyProfile(lang);
  return (
    <form action={logout} className="flex items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <Link
        href={`/${lang}/profile`}
        title={dict.profile.link}
        className="flex h-8 items-center gap-1.5 rounded-lg px-1 text-sm sm:pr-2 text-muted-foreground transition outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <PersonAvatar userId={profile.id} avatar={profile.avatar} photo={profile.photo_path} className="size-6" />
        <span className="sr-only sm:not-sr-only sm:max-w-40 sm:truncate">{displayName(profile)}</span>
      </Link>
      <SubmitButton variant="ghost" size="icon-sm" aria-label={dict.auth.logout} title={dict.auth.logout}>
        <LogOut aria-hidden />
      </SubmitButton>
    </form>
  );
}
