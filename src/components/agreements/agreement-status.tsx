"use client";

import { BadgeCheck, CircleCheck, Hourglass, Scale } from "lucide-react";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { confirmAgreement } from "@/lib/actions/history";
import { agreementParties, agreementStatus, initialActionState, type Agreement } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Badge colour and icon of each status (also used by the space search). */
export const STATUS_TONES = {
  proposed: { icon: Hourglass, className: "bg-rb-yellow-100 text-rb-yellow-800" },
  accepted: { icon: BadgeCheck, className: "bg-rb-green-100 text-rb-green-800" },
  review: { icon: Scale, className: "bg-rb-blue-100 text-rb-blue-800" },
} as const;

type Props = {
  lang: Locale;
  agreement: Agreement;
  currentUserId: string;
  nameOf: (userId: string) => string;
  copy: Dictionary["history"];
};

/**
 * Status of the current text: proposed (someone has not confirmed it yet),
 * accepted (everyone in it did) or in review (a change proposal is open),
 * plus the "I agree" button for a person who still has to confirm.
 * Hidden for principles and for agreements with a single person.
 */
export function AgreementStatus({ lang, agreement, currentUserId, nameOf, copy }: Props) {
  const [state, action] = useActionState(confirmAgreement, initialActionState);
  useActionToast(state);

  const status = agreementStatus(agreement);
  if (!status) return null;

  const parties = agreementParties(agreement);
  const done = parties.filter((id) => agreement.confirmedBy.includes(id)).length;
  const missing = parties.filter((id) => !agreement.confirmedBy.includes(id));
  const canConfirm = status === "proposed" && missing.includes(currentUserId);
  // The button already speaks for the current person.
  const others = missing.filter((id) => id !== currentUserId);
  const { icon: Icon, className } = STATUS_TONES[status];

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
      <span
        title={copy.statusHint[status]}
        className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", className)}
      >
        <Icon className="size-3" aria-hidden />
        {copy.status[status]}
        {status === "proposed" && (
          <span className="font-normal">
            · {copy.progress.replace("{done}", String(done)).replace("{total}", String(parties.length))}
          </span>
        )}
        <span className="sr-only">. {copy.statusHint[status]}</span>
      </span>
      {status === "proposed" && others.length > 0 && (
        <span className="text-xs text-muted-foreground">
          {copy.waitingFor.replace("{names}", others.map(nameOf).join(", "))}
        </span>
      )}
      {canConfirm && (
        <form action={action}>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="agreementId" value={agreement.id} />
          <SubmitButton size="xs" variant="outline" title={copy.confirmHint}>
            <CircleCheck aria-hidden />
            {copy.confirm}
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
