"use client";

import { useActionState, useId, useRef } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { changePassword } from "@/lib/actions/profile";
import { initialActionState } from "@/lib/types";

export function PasswordForm({ lang, copy }: { lang: Locale; copy: Dictionary["password"] }) {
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
