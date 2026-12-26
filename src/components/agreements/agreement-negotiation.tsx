"use client";

import { CircleCheck, CircleDashed, CircleX, Scale } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { ChangeComparison } from "@/components/agreements/change-comparison";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DetailsField } from "@/components/agreements/details-field";
import { NeedsField } from "@/components/agreements/needs-field";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { proposeNegotiation, voteNegotiation, withdrawNegotiation } from "@/lib/actions/negotiations";
import {
  displayName,
  initialActionState,
  type Agreement,
  type NegotiationRequest,
  type SpaceMember,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = {
  negotiation: Dictionary["negotiation"];
  agreements: Dictionary["agreements"];
  common: Dictionary["common"];
};

type Props = {
  lang: Locale;
  agreement: Agreement;
  members: SpaceMember[];
  currentUserId: string;
  copy: Copy;
};

/**
 * Negotiation of a negotiable agreement, shown to its parties (author +
 * participants): propose a change, vote on the open proposal, withdraw it,
 * or counterpropose after a rejection. The database enforces every rule.
 */
export function AgreementNegotiation({ lang, agreement, members, currentUserId, copy }: Props) {
  const [proposing, setProposing] = useState<{ from: NegotiationRequest | null } | null>(null);
  const t = copy.negotiation;
  const request = agreement.negotiation;
  const parties = [agreement.author_id, ...agreement.participants.map((p) => p.user_id)];

  const nameOf = (userId: string) => {
    if (userId === currentUserId) return t.you;
    return displayName(members.find((m) => m.user_id === userId)?.profile);
  };

  if (proposing) {
    return (
      <ProposeForm
        lang={lang}
        agreement={agreement}
        parent={proposing.from}
        copy={copy}
        onDone={() => setProposing(null)}
      />
    );
  }

  if (request?.status === "open") {
    return (
      <OpenRequest
        lang={lang}
        agreement={agreement}
        request={request}
        parties={parties}
        currentUserId={currentUserId}
        nameOf={nameOf}
        copy={copy}
      />
    );
  }

  const rejection = request?.status === "rejected" ? request.votes.find((v) => v.decision === "reject") : undefined;
  const canNegotiate = parties.length >= 2;

  return (
    <div className="mt-3 flex flex-col gap-2">
      {rejection && request && (
        <p className="rounded-lg bg-rb-red-50 px-3 py-2 text-xs text-rb-red-800">
          {t.lastRejected.replace("{name}", nameOf(rejection.user_id))}
          {rejection.comment ? `: “${rejection.comment}”` : "."}
        </p>
      )}
      {canNegotiate ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setProposing({ from: null })}>
            <Scale aria-hidden />
            {t.propose}
          </Button>
          {rejection && request && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setProposing({ from: request })}>
              {t.counter}
            </Button>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{t.needsParties}</p>
      )}
    </div>
  );
}

function ProposeForm({
  lang,
  agreement,
  parent,
  copy,
  onDone,
}: {
  lang: Locale;
  agreement: Agreement;
  parent: NegotiationRequest | null;
  copy: Copy;
  onDone: () => void;
}) {
  const [state, action] = useActionState(proposeNegotiation, initialActionState);
  useActionToast(state, onDone);
  const needsId = useId();
  const t = copy.negotiation;
  const defaults = parent
    ? { title: parent.proposed_title, description: parent.proposed_description, needs: parent.proposed_needs }
    : { title: agreement.title, description: agreement.description, needs: agreement.needs };

  // Same normalization as the database: a proposal must change something.
  const differs = (title: string, description: string, needs: string) =>
    title.trim() !== agreement.title ||
    (description.trim() || null) !== agreement.description ||
    (needs.trim() || null) !== agreement.needs;
  const [changed, setChanged] = useState(() =>
    differs(defaults.title, defaults.description ?? "", defaults.needs ?? ""),
  );
  const onInput = (event: React.FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    const value = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";
    setChanged(differs(value("title"), value("description"), value("needs")));
  };

  return (
    <form action={action} onInput={onInput} className="mt-3 flex flex-col gap-2 rounded-xl border border-rb-yellow-200 bg-rb-yellow-50 p-3">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreement.id} />
      {parent && <input type="hidden" name="parentId" value={parent.id} />}
      <div>
        <p className="flex items-center gap-1.5 text-sm font-medium">
          <Scale className="size-4 text-rb-yellow-800" aria-hidden />
          {parent ? t.counter : t.formTitle}
        </p>
        <p className="text-xs text-muted-foreground">{t.formHint}</p>
      </div>
      <Input
        name="title"
        required
        maxLength={200}
        defaultValue={defaults.title}
        aria-label={copy.agreements.titleField}
        placeholder={copy.agreements.titlePlaceholder}
        className="h-9 bg-background"
      />
      <DetailsField
        name="description"
        rows={3}
        defaultValue={defaults.description ?? ""}
        aria-label={copy.agreements.detailsField}
        placeholder={copy.agreements.detailsPlaceholder}
        className="bg-background"
        copy={copy.agreements}
      />
      <div className="flex flex-col gap-1">
        <Label htmlFor={needsId} className="text-xs text-muted-foreground">
          {copy.agreements.needsField}
        </Label>
        <NeedsField
          id={needsId}
          rows={2}
          defaultValue={defaults.needs ?? ""}
          className="bg-background"
          copy={copy.agreements}
        />
      </div>
      <Textarea
        name="reason"
        maxLength={1000}
        rows={2}
        aria-label={t.reason}
        placeholder={t.reasonPlaceholder}
        className="bg-background"
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {!changed && <p className="me-auto text-xs text-muted-foreground">{t.changeHint}</p>}
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm" disabled={!changed}>
          {t.send}
        </SubmitButton>
      </div>
    </form>
  );
}

function OpenRequest({
  lang,
  agreement,
  request,
  parties,
  currentUserId,
  nameOf,
  copy,
}: {
  lang: Locale;
  agreement: Agreement;
  request: NegotiationRequest;
  parties: string[];
  currentUserId: string;
  nameOf: (userId: string) => string;
  copy: Copy;
}) {
  const t = copy.negotiation;
  const [voteState, voteAction] = useActionState(voteNegotiation, initialActionState);
  const [withdrawState, withdrawAction] = useActionState(withdrawNegotiation, initialActionState);
  useActionToast(voteState);
  useActionToast(withdrawState);

  const voteOf = (userId: string) => request.votes.find((v) => v.user_id === userId);
  const myVote = voteOf(currentUserId);
  const isParty = parties.includes(currentUserId);
  const isProposer = request.proposer_id === currentUserId;

  return (
    <section
      aria-label={t.openTitle}
      className="mt-3 flex flex-col gap-3 rounded-xl border border-rb-yellow-200 bg-rb-yellow-50 p-3"
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Scale className="size-4 text-rb-yellow-800" aria-hidden />
            {t.openTitle}
          </p>
          <p className="text-xs text-muted-foreground">
            {isProposer ? t.yourProposal : t.proposedBy.replace("{name}", nameOf(request.proposer_id))}
          </p>
        </div>
        {isProposer && (
          <form action={withdrawAction}>
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="requestId" value={request.id} />
            <SubmitButton variant="ghost" size="xs">
              {t.withdraw}
            </SubmitButton>
          </form>
        )}
      </header>

      {request.reason && (
        <p className="rounded-lg bg-background/70 px-3 py-2 text-sm whitespace-pre-line break-words">
          <span className="font-medium">{t.reason}:</span> {request.reason}
        </p>
      )}

      <ChangeComparison
        before={{ title: agreement.title, description: agreement.description, needs: agreement.needs }}
        after={{ title: request.proposed_title, description: request.proposed_description, needs: request.proposed_needs }}
        labels={{ before: t.current, after: t.proposed, noDetails: t.noDetails, needs: copy.agreements.needsField }}
      />

      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">{t.parties}</p>
        <ul className="flex flex-wrap gap-1.5">
          {parties.map((userId) => {
            const vote = voteOf(userId);
            const Icon = vote ? (vote.decision === "accept" ? CircleCheck : CircleX) : CircleDashed;
            const label = vote ? (vote.decision === "accept" ? t.statusAccepted : t.statusRejected) : t.statusPending;
            return (
              <li
                key={userId}
                className={cn(
                  "flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-xs",
                  vote?.decision === "accept" && "border-rb-green-200 text-rb-green-800",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                <span>{nameOf(userId)}</span>
                <span className="text-muted-foreground">· {label}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {isParty && !myVote && (
        <form action={voteAction} className="flex flex-col gap-2">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="requestId" value={request.id} />
          <Textarea
            name="comment"
            maxLength={1000}
            rows={2}
            aria-label={t.commentPlaceholder}
            placeholder={t.commentPlaceholder}
            className="bg-background"
          />
          <div className="flex justify-end gap-2">
            <SubmitButton name="decision" value="reject" variant="outline" size="sm">
              <CircleX aria-hidden />
              {t.reject}
            </SubmitButton>
            <SubmitButton name="decision" value="accept" size="sm">
              <CircleCheck aria-hidden />
              {t.accept}
            </SubmitButton>
          </div>
        </form>
      )}
    </section>
  );
}
