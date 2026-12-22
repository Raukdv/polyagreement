"use client";

import { Wand2 } from "lucide-react";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import { fixAgreement } from "@/lib/actions/reviews";
import { initialActionState } from "@/lib/types";

/** "Fix this agreement": asks the AI for a correction of the whole agreement. */
export function FixAgreementButton({
  lang,
  reviewId,
  index,
  label,
  hint,
  disabled,
}: {
  lang: Locale;
  reviewId: string;
  index: number;
  label: string;
  hint: string;
  disabled?: boolean;
}) {
  const [state, action] = useActionState(fixAgreement, initialActionState);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="reviewId" value={reviewId} />
      <input type="hidden" name="index" value={index} />
      <SubmitButton size="sm" variant="outline" disabled={disabled}>
        <Wand2 aria-hidden />
        {label}
      </SubmitButton>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </form>
  );
}
