"use client";

import { ClipboardList, Lock, Trash2 } from "lucide-react";
import { useActionState } from "react";
import { ConfirmAction } from "@/components/confirm-action";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import { deleteAgreement } from "@/lib/actions/agreements";
import { closeRound, startRound } from "@/lib/actions/rounds";
import { initialActionState } from "@/lib/types";

/** "Start a check-in" for any member. */
export function StartRoundForm({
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
  const [state, action] = useActionState(startRound, initialActionState);
  useActionToast(state);
  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <SubmitButton disabled={disabled}>
        <ClipboardList aria-hidden />
        {label}
      </SubmitButton>
    </form>
  );
}

/** Closes the open round, after confirming (who started it or the owner). */
export function CloseRoundButton({
  lang,
  roundId,
  label,
  title,
  description,
  cancelLabel,
}: {
  lang: Locale;
  roundId: string;
  label: string;
  title: string;
  description: string;
  cancelLabel: string;
}) {
  return (
    <ConfirmAction
      action={closeRound}
      fields={{ lang, roundId }}
      title={title}
      description={description}
      confirmLabel={label}
      cancelLabel={cancelLabel}
      confirmVariant="default"
      trigger={
        <Button variant="outline" size="sm">
          <Lock aria-hidden />
          {label}
        </Button>
      }
    />
  );
}

/** Deletes an agreement that "no longer applies", from the summary. */
export function DeleteFromRound({
  lang,
  agreementId,
  label,
  title,
  description,
  cancelLabel,
}: {
  lang: Locale;
  agreementId: string;
  label: string;
  title: string;
  description: string;
  cancelLabel: string;
}) {
  return (
    <ConfirmAction
      action={deleteAgreement}
      fields={{ lang, agreementId }}
      title={title}
      description={description}
      confirmLabel={label}
      cancelLabel={cancelLabel}
      trigger={
        <Button variant="ghost" size="xs" className="text-muted-foreground">
          <Trash2 aria-hidden />
          {label}
        </Button>
      }
    />
  );
}
