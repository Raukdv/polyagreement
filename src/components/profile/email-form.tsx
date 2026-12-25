"use client";

import { Clock, Mail } from "lucide-react";
import { useActionState, useId, useRef } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { updateEmail } from "@/lib/actions/profile";
import { initialActionState } from "@/lib/types";

type Props = {
  lang: Locale;
  email: string | null;
  pendingEmail: string | null;
  copy: Dictionary["profile"];
  /** Google-only accounts create a password before changing the email. */
  hasPassword?: boolean;
};

export function EmailForm({ lang, email, pendingEmail, copy, hasPassword = true }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const newId = useId();
  const confirmId = useId();
  const passwordId = useId();
  const passwordHintId = useId();
  const [state, action] = useActionState(updateEmail, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <section
      aria-labelledby="email-section-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm"
    >
      <div>
        <h2 id="email-section-title" className="font-medium">
          {copy.emailSection}
        </h2>
        <p className="text-xs text-muted-foreground">{copy.emailSectionHint}</p>
      </div>

      <div className="flex flex-col gap-2">
        {/* On a phone the address drops below the label, whole, instead of being cut off. */}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg bg-muted/60 px-3 py-2 text-sm">
          <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="whitespace-nowrap text-muted-foreground">{copy.currentEmail}:</span>
          <span className="min-w-0 font-medium break-all">{email}</span>
        </p>
        {pendingEmail && (
          <p className="flex items-center gap-2 rounded-lg bg-rb-yellow-50 px-3 py-2 text-sm text-rb-yellow-800">
            <Clock className="size-4 shrink-0" aria-hidden />
            <span>{copy.emailPendingNotice}</span>
            <span className="min-w-0 truncate font-medium">{pendingEmail}</span>
          </p>
        )}
      </div>

      {!hasPassword ? (
        <p className="rounded-lg border border-dashed px-3 py-2 text-sm text-pretty text-muted-foreground">
          {copy.emailNeedsPassword}
        </p>
      ) : (
        <form ref={formRef} action={action} className="flex flex-col gap-4">
          <input type="hidden" name="lang" value={lang} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={newId}>{copy.newEmail}</Label>
              <Input id={newId} name="email" type="email" required maxLength={254} autoComplete="email" className="h-10" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={confirmId}>{copy.confirmEmail}</Label>
              <Input
                id={confirmId}
                name="confirm"
                type="email"
                required
                maxLength={254}
                autoComplete="off"
                className="h-10"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5 sm:max-w-[calc(50%-0.5rem)]">
            <Label htmlFor={passwordId}>{copy.currentPassword}</Label>
            <Input
              id={passwordId}
              name="password"
              type="password"
              required
              autoComplete="current-password"
              aria-describedby={passwordHintId}
              className="h-10"
            />
            <p id={passwordHintId} className="text-xs text-muted-foreground">
              {copy.currentPasswordHint}
            </p>
          </div>

          <SubmitButton variant="outline" className="h-10 w-full sm:w-fit sm:self-end">
            {copy.changeEmail}
          </SubmitButton>
        </form>
      )}
    </section>
  );
}
