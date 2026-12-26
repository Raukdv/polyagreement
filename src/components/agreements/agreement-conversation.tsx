"use client";

import { Copy, Sparkles } from "lucide-react";
import { useActionState } from "react";
import { toast } from "sonner";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { prepareConversation } from "@/lib/actions/reviews";
import { initialActionState, type ConversationMode, type ConversationPrep } from "@/lib/types";

/** What the page knows about one agreement that can be talked over with AI help. */
export type ConversationState = {
  mode: ConversationMode;
  /** The person's latest questions for this agreement, if any. */
  prep: ConversationPrep | null;
  /** The saved questions match the agreement as it reads now. */
  current: boolean;
  /** AI requests the person has left in the last 24 hours. */
  left: number;
};

type Copy = Dictionary["conversation"];

/**
 * "Prepare the conversation": open questions about an agreement with an open
 * proposal or a review due. Only the person who asked sees them.
 */
export function AgreementConversation({
  lang,
  spaceId,
  agreementId,
  state,
  copy,
}: {
  lang: Locale;
  spaceId: string;
  agreementId: string;
  state: ConversationState;
  copy: Copy;
}) {
  const [formState, action] = useActionState(prepareConversation, initialActionState);
  useActionToast(formState);
  const { mode, prep, current, left } = state;

  async function copyQuestions() {
    if (!prep) return;
    const { summary, questions } = prep.result;
    const text = [summary, "", ...questions.map((q, i) => `${i + 1}. ${q}`)].join("\n").trim();
    try {
      await navigator.clipboard.writeText(text);
      toast.success(copy.copied);
    } catch {
      toast.error(copy.copyFailed);
    }
  }

  return (
    <section
      aria-labelledby={`conversation-${agreementId}`}
      className="mt-3 flex flex-col gap-3 rounded-xl border border-rb-violet-200 bg-rb-violet-50/60 p-3"
    >
      <header className="flex items-start gap-2">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-rb-violet-700" aria-hidden />
        <div className="min-w-0">
          <h3 id={`conversation-${agreementId}`} className="text-sm font-medium">
            {copy.title}
          </h3>
          <p className="text-xs text-muted-foreground">{copy.hint[mode]}</p>
        </div>
      </header>

      {prep && (
        <div className="flex flex-col gap-2">
          {!current && <p className="text-xs font-medium text-rb-orange-800">{copy.outdated}</p>}
          {prep.result.summary && <p className="text-sm text-muted-foreground">{prep.result.summary}</p>}
          <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm marker:text-rb-violet-700">
            {prep.result.questions.map((question, i) => (
              <li key={i} className="break-words">
                {question}
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {copy.generatedOn.replace(
                "{date}",
                new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(new Date(prep.created_at)),
              )}
            </span>
            <Button type="button" variant="outline" size="xs" onClick={copyQuestions}>
              <Copy aria-hidden />
              {copy.copy}
            </Button>
          </div>
        </div>
      )}

      {(!prep || !current) && (
        <form action={action} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="spaceId" value={spaceId} />
          <input type="hidden" name="agreementId" value={agreementId} />
          <SubmitButton size="sm" disabled={left <= 0}>
            <Sparkles aria-hidden />
            {prep ? copy.regenerate : copy.generate}
          </SubmitButton>
          <span className="text-xs text-muted-foreground">
            {left > 0 ? copy.cost.replace("{left}", String(left)) : copy.noneLeft}
          </span>
        </form>
      )}

      {/* What is sent matters before asking; once there are questions, only the caveat stays. */}
      <p className="text-xs text-muted-foreground">
        {!prep || !current ? `${copy.privacy} ${copy.disclaimer}` : copy.disclaimer}
      </p>
    </section>
  );
}
