import { Link2, Mail, X } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cancelInvitation } from "@/lib/actions/invitations";
import type { SpaceInvitation } from "@/lib/types";

/** Pending invitations of a space: the viewer's own, or all of them for the space owner. */
export function PendingInvitations({
  lang,
  dict,
  invitations,
  nameOf,
  currentUserId,
  isOwner,
}: {
  lang: Locale;
  dict: Dictionary;
  invitations: SpaceInvitation[];
  nameOf: Map<string, string>;
  currentUserId: string;
  isOwner: boolean;
}) {
  if (invitations.length === 0) return null;
  const copy = dict.invitations;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });

  return (
    <section data-tour="peoplePending" aria-labelledby="invitations-title" className="flex flex-col gap-3">
      <div>
        <h2 id="invitations-title" className="font-medium">
          {copy.pendingTitle} <span className="text-muted-foreground">· {invitations.length}</span>
        </h2>
        <p className="text-xs text-muted-foreground">{isOwner ? copy.pendingHintOwner : copy.pendingHintMember}</p>
      </div>
      <ul className="flex flex-col divide-y rounded-2xl border bg-card shadow-sm">
        {invitations.map((invitation) => {
          const Icon = invitation.kind === "email" ? Mail : Link2;
          const byOther = invitation.invitedBy !== currentUserId;
          return (
            <li key={invitation.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rb-violet-100 text-rb-violet-700">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{invitation.email ?? copy.linkLabel}</p>
                <p className="text-xs text-muted-foreground">
                  {byOther && `${copy.invitedBy.replace("{name}", nameOf.get(invitation.invitedBy) ?? "—")} · `}
                  {copy.expires.replace("{date}", date.format(new Date(invitation.expiresAt)))}
                </p>
              </div>
              <ConfirmAction
                action={cancelInvitation}
                fields={{ lang, invitationId: invitation.id }}
                title={copy.cancelTitle}
                description={copy.cancelDescription}
                confirmLabel={copy.cancelConfirm}
                cancelLabel={copy.keep}
                trigger={
                  <Button variant="ghost" size="sm" className="text-muted-foreground">
                    <X aria-hidden />
                    {copy.cancel}
                  </Button>
                }
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
