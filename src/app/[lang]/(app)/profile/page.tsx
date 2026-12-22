import { Suspense } from "react";
import { ProfileForm } from "@/components/profile/profile-form";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getProfileSettings } from "@/lib/dal";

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
      </Suspense>
    </div>
  );
}

async function Profile({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const profile = await getProfileSettings(lang);
  return (
    <ProfileForm
      lang={lang}
      profile={profile}
      copy={{ profile: dict.profile, auth: dict.auth, common: dict.common }}
    />
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      <div className="h-36 animate-pulse rounded-2xl bg-muted" />
    </div>
  );
}
