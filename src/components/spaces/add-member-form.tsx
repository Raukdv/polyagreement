"use client";

import { UserPlus } from "lucide-react";
import { useActionState, useRef } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addMember } from "@/lib/actions/spaces";
import { initialActionState } from "@/lib/types";

export function AddMemberForm({
  lang,
  spaceId,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  copy: Dictionary["members"];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(addMember, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <Label htmlFor="member-email">{copy.addTitle}</Label>
      <div className="flex gap-2">
        <Input
          id="member-email"
          name="email"
          type="email"
          required
          placeholder={copy.emailPlaceholder}
          className="h-9"
        />
        <SubmitButton className="h-9" aria-label={copy.addButton}>
          <UserPlus aria-hidden />
          <span className="hidden sm:inline">{copy.addButton}</span>
        </SubmitButton>
      </div>
      <p className="text-xs text-muted-foreground">{copy.addHint}</p>
    </form>
  );
}
