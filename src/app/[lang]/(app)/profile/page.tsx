import { Suspense } from "react";
import { AvatarPicker } from "@/components/profile/avatar-picker";
import { EmailForm } from "@/components/profile/email-form";
import { PasswordForm } from "@/components/profile/password-form";
import { ProfileForm } from "@/components/profile/profile-form";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getProfileSettings } from "@/lib/dal";
import { SectionTour } from "@/components/tours/tour-provider";
import { ToursSettings } from "@/components/profile/tours-settings";
import { DataExport } from "@/components/profile/data-export";
import { DeleteAccount } from "@/components/profile/delete-account";
import { PushSettings } from "@/components/push/push-settings";

export default async function ProfilePage() {
  const { lang, dict } = await getI18n();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{dict.profile.title}</h1>
        <p className="text-sm text-muted-foreground">{dict.profile.subtitle}</p>
      </div>
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile lang={lang} dict={dict} />
        <SectionTour id="profile" steps={dict.tours.sections.profile} />
      </Suspense>
    </div>
  );
}

async function Profile({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const profile = await getProfileSettings(lang);
  return (
    <div className="flex flex-col gap-6">
      <div data-tour="profileAvatar">
        <AvatarPicker
          key={`${profile.avatar ?? "auto"}:${profile.photo_path ?? ""}`}
          lang={lang}
          userId={profile.id}
          avatar={profile.avatar ?? null}
          photo={profile.photo_path ?? null}
          googlePhoto={profile.google_photo}
          copy={dict.avatar}
          cancelLabel={dict.common.cancel}
        />
      </div>
      <div data-tour="profileForm">
        <ProfileForm
          lang={lang}
          profile={profile}
          copy={{ profile: dict.profile, auth: dict.auth, common: dict.common }}
        />
      </div>
      <div data-tour="profilePush">
        <PushSettings lang={lang} copy={dict.push.device} />
      </div>
      <div data-tour="profileEmail">
        <EmailForm
          lang={lang}
          email={profile.email}
          pendingEmail={profile.pending_email}
          copy={dict.profile}
          hasPassword={profile.has_password}
        />
      </div>
      <div data-tour="profilePassword">
        <PasswordForm
          lang={lang}
          copy={dict.password}
          hasPassword={profile.has_password}
          recentGoogleSignIn={profile.recent_google_sign_in}
        />
      </div>
      <ToursSettings copy={dict.tours.settings} error={dict.errors.generic} />
      <div data-tour="profileData">
        <DataExport lang={lang} copy={dict.profile.dataExport} error={dict.errors.generic} />
      </div>
      <div data-tour="profileDelete">
        <DeleteAccount lang={lang} copy={dict.profile.deleteAccount} cancelLabel={dict.common.cancel} />
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-80 animate-pulse rounded-2xl bg-muted" />
      <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      <div className="h-36 animate-pulse rounded-2xl bg-muted" />
      <div className="h-72 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
