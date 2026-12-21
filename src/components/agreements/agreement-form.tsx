"use client";

import { Plus } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createAgreement, updateAgreement } from "@/lib/actions/agreements";
import { initialActionState, type Agreement, type AgreementCategory } from "@/lib/types";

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
      <Textarea
        name="description"
        maxLength={4000}
        rows={3}
        defaultValue={defaults?.description ?? ""}
        placeholder={copy.agreements.detailsPlaceholder}
        aria-label={copy.agreements.detailsField}
      />
    </>
  );
}

export function AddAgreementForm({
  lang,
  spaceId,
  category,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  category: AgreementCategory;
  copy: Copy;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(createAgreement, initialActionState);
  useActionToast(state, () => {
    formRef.current?.reset();
    setOpen(false);
  });

  if (!open) {
    return (
      <Button variant="ghost" size="sm" className="w-fit text-muted-foreground" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        {copy.agreements.addButton}
      </Button>
    );
  }

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2 rounded-xl border bg-background p-3">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <input type="hidden" name="category" value={category} />
      <Fields copy={copy} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm">{copy.agreements.addButton}</SubmitButton>
      </div>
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
