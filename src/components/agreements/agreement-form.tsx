"use client";

import { Globe, Lock, Plus } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { DetailsField } from "@/components/agreements/details-field";
import { NeedsField } from "@/components/agreements/needs-field";
import { ReviewDateField } from "@/components/agreements/review-date-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createAgreement, updateAgreement } from "@/lib/actions/agreements";
import {
  AGREEMENT_VISIBILITIES,
  displayName,
  initialActionState,
  takesNeeds,
  takesParticipants,
  type Agreement,
  type AgreementCategory,
  type AgreementVisibility,
  type SpaceMember,
} from "@/lib/types";

type Copy = { agreements: Dictionary["agreements"]; common: Dictionary["common"] };

const VISIBILITY_ICONS = { space: Globe, involved: Lock } as const;

/** Whole space or only the people involved (not on principles). */
function VisibilityField({ copy, defaultValue = "space" }: { copy: Copy; defaultValue?: AgreementVisibility }) {
  const [value, setValue] = useState<AgreementVisibility>(defaultValue);
  const hintId = useId();
  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={hintId}>
      <legend className="text-sm font-medium">{copy.agreements.visibilityField}</legend>
      <div className="flex flex-wrap gap-2">
        {AGREEMENT_VISIBILITIES.map((v) => {
          const Icon = VISIBILITY_ICONS[v];
          return (
            <label
              key={v}
              className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition has-checked:border-primary has-checked:bg-primary/10"
            >
              <input
                type="radio"
                name="visibility"
                value={v}
                checked={value === v}
                onChange={() => setValue(v)}
                className="size-4 accent-primary"
              />
              <Icon className="size-3.5 text-muted-foreground" aria-hidden />
              {copy.agreements.visibility[v]}
            </label>
          );
        })}
      </div>
      <p id={hintId} className="text-xs text-muted-foreground">
        {copy.agreements.visibilityHint[value]}
      </p>
    </fieldset>
  );
}

function Fields({
  copy,
  defaults,
}: {
  copy: Copy;
  defaults?: Pick<Agreement, "title" | "description" | "needs" | "category">;
}) {
  const needsId = useId();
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
      {defaults && takesNeeds(defaults.category) && (
        <div className="flex flex-col gap-1">
          <Label htmlFor={needsId} className="text-xs text-muted-foreground">
            {copy.agreements.needsField}
          </Label>
          <NeedsField id={needsId} rows={3} defaultValue={defaults.needs ?? ""} copy={copy.agreements} />
        </div>
      )}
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
  copy: Copy & { reviewDate: Dictionary["reviewDate"] };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const detailsId = useId();
  const needsId = useId();
  const [state, action] = useActionState(createAgreement, initialActionState);
  // Bumped after each success so the visibility choice resets with the form.
  const [round, setRound] = useState(0);
  useActionToast(state, () => {
    formRef.current?.reset();
    setRound((r) => r + 1);
  });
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

      {takesNeeds(category) && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={needsId}>
            {copy.agreements.needsField}{" "}
            <span className="font-normal text-muted-foreground">({copy.common.optional})</span>
          </Label>
          <p className="-mt-0.5 text-xs text-muted-foreground">{copy.agreements.needsHint}</p>
          <NeedsField
            id={needsId}
            rows={4}
            placeholder={copy.agreements.needsExample}
            className="min-h-24"
            copy={copy.agreements}
          />
        </div>
      )}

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

      {takesParticipants(category) && <VisibilityField key={round} copy={copy} />}

      <ReviewDateField key={`review-${round}`} copy={copy.reviewDate} category={category} />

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
      {takesParticipants(agreement.category) && <VisibilityField copy={copy} defaultValue={agreement.visibility} />}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm">{copy.common.save}</SubmitButton>
      </div>
    </form>
  );
}
