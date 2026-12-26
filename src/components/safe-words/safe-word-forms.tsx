"use client";

import { OctagonPause, Pencil } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createSafeWord, updateSafeWord } from "@/lib/actions/safe-words";
import { SAFE_WORD_DETAIL_MAX, SAFE_WORD_MAX, initialActionState, type SafeWord } from "@/lib/types";

type Copy = Dictionary["safeWords"];

function SafeWordFields({ safeWord, copy }: { safeWord?: SafeWord; copy: Copy }) {
  const wordId = useId();
  const detailId = useId();
  return (
    <>
      <div className="flex flex-col gap-1">
        <label htmlFor={wordId} className="text-xs font-medium">
          {copy.wordLabel}
        </label>
        <Input
          id={wordId}
          name="word"
          required
          maxLength={SAFE_WORD_MAX}
          defaultValue={safeWord?.word ?? ""}
          placeholder={copy.wordPlaceholder}
          className="h-8"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={detailId} className="text-xs font-medium">
          {copy.detailLabel}
        </label>
        <Textarea
          id={detailId}
          name="detail"
          rows={3}
          required
          maxLength={SAFE_WORD_DETAIL_MAX}
          defaultValue={safeWord?.detail ?? ""}
          placeholder={copy.detailPlaceholder}
        />
      </div>
    </>
  );
}

/** Adds a safe word to the space. Any member can. */
export function AddSafeWordForm({ lang, spaceId, copy }: { lang: Locale; spaceId: string; copy: Copy }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(createSafeWord, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-3">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <SafeWordFields copy={copy} />
      <SubmitButton size="sm" className="self-end">
        <OctagonPause aria-hidden />
        {copy.add}
      </SubmitButton>
    </form>
  );
}

/** Changes a safe word or its detail. Only whoever wrote it (RLS checks it too). */
export function EditSafeWordForm({ lang, safeWord, copy }: { lang: Locale; safeWord: SafeWord; copy: Copy }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateSafeWord, initialActionState);
  useActionToast(state, () => setOpen(false));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={`${copy.edit}: ${safeWord.word}`} title={copy.edit}>
            <Pencil aria-hidden />
          </Button>
        }
      />
      <PopoverContent align="end" className="w-80">
        <form action={action} className="flex flex-col gap-3">
          <PopoverTitle className="text-sm">{copy.edit}</PopoverTitle>
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="safeWordId" value={safeWord.id} />
          <SafeWordFields safeWord={safeWord} copy={copy} />
          <SubmitButton size="sm">{copy.save}</SubmitButton>
        </form>
      </PopoverContent>
    </Popover>
  );
}
