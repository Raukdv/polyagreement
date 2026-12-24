"use client";

import { Plus, Waypoints, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addLink, removeLink } from "@/lib/actions/links";
import { linksOf, otherEnd, relationFrom, suggestedRelation } from "@/lib/links";
import {
  AGREEMENT_CATEGORIES,
  LINK_RELATIONS,
  categorySlug,
  initialActionState,
  type Agreement,
  type AgreementLink,
  type LinkRelation,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = {
  links: Dictionary["links"];
  agreements: Dictionary["agreements"];
  common: Dictionary["common"];
};

type Props = {
  lang: Locale;
  agreement: Agreement;
  /** Every agreement of the space, to show and pick the other end. */
  agreements: Agreement[];
  links: AgreementLink[];
  currentUserId: string;
  isOwner: boolean;
  copy: Copy;
};

/** UI hint only (RLS decides): principles, author, space owner or someone involved. */
function canLink(a: Agreement, userId: string, isOwner: boolean): boolean {
  return (
    a.category === "base" ||
    (isOwner && a.visibility === "space") ||
    a.author_id === userId ||
    a.participants.some((p) => p.user_id === userId)
  );
}

/** Links of an agreement to others of the space, grouped by relation. */
export function AgreementLinks({ lang, agreement, agreements, links, currentUserId, isOwner, copy }: Props) {
  const [adding, setAdding] = useState(false);
  const byId = new Map(agreements.map((a) => [a.id, a]));
  const mine = linksOf(links, agreement.id).filter((l) => byId.has(otherEnd(l, agreement.id)));
  const managesThis = canLink(agreement, currentUserId, isOwner);
  const linkedIds = new Set(mine.map((l) => otherEnd(l, agreement.id)));
  // Either end must be managed by the person linking.
  const targets = agreements.filter(
    (a) => a.id !== agreement.id && !linkedIds.has(a.id) && (managesThis || canLink(a, currentUserId, isOwner)),
  );

  if (mine.length === 0 && targets.length === 0) return null;

  const groups = LINK_RELATIONS.map((relation) => ({
    relation,
    items: mine.filter((l) => relationFrom(l, agreement.id) === relation),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Waypoints className="size-3.5" aria-hidden />
          {copy.links.label}
        </span>
        {!adding && targets.length > 0 && (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={copy.links.add}
            title={copy.links.add}
            onClick={() => setAdding(true)}
          >
            <Plus aria-hidden />
          </Button>
        )}
      </div>
      {groups.length > 0 && (
        <dl className="flex flex-col gap-1">
          {groups.map(({ relation, items }) => (
            <div key={relation} className="flex flex-wrap items-center gap-1.5">
              <dt className="text-xs font-medium text-muted-foreground">{copy.links.relations[relation]}</dt>
              {items.map((link) => {
                const other = byId.get(otherEnd(link, agreement.id))!;
                return (
                  <dd key={link.id}>
                    <LinkChip
                      lang={lang}
                      link={link}
                      current={agreement}
                      other={other}
                      canRemove={
                        managesThis || canLink(other, currentUserId, isOwner) || link.created_by === currentUserId
                      }
                      copy={copy}
                    />
                  </dd>
                );
              })}
            </div>
          ))}
        </dl>
      )}
      {adding && (
        <AddLinkForm
          lang={lang}
          agreement={agreement}
          targets={targets}
          copy={copy}
          onDone={() => setAdding(false)}
        />
      )}
    </div>
  );
}

function LinkChip({
  lang,
  link,
  current,
  other,
  canRemove,
  copy,
}: {
  lang: Locale;
  link: AgreementLink;
  current: Agreement;
  other: Agreement;
  canRemove: boolean;
  copy: Copy;
}) {
  const [state, action] = useActionState(removeLink, initialActionState);
  useActionToast(state);
  const anchor = `#agreement-${other.id}`;
  const label = `${copy.links.remove}: ${other.title}`;
  // -my-1 py-1: a 24 px tall tap target without making the chip taller.
  const className = "-my-1 max-w-[16rem] truncate py-1 underline-offset-4 hover:underline";
  const meta = CATEGORY_META[other.category];

  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-background py-0.5 pr-0.5 pl-2 text-xs">
      <span className={cn("size-2 shrink-0 rounded-full", meta.dot)} aria-hidden />
      <span className="sr-only">{copy.agreements.categories[other.category].label}:</span>
      {/* Same page: a plain anchor so :target highlights the agreement. */}
      {other.category === current.category ? (
        <a href={anchor} className={className} title={other.title}>
          {other.title}
        </a>
      ) : (
        <Link
          href={`/${lang}/spaces/${current.space_id}/${categorySlug(other.category)}${anchor}`}
          className={className}
          title={other.title}
        >
          {other.title}
        </Link>
      )}
      {canRemove ? (
        <form action={action} className="contents">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="linkId" value={link.id} />
          <SubmitButton variant="ghost" size="icon-xs" className="relative size-5 rounded-full after:absolute after:-inset-1 after:content-['']" aria-label={label} title={label}>
            <X aria-hidden />
          </SubmitButton>
        </form>
      ) : (
        <span className="pr-1.5" />
      )}
    </span>
  );
}

function AddLinkForm({
  lang,
  agreement,
  targets,
  copy,
  onDone,
}: {
  lang: Locale;
  agreement: Agreement;
  targets: Agreement[];
  copy: Copy;
  onDone: () => void;
}) {
  const relationId = useId();
  const targetId = useId();
  const [state, action] = useActionState(addLink, initialActionState);
  useActionToast(state, onDone);
  const [target, setTarget] = useState("");
  const [relation, setRelation] = useState<LinkRelation>("related");
  // Until the person picks a relation, follow the suggestion for the chosen agreement.
  const [relationTouched, setRelationTouched] = useState(false);

  function chooseTarget(id: string) {
    setTarget(id);
    const picked = targets.find((t) => t.id === id);
    if (picked && !relationTouched) setRelation(suggestedRelation(agreement.category, picked.category));
  }

  const selectClass =
    "h-8 min-w-0 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <form action={action} className="flex flex-col gap-2 rounded-xl border border-dashed p-2.5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreement.id} />
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={relationId} className="sr-only">
          {copy.links.relationLabel}
        </label>
        <select
          id={relationId}
          name="relation"
          value={relation}
          onChange={(e) => {
            setRelation(e.target.value as LinkRelation);
            setRelationTouched(true);
          }}
          className={cn(selectClass, "shrink-0")}
        >
          {LINK_RELATIONS.map((r) => (
            <option key={r} value={r}>
              {copy.links.relations[r]}
            </option>
          ))}
        </select>
        <label htmlFor={targetId} className="sr-only">
          {copy.links.targetLabel}
        </label>
        <select
          id={targetId}
          name="targetId"
          required
          value={target}
          onChange={(e) => chooseTarget(e.target.value)}
          className={cn(selectClass, "flex-1 basis-48")}
        >
          <option value="" disabled>
            {copy.links.choose}
          </option>
          {AGREEMENT_CATEGORIES.map((category) => {
            const inCategory = targets.filter((t) => t.category === category);
            if (inCategory.length === 0) return null;
            return (
              <optgroup key={category} label={copy.agreements.categories[category].label}>
                {inCategory.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm">
          <Waypoints aria-hidden />
          {copy.links.submit}
        </SubmitButton>
      </div>
    </form>
  );
}
