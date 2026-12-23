"use client";

import { Pencil, UserPlus } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createExternal, updateExternal } from "@/lib/actions/externals";
import { EXTERNAL_NAME_MAX, EXTERNAL_NOTE_MAX, initialActionState, type ExternalPerson } from "@/lib/types";

type Copy = Dictionary["externals"];

function PersonFields({ person, copy }: { person?: ExternalPerson; copy: Copy }) {
  const nameId = useId();
  const noteId = useId();
  return (
    <>
      <div className="flex flex-col gap-1">
        <label htmlFor={nameId} className="text-xs font-medium">
          {copy.nameLabel}
        </label>
        <Input
          id={nameId}
          name="name"
          required
          maxLength={EXTERNAL_NAME_MAX}
          defaultValue={person?.name ?? ""}
          placeholder={copy.namePlaceholder}
          className="h-8"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={noteId} className="text-xs font-medium">
          {copy.noteLabel}
        </label>
        <Textarea
          id={noteId}
          name="note"
          rows={2}
          maxLength={EXTERNAL_NOTE_MAX}
          defaultValue={person?.note ?? ""}
          placeholder={copy.notePlaceholder}
        />
      </div>
      <p className="text-xs text-muted-foreground">{copy.privacy}</p>
    </>
  );
}

/** Adds an external person. Any member can. */
export function AddExternalForm({ lang, spaceId, copy }: { lang: Locale; spaceId: string; copy: Copy }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(createExternal, initialActionState);
  useActionToast(state, () => setOpen(false));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="outline" size="sm" className="self-start">
            <UserPlus aria-hidden />
            {copy.add}
          </Button>
        }
      />
      <PopoverContent align="start" className="w-80">
        <form action={action} className="flex flex-col gap-3">
          <PopoverTitle className="text-sm">{copy.add}</PopoverTitle>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="spaceId" value={spaceId} />
          <PersonFields copy={copy} />
          <SubmitButton size="sm">{copy.save}</SubmitButton>
        </form>
      </PopoverContent>
    </Popover>
  );
}

/** Renames an external person or changes the note. Whoever added them or the space owner. */
export function EditExternalForm({ lang, person, copy }: { lang: Locale; person: ExternalPerson; copy: Copy }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateExternal, initialActionState);
  useActionToast(state, () => setOpen(false));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={`${copy.edit}: ${person.name}`} title={copy.edit}>
            <Pencil aria-hidden />
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80">
        <form action={action} className="flex flex-col gap-3">
          <PopoverTitle className="text-sm">{copy.edit}</PopoverTitle>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="externalId" value={person.id} />
          <PersonFields person={person} copy={copy} />
          <SubmitButton size="sm">{copy.save}</SubmitButton>
        </form>
      </PopoverContent>
    </Popover>
  );
}
