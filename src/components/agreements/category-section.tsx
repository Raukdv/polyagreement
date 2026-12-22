import { AddAgreementForm } from "@/components/agreements/agreement-form";
import { AgreementItem } from "@/components/agreements/agreement-item";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { Agreement, AgreementCategory, SpaceMember } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  dict: Dictionary;
  spaceId: string;
  category: AgreementCategory;
  agreements: Agreement[];
  members: SpaceMember[];
  currentUserId: string;
  isOwner: boolean;
};

export function CategorySection({ lang, dict, spaceId, category, agreements, members, currentUserId, isOwner }: Props) {
  const meta = CATEGORY_META[category];
  const Icon = meta.icon;
  const copy = dict.agreements.categories[category];
  const formCopy = { agreements: dict.agreements, common: dict.common };
  const itemCopy = { ...formCopy, notes: dict.notes, participants: dict.participants };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm">
      <header className="flex items-start gap-3">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", meta.chip)}>
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="font-medium">
            {copy.label} <span className="text-muted-foreground">· {agreements.length}</span>
          </h2>
          <p className="text-xs text-muted-foreground">{copy.hint}</p>
        </div>
      </header>

      {agreements.length === 0 ? (
        <p className="rounded-xl border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
          {dict.agreements.empty}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {agreements.map((agreement) => {
            const isAuthor = agreement.author_id === currentUserId;
            return (
              <AgreementItem
                key={agreement.id}
                lang={lang}
                agreement={agreement}
                accent={meta.accent}
                canEdit={isAuthor}
                canDelete={isAuthor || isOwner}
                members={members}
                currentUserId={currentUserId}
                isOwner={isOwner}
                copy={itemCopy}
              />
            );
          })}
        </ul>
      )}

      <AddAgreementForm lang={lang} spaceId={spaceId} category={category} copy={formCopy} />
    </section>
  );
}
