"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { respondInvitation, respondInviteLink } from "@/lib/actions/invitations";
import { initialActionState } from "@/lib/types";

type Target = { invitationId: string } | { token: string };

/**
 * Accept / Decline buttons for an email invitation or an invitation link.
 * Accepting redirects to the space; declining a link shows the outcome here.
 */
export function InvitationAnswer({
  lang,
  copy,
  target,
}: {
  lang: Locale;
  copy: Dictionary["invitations"];
  target: Target;
}) {
  const isLink = "token" in target;
  const [state, action] = useActionState(isLink ? respondInviteLink : respondInvitation, initialActionState);
  // A declined link shows its outcome below; email invitations simply leave the list.
  useActionToast(isLink && state.status === "success" ? { ...state, message: undefined } : state);

  if (isLink && state.status === "success") {
    return (
      <div className="flex flex-col gap-3" role="status">
        <p className="text-sm text-muted-foreground">{state.message}</p>
        <Link href={`/${lang}/spaces`} className={buttonVariants({ variant: "outline", className: "w-fit" })}>
          {copy.goSpaces}
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input type="hidden" name="lang" value={lang} />
      {isLink ? (
        <input type="hidden" name="token" value={target.token} />
      ) : (
        <input type="hidden" name="invitationId" value={target.invitationId} />
      )}
      <SubmitButton name="answer" value="accept">
        <Check aria-hidden />
        {copy.accept}
      </SubmitButton>
      <SubmitButton name="answer" value="decline" variant="outline">
        <X aria-hidden />
        {copy.decline}
      </SubmitButton>
    </form>
  );
}
