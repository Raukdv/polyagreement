"use client";

import { useActionState, useId, useRef } from "react";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { changePassword, createPassword } from "@/lib/actions/profile";
import { initialActionState } from "@/lib/types";

type Props = {
  lang: Locale;
  copy: Dictionary["password"];
  /** False for Google-only accounts: they create a password instead. */
  hasPassword?: boolean;
  /** Signed in with Google in the last few minutes. */
  recentGoogleSignIn?: boolean;
};

/** "Change password", or "Create a password" for accounts that only use Google. */
export function PasswordForm({ lang, copy, hasPassword = true, recentGoogleSignIn = false }: Props) {
  if (!hasPassword) return <CreatePasswordForm lang={lang} copy={copy} recent={recentGoogleSignIn} />;
  return <ChangePasswordForm lang={lang} copy={copy} />;
}

function ChangePasswordForm({ lang, copy }: { lang: Locale; copy: Dictionary["password"] }) {
  const formRef = useRef<HTMLFormElement>(null);
  const currentId = useId();
  const newId = useId();
  const newHintId = useId();
  const confirmId = useId();
  const [state, action] = useActionState(changePassword, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <section
      aria-labelledby="password-section-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm"
    >
      <div>
        <h2 id="password-section-title" className="font-medium">
          {copy.section}
        </h2>
        <p className="text-xs text-muted-foreground">{copy.sectionHint}</p>
      </div>

      <form ref={formRef} action={action} className="flex flex-col gap-4">
        <input type="hidden" name="lang" value={lang} />

        <div className="flex flex-col gap-1.5 sm:max-w-[calc(50%-0.5rem)]">
          <Label htmlFor={currentId}>{copy.current}</Label>
          <Input
            id={currentId}
            name="current"
            type="password"
            required
            maxLength={72}
            autoComplete="current-password"
            className="h-10"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={newId}>{copy.new}</Label>
            <Input
              id={newId}
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              aria-describedby={newHintId}
              className="h-10"
            />
            <p id={newHintId} className="text-xs text-muted-foreground">
              {copy.hint}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={confirmId}>{copy.confirm}</Label>
            <Input
              id={confirmId}
              name="confirm"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              className="h-10"
            />
          </div>
        </div>

        <SubmitButton variant="outline" className="h-10 w-full sm:w-fit sm:self-end">
          {copy.change}
        </SubmitButton>
      </form>
    </section>
  );
}

/**
 * First password for a Google-only account. Needs a Google sign-in from the
 * last 10 minutes (checked again on the server); otherwise it offers to sign
 * in again and come back here.
 */
function CreatePasswordForm({ lang, copy, recent }: { lang: Locale; copy: Dictionary["password"]; recent: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const newId = useId();
  const newHintId = useId();
  const confirmId = useId();
  const [state, action] = useActionState(createPassword, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <section
      aria-labelledby="password-section-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm"
    >
      <div>
        <h2 id="password-section-title" className="font-medium">
          {copy.createSection}
        </h2>
        <p className="text-xs text-muted-foreground">{copy.createHint}</p>
      </div>

      {recent ? (
        <form ref={formRef} action={action} className="flex flex-col gap-4">
          <input type="hidden" name="lang" value={lang} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={newId}>{copy.new}</Label>
              <Input
                id={newId}
                name="password"
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                aria-describedby={newHintId}
                className="h-10"
              />
              <p id={newHintId} className="text-xs text-muted-foreground">
                {copy.hint}
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={confirmId}>{copy.confirm}</Label>
              <Input
                id={confirmId}
                name="confirm"
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                className="h-10"
              />
            </div>
          </div>
          <SubmitButton variant="outline" className="h-10 w-full sm:w-fit sm:self-end">
            {copy.create}
          </SubmitButton>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-pretty">{copy.reauthHint}</p>
          <div className="sm:w-fit">
            <GoogleSignIn lang={lang} next={`/${lang}/profile`} label={copy.reauthButton} />
          </div>
        </div>
      )}
    </section>
  );
}
