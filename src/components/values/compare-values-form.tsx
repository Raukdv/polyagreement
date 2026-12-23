"use client";

import { Sparkles, Trash2 } from "lucide-react";
import { useActionState } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import { compareValues } from "@/lib/actions/reviews";
import { deleteValueTag } from "@/lib/actions/values";
import { initialActionState } from "@/lib/types";

/** The "Compare" button. The page re-renders with the new result. */
export function CompareValuesForm({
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
  const [state, action] = useActionState(compareValues, initialActionState);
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

/** Deletes a custom value tag of the space, after confirming. */
export function DeleteValueTag({
  lang,
  tagId,
  title,
  description,
  label,
  cancelLabel,
}: {
  lang: Locale;
  tagId: string;
  title: string;
  description: string;
  label: string;
  cancelLabel: string;
}) {
  return (
    <ConfirmAction
      action={deleteValueTag}
      fields={{ lang, tagId }}
      title={title}
      description={description}
      confirmLabel={label}
      cancelLabel={cancelLabel}
      trigger={
        <Button variant="ghost" size="icon-xs" aria-label={title} title={label}>
          <Trash2 aria-hidden />
        </Button>
      }
    />
  );
}
