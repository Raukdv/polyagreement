"use client";

import { useActionState, useId } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import { locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { updateProfile } from "@/lib/actions/profile";
import { initialActionState, type ProfileSettings } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  profile: ProfileSettings;
  copy: { profile: Dictionary["profile"]; auth: Dictionary["auth"]; common: Dictionary["common"] };
};

export function ProfileForm({ lang, profile, copy }: Props) {
  const firstNameId = useId();
  const lastNameId = useId();
  const emailId = useId();
  const emailHintId = useId();
  const [state, action] = useActionState(updateProfile, initialActionState);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="lang" value={lang} />

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
        <div>
          <h2 className="font-medium">{copy.profile.personal}</h2>
          <p className="text-xs text-muted-foreground">{copy.profile.personalHint}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={firstNameId}>{copy.auth.firstName}</Label>
            <Input
              id={firstNameId}
              name="first_name"
              required
              maxLength={80}
              autoComplete="given-name"
              defaultValue={profile.first_name ?? ""}
              className="h-10"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={lastNameId}>
              {copy.auth.lastName}{" "}
              <span className="font-normal text-muted-foreground">({copy.common.optional})</span>
            </Label>
            <Input
              id={lastNameId}
              name="last_name"
              maxLength={80}
              autoComplete="family-name"
              defaultValue={profile.last_name ?? ""}
              className="h-10"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={emailId}>{copy.auth.email}</Label>
          <Input
            id={emailId}
            type="email"
            value={profile.email ?? ""}
            readOnly
            disabled
            aria-describedby={emailHintId}
            className="h-10"
          />
          <p id={emailHintId} className="text-xs text-muted-foreground">
            {copy.profile.emailHint}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="font-medium">{copy.profile.preferences}</h2>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">{copy.profile.language}</legend>
          <div className="grid max-w-sm grid-cols-2 gap-2">
            {locales.map((value) => (
              <label key={value} className="cursor-pointer">
                <input
                  type="radio"
                  name="preferred_language"
                  value={value}
                  defaultChecked={value === profile.preferred_language}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg border text-sm transition-colors",
                    "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                    "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                  )}
                >
                  {copy.profile.languages[value]}
                </span>
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{copy.profile.languageHint}</p>
        </fieldset>
      </section>

      <SubmitButton className="h-10 w-full sm:w-fit sm:self-end">{copy.common.save}</SubmitButton>
    </form>
  );
}
