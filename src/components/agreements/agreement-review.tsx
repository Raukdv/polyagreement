"use client";

import { CalendarCheck, CalendarClock, CalendarPlus, FlaskConical } from "lucide-react";
import { useActionState, useState, type ReactElement } from "react";
import { ReviewDateField } from "@/components/agreements/review-date-field";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { markReviewed, setReviewDate } from "@/lib/actions/agreements";
import { formatDay } from "@/lib/day";
import { initialActionState, reviewedByAuthor, type Agreement } from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = { reviewDate: Dictionary["reviewDate"]; common: Dictionary["common"] };

const chipClass = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";

/**
 * Review date of an agreement: "review on …" / "trial until …", or "to
 * review" once the date arrived. Its author sets, changes or removes the
 * date, and closes the review of principles and single-person agreements
 * (the others close it by confirming the agreement again).
 */
export function AgreementReview({
  lang,
  agreement,
  isAuthor,
  copy,
}: {
  lang: Locale;
  agreement: Agreement;
  isAuthor: boolean;
  copy: Copy;
}) {
  const t = copy.reviewDate;
  const { reviewOn, isTrial, reviewPending } = agreement;
  if (!reviewOn && !isAuthor) return null;

  if (reviewPending && reviewOn) {
    const byAuthor = reviewedByAuthor(agreement);
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span className={cn(chipClass, "bg-rb-orange-100 text-rb-orange-800")}>
          {isTrial ? <FlaskConical className="size-3.5" aria-hidden /> : <CalendarClock className="size-3.5" aria-hidden />}
          {isTrial ? t.trialEnded : t.due}
          <span className="font-normal">· {formatDay(lang, reviewOn)}</span>
        </span>
        <span className="text-xs text-muted-foreground">{byAuthor ? t.dueHintAuthor : t.dueHint}</span>
        {isAuthor && byAuthor && <MarkReviewed lang={lang} agreementId={agreement.id} label={t.markDone} />}
      </span>
    );
  }

  const label = reviewOn
    ? (isTrial ? t.trialUntil : t.reviewOn).replace("{date}", formatDay(lang, reviewOn))
    : null;
  const Icon = isTrial ? FlaskConical : CalendarClock;

  if (!isAuthor) {
    return (
      <span className={cn(chipClass, isTrial ? "bg-rb-violet-100 text-rb-violet-800" : "bg-muted text-muted-foreground")}>
        <Icon className="size-3.5" aria-hidden />
        {label}
      </span>
    );
  }

  return (
    <ReviewDateEditor
      lang={lang}
      agreement={agreement}
      copy={copy}
      trigger={
        label ? (
          <button
            type="button"
            title={t.edit}
            className={cn(
              chipClass,
              "outline-none transition hover:brightness-95 focus-visible:ring-3 focus-visible:ring-ring/50",
              isTrial ? "bg-rb-violet-100 text-rb-violet-800" : "bg-muted text-muted-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {label}
            <span className="sr-only">: {t.edit}</span>
          </button>
        ) : (
          <Button type="button" variant="ghost" size="xs" className="text-muted-foreground">
            <CalendarPlus aria-hidden />
            {t.add}
          </Button>
        )
      }
    />
  );
}

function ReviewDateEditor({
  lang,
  agreement,
  copy,
  trigger,
}: {
  lang: Locale;
  agreement: Agreement;
  copy: Copy;
  trigger: ReactElement;
}) {
  const t = copy.reviewDate;
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(setReviewDate, initialActionState);
  useActionToast(state, () => setOpen(false));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={trigger} />
      <PopoverContent align="start" className="flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-3">
        <PopoverTitle className="sr-only">{t.field}</PopoverTitle>
        <form action={action} className="flex flex-col gap-3">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="agreementId" value={agreement.id} />
          <ReviewDateField
            copy={t}
            category={agreement.category}
            defaultValue={agreement.reviewOn}
            defaultTrial={agreement.isTrial}
          />
          <div className="flex flex-wrap justify-end gap-2">
            {agreement.reviewOn && (
              <Button
                type="submit"
                name="clear"
                value="1"
                formNoValidate
                variant="ghost"
                size="sm"
                className="mr-auto text-muted-foreground"
              >
                {t.remove}
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              {copy.common.cancel}
            </Button>
            <SubmitButton size="sm">{t.save}</SubmitButton>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function MarkReviewed({ lang, agreementId, label }: { lang: Locale; agreementId: string; label: string }) {
  const [state, action] = useActionState(markReviewed, initialActionState);
  useActionToast(state);
  return (
    <form action={action}>
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreementId} />
      <SubmitButton size="xs" variant="outline">
        <CalendarCheck aria-hidden />
        {label}
      </SubmitButton>
    </form>
  );
}
