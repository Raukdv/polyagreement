"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createSpace } from "@/lib/actions/spaces";
import { SPACE_KINDS, initialActionState } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CreateSpaceForm({ lang, copy }: { lang: Locale; copy: Dictionary["spaces"] }) {
  const [state, action] = useActionState(createSpace, initialActionState);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="space-name">{copy.name}</Label>
        <Input id="space-name" name="name" required maxLength={120} placeholder={copy.namePlaceholder} className="h-10" />
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">{copy.kind}</legend>
        <div className="grid grid-cols-3 gap-2">
          {SPACE_KINDS.map((kind, index) => (
            <label key={kind} className="cursor-pointer">
              <input type="radio" name="kind" value={kind} defaultChecked={index === 0} className="peer sr-only" />
              <span
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border text-sm transition-colors",
                  "peer-checked:border-primary peer-checked:bg-primary/10 peer-checked:text-primary",
                  "peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                )}
              >
                {copy.kinds[kind]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="space-description">{copy.description}</Label>
        <Textarea
          id="space-description"
          name="description"
          maxLength={1000}
          rows={3}
          placeholder={copy.descriptionPlaceholder}
        />
      </div>

      <SubmitButton className="h-10">{copy.createButton}</SubmitButton>
    </form>
  );
}
