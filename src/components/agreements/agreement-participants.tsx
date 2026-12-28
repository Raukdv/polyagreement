"use client";

import { Globe, Plus, UserPlus, Users, X } from "lucide-react";
import { useActionState, useId, useState, type ReactNode } from "react";
import { PersonAvatar } from "@/components/person-avatar";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addParticipant, removeParticipant } from "@/lib/actions/agreements";
import { displayName, initialActionState, type Agreement, type SpaceMember } from "@/lib/types";

type Copy = { participants: Dictionary["participants"]; common: Dictionary["common"] };

type Props = {
  lang: Locale;
  agreement: Agreement;
  members: SpaceMember[];
  currentUserId: string;
  /** Author or space owner: can remove anyone. */
  canManage: boolean;
  /** Whole space: author, space owner or a participant. Restricted: only the author. */
  canAdd: boolean;
  /** Who sees the agreement (shown first in the row). */
  badge?: ReactNode;
  copy: Copy;
};

/** Who an agreement involves. Base agreements apply to the whole space. */
export function AgreementParticipants({
  lang,
  agreement,
  members,
  currentUserId,
  canManage,
  canAdd,
  badge,
  copy,
}: Props) {
  const [adding, setAdding] = useState(false);

  if (agreement.category === "base") {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Globe className="size-3.5" aria-hidden />
        {copy.participants.wholeSpace}
      </p>
    );
  }

  const involved = new Set([agreement.author_id, ...agreement.participants.map((p) => p.user_id)]);
  const available = members.filter((m) => !involved.has(m.user_id));

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {badge}
        <Users className="size-3.5 text-muted-foreground" aria-label={copy.participants.title} />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted py-0.5 pr-2 pl-1 text-xs">
          <PersonAvatar
            userId={agreement.author_id}
            avatar={agreement.author?.avatar}
            photo={agreement.author?.photo_path}
            className="size-4"
          />
          {displayName(agreement.author)}{" "}
          <span className="text-muted-foreground">({copy.participants.author})</span>
        </span>
        {agreement.participants.map((p) => (
          <ParticipantChip
            key={p.user_id}
            lang={lang}
            agreementId={agreement.id}
            userId={p.user_id}
            name={displayName(p.profile)}
            avatar={p.profile?.avatar ?? null}
            photo={p.profile?.photo_path ?? null}
            canRemove={canManage || p.user_id === currentUserId}
            isSelf={p.user_id === currentUserId}
            copy={copy}
          />
        ))}
        {canAdd && !adding && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={copy.participants.add}
            title={copy.participants.add}
            onClick={() => setAdding(true)}
          >
            <Plus aria-hidden />
          </Button>
        )}
      </div>

      {canAdd && adding && (
        <AddParticipantForm
          lang={lang}
          agreementId={agreement.id}
          available={available}
          restricted={agreement.visibility === "involved"}
          copy={copy}
          onDone={() => setAdding(false)}
        />
      )}
    </div>
  );
}

function ParticipantChip({
  lang,
  agreementId,
  userId,
  name,
  avatar,
  photo,
  canRemove,
  isSelf,
  copy,
}: {
  lang: Locale;
  agreementId: string;
  userId: string;
  name: string;
  avatar: string | null;
  photo: string | null;
  canRemove: boolean;
  isSelf: boolean;
  copy: Copy;
}) {
  const [state, action] = useActionState(removeParticipant, initialActionState);
  useActionToast(state);
  const label = isSelf ? copy.participants.leave : `${copy.participants.remove}: ${name}`;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted py-0.5 pr-0.5 pl-1 text-xs">
      <PersonAvatar userId={userId} avatar={avatar} photo={photo} className="size-4" />
      {name}
      {canRemove ? (
        <form action={action} className="contents">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="agreementId" value={agreementId} />
          <input type="hidden" name="userId" value={userId} />
          <SubmitButton variant="ghost" size="icon-xs" className="relative size-5 rounded-full after:absolute after:-inset-1 after:content-['']" aria-label={label} title={label}>
            <X aria-hidden />
          </SubmitButton>
        </form>
      ) : (
        <span className="pr-1.5" />
      )}
    </span>
  );
}

function AddParticipantForm({
  lang,
  agreementId,
  available,
  restricted,
  copy,
  onDone,
}: {
  lang: Locale;
  agreementId: string;
  available: SpaceMember[];
  restricted: boolean;
  copy: Copy;
  onDone: () => void;
}) {
  const selectId = useId();
  const [state, action] = useActionState(addParticipant, initialActionState);
  useActionToast(state, onDone);

  if (available.length === 0) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        {copy.participants.noneAvailable}
        <Button variant="ghost" size="xs" onClick={onDone}>
          {copy.common.cancel}
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreementId} />
      <label htmlFor={selectId} className="sr-only">
        {copy.participants.add}
      </label>
      <select
        id={selectId}
        name="userId"
        required
        defaultValue=""
        className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="" disabled>
          {copy.participants.choose}
        </option>
        {available.map((m) => (
          <option key={m.user_id} value={m.user_id}>
            {displayName(m.profile)}
          </option>
        ))}
      </select>
      <Button type="button" variant="ghost" size="sm" onClick={onDone}>
        {copy.common.cancel}
      </Button>
      <SubmitButton size="sm">
        <UserPlus aria-hidden />
        {copy.participants.add}
      </SubmitButton>
      {restricted && <p className="w-full text-xs text-muted-foreground">{copy.participants.restrictedAdd}</p>}
    </form>
  );
}
