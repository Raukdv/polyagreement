"use client";

import { Check } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { TextDiff } from "@/components/agreements/text-diff";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { applyReviewFix } from "@/lib/actions/reviews";
import type { ReviewFix } from "@/lib/types";

/** "Apply" button: confirms with the word diff, then the server re-checks everything. */
export function ApplyFix({
  lang,
  reviewId,
  index,
  fix,
  agreementTitle,
  copy,
}: {
  lang: Locale;
  reviewId: string;
  index: number;
  fix: ReviewFix;
  agreementTitle: string;
  copy: { review: Dictionary["review"]; common: Dictionary["common"] };
}) {
  const t = copy.review;
  const field = fix.field === "title" ? t.fieldTitle : t.fieldDetails;

  return (
    <ConfirmAction
      action={applyReviewFix}
      fields={{ lang, reviewId, index: String(index) }}
      title={t.applyTitle}
      description={t.applyDescription.replace("{field}", field).replace("{agreement}", agreementTitle)}
      confirmLabel={t.applyConfirm}
      cancelLabel={copy.common.cancel}
      confirmVariant="default"
      trigger={
        <Button size="sm" variant="outline" className="w-fit">
          <Check aria-hidden />
          {t.apply}
        </Button>
      }
    >
      <p className="max-h-64 overflow-y-auto rounded-xl bg-muted/50 px-3 py-2 text-sm">
        <TextDiff before={fix.original} after={fix.text} side="both" />
      </p>
    </ConfirmAction>
  );
}
