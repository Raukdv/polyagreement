"use client";

import { Plus, Sparkles, X } from "lucide-react";
import { useActionState, useId, useState } from "react";
import { STANCE_META, valueLabel } from "@/components/values/value-meta";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addValueTag, clearStance, createValueTag, removeValueTag, setStance } from "@/lib/actions/values";
import {
  displayName,
  initialActionState,
  STANCE_COMMENT_MAX,
  STANCES,
  VALUE_CATALOG,
  VALUE_LABEL_MAX,
  VALUE_TAGS_PER_PRINCIPLE,
  type Agreement,
  type SpaceMember,
  type SpaceValueTag,
  type Stance,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type Copy = Dictionary["values"];

type Props = {
  lang: Locale;
  agreement: Agreement;
  spaceId: string;
  customTags: SpaceValueTag[];
  members: SpaceMember[];
  currentUserId: string;
  copy: Copy;
};

/** Values and stances of one principle. Any member of the space can use them. */
export function PrincipleValues({ lang, agreement, spaceId, customTags, members, currentUserId, copy }: Props) {
  return (
    <div className="mt-3 flex flex-col gap-3 border-t pt-3">
      <ValueTags lang={lang} agreement={agreement} spaceId={spaceId} customTags={customTags} copy={copy} />
      <Stances lang={lang} agreement={agreement} members={members} currentUserId={currentUserId} copy={copy} />
    </div>
  );
}

/* ---------- Value tags ---------- */

function ValueTags({
  lang,
  agreement,
  spaceId,
  customTags,
  copy,
}: {
  lang: Locale;
  agreement: Agreement;
  spaceId: string;
  customTags: SpaceValueTag[];
  copy: Copy;
}) {
  const full = agreement.valueTags.length >= VALUE_TAGS_PER_PRINCIPLE;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Sparkles className="size-3.5 text-muted-foreground" aria-label={copy.tagsLabel} />
      {agreement.valueTags.map((tag) => (
        <TagChip key={tag.id} lang={lang} tagId={tag.id} label={valueLabel(tag, customTags, copy)} copy={copy} />
      ))}
      {full ? (
        <span className="text-xs text-muted-foreground">
          {copy.maxTagsReached.replace("{max}", String(VALUE_TAGS_PER_PRINCIPLE))}
        </span>
      ) : (
        <AddValue lang={lang} agreement={agreement} spaceId={spaceId} customTags={customTags} copy={copy} />
      )}
    </div>
  );
}

function TagChip({ lang, tagId, label, copy }: { lang: Locale; tagId: string; label: string; copy: Copy }) {
  const [state, action] = useActionState(removeValueTag, initialActionState);
  useActionToast(state);
  const removeLabel = copy.removeTag.replace("{label}", label);

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rb-blue-50 py-0.5 pr-0.5 pl-2 text-xs text-rb-blue-800">
      {label}
      <form action={action} className="contents">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="tagId" value={tagId} />
        <SubmitButton
          variant="ghost"
          size="icon-xs"
          className="relative size-5 rounded-full hover:bg-rb-blue-100 after:absolute after:-inset-1 after:content-['']"
          aria-label={removeLabel}
          title={removeLabel}
        >
          <X aria-hidden />
        </SubmitButton>
      </form>
    </span>
  );
}

function AddValue({
  lang,
  agreement,
  spaceId,
  customTags,
  copy,
}: {
  lang: Locale;
  agreement: Agreement;
  spaceId: string;
  customTags: SpaceValueTag[];
  copy: Copy;
}) {
  const [open, setOpen] = useState(false);
  const inputId = useId();
  const [addState, addAction] = useActionState(addValueTag, initialActionState);
  const [createState, createAction] = useActionState(createValueTag, initialActionState);
  useActionToast(addState, () => setOpen(false));
  useActionToast(createState, () => setOpen(false));

  const usedCatalog = new Set(agreement.valueTags.map((t) => t.catalog_key).filter(Boolean));
  const usedCustom = new Set(agreement.valueTags.map((t) => t.custom_tag_id).filter(Boolean));
  const catalog = VALUE_CATALOG.filter((key) => !usedCatalog.has(key));
  const custom = customTags.filter((t) => !usedCustom.has(t.id));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="xs" className="h-6 text-xs text-muted-foreground">
            <Plus aria-hidden />
            {copy.addValue}
          </Button>
        }
      />
      <PopoverContent align="start" className="flex w-80 flex-col gap-3">
        <PopoverTitle className="text-sm">{copy.addValue}</PopoverTitle>

        {catalog.length > 0 && (
          <TagOptions
            title={copy.catalog}
            options={catalog.map((key) => ({ key, label: copy.catalogLabels[key], field: "catalogKey" as const }))}
            lang={lang}
            agreementId={agreement.id}
            action={addAction}
          />
        )}
        {custom.length > 0 && (
          <TagOptions
            title={copy.spaceTags}
            options={custom.map((t) => ({ key: t.id, label: t.label, field: "customTagId" as const }))}
            lang={lang}
            agreementId={agreement.id}
            action={addAction}
          />
        )}

        <form action={createAction} className="flex flex-col gap-1.5">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="spaceId" value={spaceId} />
          <input type="hidden" name="agreementId" value={agreement.id} />
          <label htmlFor={inputId} className="text-xs font-medium text-muted-foreground">
            {copy.newTagLabel}
          </label>
          <div className="flex gap-2">
            <Input
              id={inputId}
              name="label"
              required
              maxLength={VALUE_LABEL_MAX}
              placeholder={copy.newTagPlaceholder}
              className="h-8"
            />
            <SubmitButton size="sm">{copy.create}</SubmitButton>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function TagOptions({
  title,
  options,
  lang,
  agreementId,
  action,
}: {
  title: string;
  options: { key: string; label: string; field: "catalogKey" | "customTagId" }[];
  lang: Locale;
  agreementId: string;
  action: (formData: FormData) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <form key={option.key} action={action}>
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="agreementId" value={agreementId} />
            <input type="hidden" name="catalogKey" value={option.field === "catalogKey" ? option.key : ""} />
            <input type="hidden" name="customTagId" value={option.field === "customTagId" ? option.key : ""} />
            <SubmitButton
              variant="outline"
              size="xs"
              className="rounded-full font-normal hover:border-rb-blue-300 hover:bg-rb-blue-50"
            >
              {option.label}
            </SubmitButton>
          </form>
        ))}
      </div>
    </div>
  );
}

/* ---------- Stances ---------- */

function Stances({
  lang,
  agreement,
  members,
  currentUserId,
  copy,
}: {
  lang: Locale;
  agreement: Agreement;
  members: SpaceMember[];
  currentUserId: string;
  copy: Copy;
}) {
  const mine = agreement.stances.find((s) => s.user_id === currentUserId);
  const others = agreement.stances.filter((s) => s.user_id !== currentUserId);
  const pending = members.filter(
    (m) => m.user_id !== currentUserId && !agreement.stances.some((s) => s.user_id === m.user_id),
  );
  const nameOf = (userId: string) => displayName(members.find((m) => m.user_id === userId)?.profile);

  return (
    <div className="flex flex-col gap-2">
      <MyStance key={mine?.updated_at ?? "none"} lang={lang} agreementId={agreement.id} mine={mine} copy={copy} />

      {(others.length > 0 || pending.length > 0) && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">{copy.othersTitle}</p>
          {others.length > 0 && (
            <ul className="flex flex-col gap-1">
              {others.map((s) => {
                const meta = STANCE_META[s.stance];
                const Icon = meta.icon;
                return (
                  <li key={s.user_id} className="text-xs">
                    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5", meta.chip)}>
                      <Icon className="size-3.5" aria-hidden />
                      {nameOf(s.user_id)} · {copy.stances[s.stance]}
                    </span>
                    {s.comment && (
                      <span className="ms-1.5 whitespace-pre-line break-words text-muted-foreground">“{s.comment}”</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {pending.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {copy.pending.replace("{names}", pending.map((m) => displayName(m.profile)).join(", "))}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function MyStance({
  lang,
  agreementId,
  mine,
  copy,
}: {
  lang: Locale;
  agreementId: string;
  mine: Agreement["stances"][number] | undefined;
  copy: Copy;
}) {
  // Choosing "share" saves at once; a nuance or disagreement opens a comment first.
  const [draft, setDraft] = useState<Stance | null>(null);
  const [setState, setAction] = useActionState(setStance, initialActionState);
  const [clearState, clearAction] = useActionState(clearStance, initialActionState);
  useActionToast(setState, () => setDraft(null));
  useActionToast(clearState);
  const commentId = useId();
  const selected = draft ?? mine?.stance ?? null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="me-1 text-xs font-medium">{copy.stanceTitle}</span>
        {STANCES.map((stance) => {
          const meta = STANCE_META[stance];
          const Icon = meta.icon;
          const active = selected === stance;
          const className = cn(
            "h-7 rounded-full px-2.5 text-xs font-normal",
            active ? meta.active : "text-muted-foreground",
          );
          if (stance === "share") {
            return (
              <form key={stance} action={setAction}>
                <input type="hidden" name="lang" value={lang} />
                <input type="hidden" name="agreementId" value={agreementId} />
                <input type="hidden" name="stance" value="share" />
                <input type="hidden" name="comment" value="" />
                <SubmitButton variant="outline" size="xs" aria-pressed={active} className={className}>
                  <Icon aria-hidden />
                  {copy.stances[stance]}
                </SubmitButton>
              </form>
            );
          }
          return (
            <Button
              key={stance}
              type="button"
              variant="outline"
              size="xs"
              aria-pressed={active}
              aria-expanded={draft === stance}
              className={className}
              onClick={() => setDraft(stance)}
            >
              <Icon aria-hidden />
              {copy.stances[stance]}
            </Button>
          );
        })}
        {mine && !draft && (
          <form action={clearAction}>
            <input type="hidden" name="lang" value={lang} />
            <input type="hidden" name="agreementId" value={agreementId} />
            <SubmitButton variant="ghost" size="xs" className="h-7 text-xs text-muted-foreground">
              {copy.clearStance}
            </SubmitButton>
          </form>
        )}
      </div>

      {mine?.comment && !draft && (
        <p className="text-xs whitespace-pre-line break-words text-muted-foreground">“{mine.comment}”</p>
      )}

      {draft && (
        <form action={setAction} className="flex flex-col gap-2">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="agreementId" value={agreementId} />
          <input type="hidden" name="stance" value={draft} />
          <label htmlFor={commentId} className="sr-only">
            {copy.commentLabel}
          </label>
          <Textarea
            id={commentId}
            name="comment"
            rows={2}
            maxLength={STANCE_COMMENT_MAX}
            defaultValue={mine?.stance === draft ? (mine.comment ?? "") : ""}
            placeholder={copy.commentPlaceholder}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(null)}>
              {copy.cancel}
            </Button>
            <SubmitButton size="sm">{copy.saveStance}</SubmitButton>
          </div>
        </form>
      )}
    </div>
  );
}
