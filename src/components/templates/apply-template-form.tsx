"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { TemplatePicker } from "@/components/templates/template-picker";
import type { TemplateView } from "@/content/templates";
import type { TemplateGroup, TemplateId } from "@/content/templates/catalog";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { applyTemplate } from "@/lib/actions/templates";
import { initialActionState } from "@/lib/types";

/** Template checklist inside a space: adds the ticked agreements, then goes back to the space. */
export function ApplyTemplateForm({
  lang,
  spaceId,
  templates,
  groups,
  suggested,
  existingTitles,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  templates: TemplateView[];
  groups: Record<TemplateGroup, string>;
  suggested: TemplateId[];
  existingTitles: string[];
  copy: { templates: Dictionary["templates"]; categories: Dictionary["agreements"]["categories"] };
}) {
  const router = useRouter();
  const [state, action] = useActionState(applyTemplate, initialActionState);
  const [count, setCount] = useState(0);
  const t = copy.templates;
  useActionToast(state, () => router.push(`/${lang}/spaces/${spaceId}`));

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <TemplatePicker
        templates={templates}
        groups={groups}
        suggested={suggested}
        existingTitles={existingTitles}
        onCountChange={setCount}
        copy={copy}
      />
      {count > 0 && (
        <div className="flex justify-end">
          <SubmitButton>{count === 1 ? t.addOne : t.add.replace("{n}", String(count))}</SubmitButton>
        </div>
      )}
    </form>
  );
}
