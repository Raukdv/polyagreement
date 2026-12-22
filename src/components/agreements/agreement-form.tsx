"use client";

import { Plus } from "lucide-react";
import { useActionState, useId, useRef } from "react";
import { DetailsField } from "@/components/agreements/details-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createAgreement, updateAgreement } from "@/lib/actions/agreements";
import {
  displayName,
  initialActionState,
  takesParticipants,
  type Agreement,
  type AgreementCategory,
  type SpaceMember,
} from "@/lib/types";

type Copy = { agreements: Dictionary["agreements"]; common: Dictionary["common"] };

function Fields({ copy, defaults }: { copy: Copy; defaults?: Pick<Agreement, "title" | "description"> }) {
  return (
    <>
      <Input
        name="title"
        required
        maxLength={200}
        defaultValue={defaults?.title}
        placeholder={copy.agreements.titlePlaceholder}
        aria-label={copy.agreements.titleField}
        className="h-9"
      />
      <DetailsField
        name="description"
        rows={3}
        defaultValue={defaults?.description ?? ""}
        placeholder={copy.agreements.detailsPlaceholder}
        aria-label={copy.agreements.detailsField}
        copy={copy.agreements}
      />
    </>
  );
}

export function NewAgreementForm({
  lang,
  spaceId,
  category,
  members,
  currentUserId,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  category: AgreementCategory;
  members: SpaceMember[];
  currentUserId: string;
  copy: Copy;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const detailsId = useId();
  const [state, action] = useActionState(createAgreement, initialActionState);
  useActionToast(state, () => formRef.current?.reset());
  const others = members.filter((m) => m.user_id !== currentUserId);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <input type="hidden" name="category" value={category} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={titleId}>{copy.agreements.titleField}</Label>
        <Input
          id={titleId}
          name="title"
          required
          maxLength={200}
          placeholder={copy.agreements.titlePlaceholder}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={detailsId}>{copy.agreements.detailsField}</Label>
        <DetailsField
          id={detailsId}
          name="description"
          rows={6}
          placeholder={copy.agreements.detailsPlaceholder}
          className="min-h-32"
          copy={copy.agreements}
        />
      </div>

      {takesParticipants(category) ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">{copy.agreements.peopleField}</legend>
          {others.length === 0 ? (
            <p className="text-xs text-muted-foreground">{copy.agreements.noOtherMembers}</p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">{copy.agreements.peopleHint}</p>
              <div className="flex flex-wrap gap-2">
                {others.map((m) => (
                  <label
                    key={m.user_id}
                    className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition has-checked:border-primary has-checked:bg-primary/10"
                  >
                    <input type="checkbox" name="participants" value={m.user_id} className="size-4 accent-primary" />
                    {displayName(m.profile)}
                  </label>
                ))}
              </div>
            </>
          )}
        </fieldset>
      ) : (
        <p className="text-xs text-muted-foreground">{copy.agreements.wholeSpaceHint}</p>
      )}

      <SubmitButton className="w-full sm:w-fit sm:self-end">
        <Plus aria-hidden />
        {copy.agreements.addButton}
      </SubmitButton>
    </form>
  );
}

export function EditAgreementForm({
  lang,
  agreement,
  copy,
  onDone,
}: {
  lang: Locale;
  agreement: Agreement;
  copy: Copy;
  onDone: () => void;
}) {
  const [state, action] = useActionState(updateAgreement, initialActionState);
  useActionToast(state, onDone);

  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreement.id} />
      <Fields copy={copy} defaults={agreement} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm">{copy.common.save}</SubmitButton>
      </div>
    </form>
  );
}
