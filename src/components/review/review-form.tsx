"use client";

import { Sparkles } from "lucide-react";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import { reviewSpace } from "@/lib/actions/reviews";
import { initialActionState } from "@/lib/types";

/** The "Review now" button. The page re-renders with the new result. */
export function ReviewForm({
  lang,
  spaceId,
  label,
  disabled,
}: {
  lang: Locale;
  spaceId: string;
  label: string;
  disabled?: boolean;
}) {
  const [state, action] = useActionState(reviewSpace, initialActionState);
  useActionToast(state);

  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <SubmitButton disabled={disabled}>
        <Sparkles aria-hidden />
        {label}
      </SubmitButton>
    </form>
  );
}
