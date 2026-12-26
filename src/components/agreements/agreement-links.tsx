"use client";

import { Check, OctagonPause, Plus, Waypoints, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addLink, removeLink, removeSafeWordLink } from "@/lib/actions/links";
import { canManageLinks, linksOf, otherEnd, relationFrom, suggestedRelation } from "@/lib/links";
import {
  AGREEMENT_CATEGORIES,
  LINK_RELATIONS,
  agreementHref,
  initialActionState,
  takesSafeWords,
  type Agreement,
  type AgreementLink,
  type AgreementSafeWord,
  type LinkRelation,
  type SafeWord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = {
  links: Dictionary["links"];
  safeWords: Dictionary["safeWords"];
  agreements: Dictionary["agreements"];
  common: Dictionary["common"];
};

type Props = {
  lang: Locale;
  agreement: Agreement;
  /** Every agreement of the space, to show and pick the other end. */
  agreements: Agreement[];
  links: AgreementLink[];
  /** Safe words of the space; every category but principles takes them. */
  safeWords: SafeWord[];
  currentUserId: string;
  isOwner: boolean;
  copy: Copy;
};

const canLink = canManageLinks;

/** Links of an agreement to others of the space, grouped by relation. */
export function AgreementLinks({ lang, agreement, agreements, links, safeWords, currentUserId, isOwner, copy }: Props) {
  const [adding, setAdding] = useState(false);
  const byId = new Map(agreements.map((a) => [a.id, a]));
  const mine = linksOf(links, agreement.id).filter((l) => byId.has(otherEnd(l, agreement.id)));
  const managesThis = canLink(agreement, currentUserId, isOwner);
  const linkedIds = new Set(mine.map((l) => otherEnd(l, agreement.id)));
  // Either end must be managed by the person linking.
  const targets = agreements.filter(
    (a) => a.id !== agreement.id && !linkedIds.has(a.id) && (managesThis || canLink(a, currentUserId, isOwner)),
  );

  // Safe words: linked ones, and the rest of the space for whoever manages this agreement (RLS).
  const wordById = new Map(safeWords.map((w) => [w.id, w]));
  const myWords = takesSafeWords(agreement.category)
    ? agreement.safeWords.filter((w) => wordById.has(w.safeWordId))
    : [];
  const linkedWords = new Set(myWords.map((w) => w.safeWordId));
  const wordTargets =
    takesSafeWords(agreement.category) && managesThis ? safeWords.filter((w) => !linkedWords.has(w.id)) : [];

  if (mine.length === 0 && targets.length === 0 && myWords.length === 0 && wordTargets.length === 0) return null;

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
        {!adding && (targets.length > 0 || wordTargets.length > 0) && (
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
      {(groups.length > 0 || myWords.length > 0) && (
        <dl className="flex flex-col gap-1">
          {myWords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <dt className="text-xs font-medium text-muted-foreground">{copy.safeWords.label}</dt>
              {myWords.map((link) => (
                <dd key={link.safeWordId} className="max-w-full">
                  <SafeWordChip
                    lang={lang}
                    agreement={agreement}
                    word={wordById.get(link.safeWordId)!}
                    canRemove={managesThis || link.createdBy === currentUserId}
                    copy={copy}
                  />
                </dd>
              ))}
            </div>
          )}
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
          wordTargets={wordTargets}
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
          href={agreementHref(`/${lang}/spaces/${current.space_id}`, other.category, other.id)}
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

/** A safe word on an agreement, as a tag like the people involved; its meaning on hover and on its page. */
function SafeWordChip({
  lang,
  agreement,
  word,
  canRemove,
  copy,
}: {
  lang: Locale;
  agreement: Agreement;
  word: SafeWord;
  canRemove: boolean;
  copy: Copy;
}) {
  const [state, action] = useActionState(removeSafeWordLink, initialActionState);
  useActionToast(state);
  const label = `${copy.safeWords.remove}: ${word.word}`;

  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-muted py-0.5 pr-0.5 pl-1 text-xs">
      <span className="flex size-4 shrink-0 items-center justify-center rounded-[23%] bg-rb-teal-200 text-neutral-950" aria-hidden>
        <OctagonPause className="size-3" />
      </span>
      <Link
        href={`/${lang}/spaces/${agreement.space_id}/safe-words#safe-word-${word.id}`}
        className="-my-1 min-w-0 max-w-[14rem] truncate py-1 underline-offset-4 hover:underline"
        title={`${word.word}: ${word.detail}`}
      >
        {word.word}
      </Link>
      {canRemove ? (
        <form action={action} className="contents">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="agreementId" value={agreement.id} />
          <input type="hidden" name="safeWordId" value={word.id} />
          <SubmitButton variant="ghost" size="icon-xs" className="relative size-5 shrink-0 rounded-full after:absolute after:-inset-1 after:content-['']" aria-label={label} title={label}>
            <X aria-hidden />
          </SubmitButton>
        </form>
      ) : (
        <span className="pr-1.5" />
      )}
    </span>
  );
}

type PickKind = "agreement" | "safe_words";

function AddLinkForm({
  lang,
  agreement,
  targets,
  wordTargets,
  copy,
  onDone,
}: {
  lang: Locale;
  agreement: Agreement;
  targets: Agreement[];
  /** Safe words that can still be linked (several at once). */
  wordTargets: SafeWord[];
  copy: Copy;
  onDone: () => void;
}) {
  const relationId = useId();
  const targetId = useId();
  const [state, action] = useActionState(addLink, initialActionState);
  useActionToast(state, onDone);
  const [kind, setKind] = useState<PickKind>(targets.length > 0 ? "agreement" : "safe_words");
  const [target, setTarget] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [relation, setRelation] = useState<LinkRelation>("related");
  // Until the person picks a relation, follow the suggestion for the chosen agreement.
  const [relationTouched, setRelationTouched] = useState(false);
  const bothKinds = targets.length > 0 && wordTargets.length > 0;

  function chooseTarget(id: string) {
    setTarget(id);
    const picked = targets.find((t) => t.id === id);
    if (picked && !relationTouched) setRelation(suggestedRelation(agreement.category, picked.category));
  }

  function toggleWord(id: string) {
    setWords((current) => (current.includes(id) ? current.filter((w) => w !== id) : [...current, id]));
  }

  const selectClass =
    "h-8 min-w-0 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <form action={action} className="flex flex-col gap-2 rounded-xl border border-dashed p-2.5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="agreementId" value={agreement.id} />
      <input type="hidden" name="kind" value={kind} />
      {bothKinds && (
        <div role="radiogroup" aria-label={copy.links.add} className="flex w-fit gap-1 rounded-lg bg-muted p-0.5">
          {(["agreement", "safe_words"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                kind === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {k === "agreement" ? <Waypoints className="size-3.5" aria-hidden /> : <OctagonPause className="size-3.5" aria-hidden />}
              {k === "agreement" ? copy.safeWords.pickAgreement : copy.safeWords.pickerGroup}
            </button>
          ))}
        </div>
      )}
      {kind === "agreement" ? (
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
      ) : (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs text-muted-foreground">
            {bothKinds ? copy.safeWords.pickHint : `${copy.safeWords.pickerGroup}: ${copy.safeWords.pickHint}`}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {wordTargets.map((w) => {
              const on = words.includes(w.id);
              return (
                <label
                  key={w.id}
                  title={w.detail}
                  className={cn(
                    "inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1.5 text-xs transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                    on ? "border-rb-teal-300 bg-rb-teal-100 font-medium text-rb-teal-800" : "bg-background hover:bg-muted",
                  )}
                >
                  <input
                    type="checkbox"
                    name="safeWordIds"
                    value={w.id}
                    checked={on}
                    onChange={() => toggleWord(w.id)}
                    className="sr-only"
                  />
                  {on ? (
                    <Check className="size-3.5 shrink-0" aria-hidden />
                  ) : (
                    <OctagonPause className="size-3.5 shrink-0 text-rb-teal-700" aria-hidden />
                  )}
                  <span className="truncate">{w.word}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          {copy.common.cancel}
        </Button>
        <SubmitButton size="sm" disabled={kind === "safe_words" && words.length === 0}>
          {kind === "agreement" ? <Waypoints aria-hidden /> : <OctagonPause aria-hidden />}
          {kind === "safe_words" && words.length > 1
            ? copy.safeWords.submitMany.replace("{n}", String(words.length))
            : copy.links.submit}
        </SubmitButton>
      </div>
    </form>
  );
}
