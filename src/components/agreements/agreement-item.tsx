"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { EditAgreementForm } from "@/components/agreements/agreement-form";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteAgreement } from "@/lib/actions/agreements";
import { displayName, type Agreement } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  agreement: Agreement;
  accent: string;
  canEdit: boolean;
  canDelete: boolean;
  copy: { agreements: Dictionary["agreements"]; common: Dictionary["common"] };
};

export function AgreementItem({ lang, agreement, accent, canEdit, canDelete, copy }: Props) {
  const [editing, setEditing] = useState(false);

  return (
    <li className={cn("rounded-xl border border-l-4 bg-background p-3", accent)}>
      {editing ? (
        <EditAgreementForm lang={lang} agreement={agreement} copy={copy} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-pretty break-words">{agreement.title}</p>
            {agreement.description && (
              <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground break-words">
                {agreement.description}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              {copy.agreements.by} {displayName(agreement.author)}
            </p>
          </div>
          <div className="flex shrink-0 gap-0.5">
            {canEdit && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={copy.common.edit}
                title={copy.common.edit}
                onClick={() => setEditing(true)}
              >
                <Pencil aria-hidden />
              </Button>
            )}
            {canDelete && (
              <ConfirmAction
                action={deleteAgreement}
                fields={{ lang, agreementId: agreement.id }}
                title={copy.agreements.deleteTitle}
                description={copy.agreements.deleteDescription}
                confirmLabel={copy.common.delete}
                cancelLabel={copy.common.cancel}
                trigger={
                  <Button variant="ghost" size="icon-xs" aria-label={copy.common.delete} title={copy.common.delete}>
                    <Trash2 aria-hidden />
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
    </li>
  );
}
