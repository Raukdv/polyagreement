"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { ConsentCheckbox } from "@/components/legal/consent-checkbox";
import { SubmitButton } from "@/components/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { acceptConsent } from "@/lib/actions/consent";
import { initialActionState } from "@/lib/types";

/** Accepting the current terms and privacy policy on /consent; then back to `next`. */
export function ConsentForm({ lang, copy }: { lang: Locale; copy: Dictionary["legal"] }) {
  const [state, action] = useActionState(acceptConsent, initialActionState);
  useActionToast(state);
  const next = useSearchParams().get("next");

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      {next && <input type="hidden" name="next" value={next} />}
      <ConsentCheckbox lang={lang} copy={copy} />
      <SubmitButton className="h-10">{copy.accept}</SubmitButton>
    </form>
  );
}
