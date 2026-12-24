"use client";

import { Plus, UserRound, X } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addAgreementExternal, removeAgreementExternal } from "@/lib/actions/externals";
import { initialActionState, type Agreement, type ExternalPerson } from "@/lib/types";

type Copy = { externals: Dictionary["externals"]; common: Dictionary["common"] };

type Props = {
  lang: Locale;
  agreement: Agreement;
  externals: ExternalPerson[];
  /** Author, space owner or a participant. */
  canEdit: boolean;
  copy: Copy;
};

/** External people an agreement affects (informative). Not shown on principles. */
export function AgreementExternals({ lang, agreement, externals, canEdit, copy }: Props) {
  const [adding, setAdding] = useState(false);
  const byId = new Map(externals.map((e) => [e.id, e]));
  const affected = agreement.externalIds.map((id) => byId.get(id)).filter((e): e is ExternalPerson => Boolean(e));
  const available = externals.filter((e) => !agreement.externalIds.includes(e.id));

  if (agreement.category === "base" || (affected.length === 0 && (!canEdit || externals.length === 0))) return null;

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <UserRound className="size-3.5" aria-hidden />
          {copy.externals.affects}
        </span>
        {affected.map((person) => (
          <AffectedChip
            key={person.id}
            lang={lang}
            agreementId={agreement.id}
            person={person}
            canRemove={canEdit}
            copy={copy}
          />
        ))}
        {canEdit && !adding && available.length > 0 && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={copy.externals.addAffected}
            title={copy.externals.addAffected}
            onClick={() => setAdding(true)}
          >
            <Plus aria-hidden />
          </Button>
        )}
      </div>
      {canEdit && adding && (
        <AddAffectedForm
          lang={lang}
          agreementId={agreement.id}
          available={available}
          copy={copy}
          onDone={() => setAdding(false)}
        />
      )}
    </div>
  );
}

function AffectedChip({
  lang,
  agreementId,
  person,
  canRemove,
  copy,
}: {
  lang: Locale;
  agreementId: string;
  person: ExternalPerson;
  canRemove: boolean;
  copy: Copy;
}) {
  const [state, action] = useActionState(removeAgreementExternal, initialActionState);
  useActionToast(state);
  const label = `${copy.externals.removeAffected}: ${person.name}`;

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed py-0.5 pr-0.5 pl-2 text-xs">
      {person.name}
      {canRemove ? (
        <form action={action} className="contents">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="agreementId" value={agreementId} />
          <input type="hidden" name="externalId" value={person.id} />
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

function AddAffectedForm({
  lang,
  agreementId,
  available,
  copy,
  onDone,
}: {
  lang: Locale;
  agreementId: string;
  available: ExternalPerson[];
  copy: Copy;
  onDone: () => void;
}) {
  const selectId = useId();
  const [state, action] = useActionState(addAgreementExternal, initialActionState);
  useActionToast(state, onDone);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreementId} />
      <label htmlFor={selectId} className="sr-only">
        {copy.externals.addAffected}
      </label>
      <select
        id={selectId}
        name="externalId"
        required
        defaultValue=""
        className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="" disabled>
          {copy.externals.choose}
        </option>
        {available.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </select>
      <Button type="button" variant="ghost" size="sm" onClick={onDone}>
        {copy.common.cancel}
      </Button>
      <SubmitButton size="sm">
        <Plus aria-hidden />
        {copy.externals.addAffected}
      </SubmitButton>
    </form>
  );
}
