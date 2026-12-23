"use client";

import { useActionState, useId, useState } from "react";
import { RelationshipTypesField } from "@/components/spaces/relationship-types-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createSpace, updateSpace } from "@/lib/actions/spaces";
import { SPACE_KINDS, initialActionState, type RelationshipType, type SpaceKind } from "@/lib/types";
import { cn } from "@/lib/utils";

type SpaceValues = {
  name: string;
  description: string | null;
  kind: SpaceKind;
  relationship_types: RelationshipType[];
  custom_relationship_types: string[];
};

function SpaceFields({ copy, defaults }: { copy: Dictionary["spaces"]; defaults?: SpaceValues }) {
  const nameId = useId();
  const descriptionId = useId();
  const [kind, setKind] = useState<SpaceKind>(defaults?.kind ?? SPACE_KINDS[0]);

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={nameId}>{copy.name}</Label>
        <Input
          id={nameId}
          name="name"
          required
          maxLength={120}
          defaultValue={defaults?.name}
          placeholder={copy.namePlaceholder}
          className="h-10"
        />
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{copy.kind}</legend>
        <div className="grid grid-cols-3 gap-2">
          {SPACE_KINDS.map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="kind"
                value={value}
                defaultChecked={value === kind}
                onChange={() => setKind(value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border text-sm transition-colors",
                  "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                  "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                )}
              >
                {copy.kinds[value]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <RelationshipTypesField
        kind={kind}
        defaults={
          defaults ? { types: defaults.relationship_types, custom: defaults.custom_relationship_types } : undefined
        }
        copy={copy.relationshipTypes}
      />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={descriptionId}>{copy.description}</Label>
        <Textarea
          id={descriptionId}
          name="description"
          maxLength={1000}
          rows={3}
          defaultValue={defaults?.description ?? ""}
          placeholder={copy.descriptionPlaceholder}
        />
      </div>
    </>
  );
}

export function CreateSpaceForm({ lang, copy }: { lang: Locale; copy: Dictionary["spaces"] }) {
  const [state, action] = useActionState(createSpace, initialActionState);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <SpaceFields copy={copy} />
      <SubmitButton className="h-10">{copy.createButton}</SubmitButton>
    </form>
  );
}

export function EditSpaceForm({
  lang,
  spaceId,
  defaults,
  copy,
  common,
  onDone,
}: {
  lang: Locale;
  spaceId: string;
  defaults: SpaceValues;
  copy: Dictionary["spaces"];
  common: Dictionary["common"];
  onDone: () => void;
}) {
  const [state, action] = useActionState(updateSpace, initialActionState);
  useActionToast(state, onDone);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <SpaceFields copy={copy} defaults={defaults} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          {common.cancel}
        </Button>
        <SubmitButton>{common.save}</SubmitButton>
      </div>
    </form>
  );
}
