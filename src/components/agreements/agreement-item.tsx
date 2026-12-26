"use client";

import { Globe, HandHeart, History, Lock, Pencil, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { AgreementConversation, type ConversationState } from "@/components/agreements/agreement-conversation";
import { EditAgreementForm } from "@/components/agreements/agreement-form";
import { AgreementNegotiation } from "@/components/agreements/agreement-negotiation";
import { AgreementNotes } from "@/components/agreements/agreement-notes";
import { AgreementExternals } from "@/components/agreements/agreement-externals";
import { AgreementHistory } from "@/components/agreements/agreement-history";
import { AgreementLinks } from "@/components/agreements/agreement-links";
import { AgreementParticipants } from "@/components/agreements/agreement-participants";
import { AgreementReview } from "@/components/agreements/agreement-review";
import { AgreementStatus } from "@/components/agreements/agreement-status";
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
  /** "Prepare the conversation" (AI), only for an open proposal or a review due. */
  conversation: ConversationState | null;
  copy: {
    agreements: Dictionary["agreements"];
    notes: Dictionary["notes"];
    participants: Dictionary["participants"];
    externals: Dictionary["externals"];
    links: Dictionary["links"];
    negotiation: Dictionary["negotiation"];
    values: Dictionary["values"];
    history: Dictionary["history"];
    reviewDate: Dictionary["reviewDate"];
    conversation: Dictionary["conversation"];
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
  conversation,
  copy,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [talkOpen, setTalkOpen] = useState(false);
  const isAuthor = agreement.author_id === currentUserId;
  const isParticipant = agreement.participants.some((p) => p.user_id === currentUserId);
  const wholeSpace = agreement.visibility === "space";
  // The space owner only manages agreements of the whole space (RLS enforces all of this).
  const ownerManages = isOwner && wholeSpace;
  // UI hint only; RLS is what actually hides the notes.
  const involved = !takesParticipants(agreement.category) || isAuthor || isParticipant;
  // An open negotiation locks direct edits (the database enforces it too).
  const negotiationOpen = agreement.negotiation?.status === "open";
  const showNegotiation = isNegotiable(agreement.category) && involved;
  const nameOf = (userId: string) => displayName(members.find((m) => m.user_id === userId)?.profile);

  return (
    <li
      id={`agreement-${agreement.id}`}
      data-tour="agreement"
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
            {agreement.needs && (
              <div className="mt-3 max-w-prose rounded-lg bg-muted/60 px-3 py-2">
                <p className="flex items-center gap-1.5 text-xs font-medium">
                  <HandHeart className="size-3.5 text-muted-foreground" aria-hidden />
                  {copy.agreements.needsField}
                </p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted-foreground break-words">
                  {agreement.needs}
                </p>
              </div>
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
      {!editing && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <AgreementStatus
            lang={lang}
            agreement={agreement}
            currentUserId={currentUserId}
            nameOf={nameOf}
            copy={copy.history}
          />
          <AgreementReview lang={lang} agreement={agreement} isAuthor={isAuthor} copy={copy} />
          <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
            {conversation && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-rb-violet-800"
                aria-expanded={talkOpen}
                onClick={() => setTalkOpen((open) => !open)}
              >
                <Sparkles aria-hidden />
                {talkOpen ? copy.conversation.close : copy.conversation.open}
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-muted-foreground"
              aria-expanded={historyOpen}
              onClick={() => setHistoryOpen((open) => !open)}
            >
              <History aria-hidden />
              {historyOpen ? copy.history.close : copy.history.open}
            </Button>
          </div>
        </div>
      )}
      {conversation && talkOpen && !editing && (
        <AgreementConversation
          lang={lang}
          spaceId={agreement.space_id}
          agreementId={agreement.id}
          state={conversation}
          copy={copy.conversation}
        />
      )}
      {historyOpen && !editing && (
        <AgreementHistory
          lang={lang}
          agreement={agreement}
          allAgreements={allAgreements}
          links={links}
          currentUserId={currentUserId}
          copy={copy}
        />
      )}
      {showNegotiation && !editing && (
        <div data-tour="agreementNegotiation">
          <AgreementNegotiation
            lang={lang}
            agreement={agreement}
            members={members}
            currentUserId={currentUserId}
            copy={copy}
          />
        </div>
      )}
      {agreement.category === "base" && !editing && (
        <div data-tour="agreementValues">
          <PrincipleValues
            lang={lang}
            agreement={agreement}
            spaceId={agreement.space_id}
            customTags={customTags}
            members={members}
            currentUserId={currentUserId}
            copy={copy.values}
          />
        </div>
      )}
      <div data-tour="agreementPeople">
        <AgreementParticipants
          lang={lang}
          agreement={agreement}
          members={members}
          currentUserId={currentUserId}
          canManage={isAuthor || ownerManages}
          canAdd={isAuthor || (wholeSpace && (isOwner || isParticipant))}
          badge={
            <VisibilityBadge
              visibility={agreement.visibility}
              label={copy.agreements.visibility[agreement.visibility]}
              hint={copy.agreements.visibilityBadge[agreement.visibility]}
            />
          }
          copy={copy}
        />
      </div>
      <div data-tour="agreementExternals">
        <AgreementExternals
          lang={lang}
          agreement={agreement}
          externals={externals}
          canEdit={isAuthor || isParticipant || ownerManages}
          copy={copy}
        />
      </div>
      <div data-tour="agreementLinks">
        <AgreementLinks
          lang={lang}
          agreement={agreement}
          agreements={allAgreements}
          links={links}
          currentUserId={currentUserId}
          isOwner={isOwner}
          copy={copy}
        />
      </div>
      <div data-tour="agreementNotes">
        {involved ? (
          <AgreementNotes
            lang={lang}
            agreementId={agreement.id}
            wholeSpace={!takesParticipants(agreement.category)}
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
      </div>
    </li>
  );
}

/** Who sees the agreement, with the full rule on hover. */
function VisibilityBadge({ visibility, label, hint }: { visibility: Agreement["visibility"]; label: string; hint: string }) {
  const Icon = visibility === "space" ? Globe : Lock;
  return (
    <span
      title={hint}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
        visibility === "space" ? "bg-muted text-muted-foreground" : "bg-rb-violet-100 text-rb-violet-800",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {label}
      <span className="sr-only">. {hint}</span>
    </span>
  );
}
