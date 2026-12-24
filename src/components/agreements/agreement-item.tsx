"use client";

import { Lock, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { EditAgreementForm } from "@/components/agreements/agreement-form";
import { AgreementNegotiation } from "@/components/agreements/agreement-negotiation";
import { AgreementNotes } from "@/components/agreements/agreement-notes";
import { AgreementExternals } from "@/components/agreements/agreement-externals";
import { AgreementLinks } from "@/components/agreements/agreement-links";
import { AgreementParticipants } from "@/components/agreements/agreement-participants";
import { ConfirmAction } from "@/components/confirm-action";
import { PrincipleValues } from "@/components/values/principle-values";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteAgreement } from "@/lib/actions/agreements";
import {
  displayName,
  isNegotiable,
  takesParticipants,
  type Agreement,
  type AgreementLink,
  type SpaceMember,
  type ExternalPerson,
  type SpaceValueTag,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  agreement: Agreement;
  accent: string;
  canEdit: boolean;
  canDelete: boolean;
  members: SpaceMember[];
  /** Custom value tags of the space (principles only). */
  customTags: SpaceValueTag[];
  externals: ExternalPerson[];
  /** Every agreement of the space and their links. */
  allAgreements: Agreement[];
  links: AgreementLink[];
  currentUserId: string;
  isOwner: boolean;
  copy: {
    agreements: Dictionary["agreements"];
    notes: Dictionary["notes"];
    participants: Dictionary["participants"];
    externals: Dictionary["externals"];
    links: Dictionary["links"];
    negotiation: Dictionary["negotiation"];
    values: Dictionary["values"];
    common: Dictionary["common"];
  };
};

export function AgreementItem({
  lang,
  agreement,
  accent,
  canEdit,
  canDelete,
  members,
  customTags,
  externals,
  allAgreements,
  links,
  currentUserId,
  isOwner,
  copy,
}: Props) {
  const [editing, setEditing] = useState(false);
  const isAuthor = agreement.author_id === currentUserId;
  // UI hint only; RLS is what actually hides the notes.
  const involved =
    !takesParticipants(agreement.category) ||
    isAuthor ||
    agreement.participants.some((p) => p.user_id === currentUserId);
  // An open negotiation locks direct edits (the database enforces it too).
  const negotiationOpen = agreement.negotiation?.status === "open";
  const showNegotiation = isNegotiable(agreement.category) && involved;

  return (
    <li
      id={`agreement-${agreement.id}`}
      className={cn(
        "scroll-mt-24 rounded-2xl border border-l-4 bg-card p-4 shadow-sm transition-shadow target:ring-3 target:ring-ring/50",
        accent,
      )}
    >
      {editing ? (
        <EditAgreementForm lang={lang} agreement={agreement} copy={copy} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-medium text-pretty break-words">{agreement.title}</h3>
            {agreement.description && (
              <p className="mt-1.5 max-w-prose text-sm leading-relaxed whitespace-pre-line text-muted-foreground break-words">
                {agreement.description}
              </p>
            )}
            {!takesParticipants(agreement.category) && (
              <p className="mt-2 text-xs text-muted-foreground">
                {copy.agreements.by} {displayName(agreement.author)}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-0.5">
            {canEdit && !negotiationOpen && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={copy.common.edit}
                title={copy.common.edit}
                onClick={() => setEditing(true)}
              >
                <Pencil aria-hidden />
              </Button>
            )}
            {canDelete && (
              <ConfirmAction
                action={deleteAgreement}
                fields={{ lang, agreementId: agreement.id }}
                title={copy.agreements.deleteTitle}
                description={copy.agreements.deleteDescription}
                confirmLabel={copy.common.delete}
                cancelLabel={copy.common.cancel}
                trigger={
                  <Button variant="ghost" size="icon-xs" aria-label={copy.common.delete} title={copy.common.delete}>
                    <Trash2 aria-hidden />
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
      {showNegotiation && !editing && (
        <AgreementNegotiation
          lang={lang}
          agreement={agreement}
          members={members}
          currentUserId={currentUserId}
          copy={copy}
        />
      )}
      {agreement.category === "base" && !editing && (
        <PrincipleValues
          lang={lang}
          agreement={agreement}
          spaceId={agreement.space_id}
          customTags={customTags}
          members={members}
          currentUserId={currentUserId}
          copy={copy.values}
        />
      )}
      <AgreementParticipants
        lang={lang}
        agreement={agreement}
        members={members}
        currentUserId={currentUserId}
        canManage={isAuthor || isOwner}
        canAdd={isAuthor || isOwner || agreement.participants.some((p) => p.user_id === currentUserId)}
        copy={copy}
      />
      <AgreementExternals
        lang={lang}
        agreement={agreement}
        externals={externals}
        canEdit={isAuthor || isOwner || agreement.participants.some((p) => p.user_id === currentUserId)}
        copy={copy}
      />
      <AgreementLinks
        lang={lang}
        agreement={agreement}
        agreements={allAgreements}
        links={links}
        currentUserId={currentUserId}
        isOwner={isOwner}
        copy={copy}
      />
      {involved ? (
        <AgreementNotes
          lang={lang}
          agreementId={agreement.id}
          notes={agreement.notes}
          currentUserId={currentUserId}
          isOwner={isOwner}
          copy={copy}
        />
      ) : (
        <p className="mt-2 flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" aria-hidden />
          {copy.participants.notesLocked}
        </p>
      )}
    </li>
  );
}
