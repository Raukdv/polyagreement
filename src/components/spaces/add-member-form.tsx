"use client";

import { UserPlus } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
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
  onAdded,
}: {
  lang: Locale;
  spaceId: string;
  copy: Dictionary["members"];
  onAdded?: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(addMember, initialActionState);
  useActionToast(state, () => {
    formRef.current?.reset();
    onAdded?.();
  });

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

/** "Add person" button that opens the add-by-email form. Space owner only. */
export function AddMemberPopover({
  lang,
  spaceId,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  copy: Dictionary["members"];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button size="sm">
            <UserPlus aria-hidden />
            {copy.addTitle}
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80">
        <PopoverTitle className="sr-only">{copy.addTitle}</PopoverTitle>
        <AddMemberForm lang={lang} spaceId={spaceId} copy={copy} onAdded={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
