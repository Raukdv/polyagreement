"use client";

import { ArrowLeft, ArrowRight, ListChecks, Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { ANSWER_META } from "@/components/rounds/answer-meta";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { answerRound } from "@/lib/actions/rounds";
import {
  initialActionState,
  ROUND_ANSWERS,
  ROUND_COMMENT_MAX,
  type AgreementCategory,
  type RoundAnswerValue,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export type StepperItem = {
  id: string;
  title: string;
  description: string | null;
  needs: string | null;
  category: AgreementCategory;
  href: string;
};

type Mine = Record<string, { answer: RoundAnswerValue; comment: string | null }>;
type Copy = Dictionary["round"];

/**
 * One agreement at a time: the person's agreements in this round, with the
 * three answers and an optional comment. After each answer it moves on to
 * the next one still unanswered; the list shows every answer to change it.
 */
export function RoundStepper({
  lang,
  roundId,
  items,
  mine,
  categoryLabels,
  needsLabel,
  copy,
}: {
  lang: Locale;
  roundId: string;
  items: StepperItem[];
  mine: Mine;
  categoryLabels: Record<AgreementCategory, string>;
  needsLabel: string;
  copy: Copy;
}) {
  const [current, setCurrent] = useState<string | null>(() => items.find((i) => !mine[i.id])?.id ?? null);
  const [state, action] = useActionState(answerRound, initialActionState);
  const sent = useRef<string | null>(null);
  const commentId = useId();

  useActionToast(state, () => {
    const from = items.findIndex((i) => i.id === sent.current);
    const open = (i: StepperItem) => !mine[i.id] && i.id !== sent.current;
    const next = items.slice(from + 1).find(open) ?? items.slice(0, Math.max(from, 0)).find(open);
    setCurrent(next?.id ?? null);
  });

  const done = items.filter((i) => mine[i.id]).length;
  const index = items.findIndex((i) => i.id === current);
  const item = index >= 0 ? items[index] : null;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">
          {item
            ? copy.current.replace("{n}", String(index + 1)).replace("{total}", String(items.length))
            : copy.yourAnswers}
        </h2>
        <span className="text-xs text-muted-foreground">
          {copy.progress.replace("{done}", String(done)).replace("{total}", String(items.length))}
        </span>
      </header>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={done}
        aria-label={copy.progress.replace("{done}", String(done)).replace("{total}", String(items.length))}
      >
        <div
          className="h-full rounded-full bg-rb-teal-600 transition-[width]"
          style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }}
        />
      </div>

      {item ? (
        <form
          key={item.id}
          action={action}
          onSubmit={() => {
            sent.current = item.id;
          }}
          className="flex flex-col gap-3"
        >
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="roundId" value={roundId} />
          <input type="hidden" name="agreementId" value={item.id} />

          <div className={cn("flex flex-col gap-1.5 rounded-xl border border-l-4 p-3", CATEGORY_META[item.category].accent)}>
            <span
              className={cn(
                "w-fit rounded-full px-2 py-0.5 text-[0.7rem] font-medium",
                CATEGORY_META[item.category].chip,
              )}
            >
              {categoryLabels[item.category]}
            </span>
            <p className="font-medium break-words">{item.title}</p>
            {item.description && (
              <p className="line-clamp-6 text-sm break-words whitespace-pre-line text-muted-foreground">
                {item.description}
              </p>
            )}
            {item.needs && (
              <div className="rounded-lg bg-muted/60 px-3 py-2">
                <p className="text-xs font-medium">{needsLabel}</p>
                <p className="mt-0.5 line-clamp-4 text-sm break-words whitespace-pre-line text-muted-foreground">
                  {item.needs}
                </p>
              </div>
            )}
            <Link href={item.href} className="w-fit text-xs text-muted-foreground underline underline-offset-4">
              {copy.openAgreement}
            </Link>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={commentId} className="text-sm font-medium">
              {copy.commentLabel}
            </label>
            <Textarea
              id={commentId}
              name="comment"
              rows={2}
              maxLength={ROUND_COMMENT_MAX}
              defaultValue={mine[item.id]?.comment ?? ""}
              placeholder={copy.commentPlaceholder}
            />
          </div>

          <AnswerButtons selected={mine[item.id]?.answer ?? null} copy={copy} />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={index === 0}
              onClick={() => setCurrent(items[index - 1]?.id ?? null)}
            >
              <ArrowLeft aria-hidden />
              {copy.previous}
            </Button>
            <div className="flex flex-wrap items-center gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCurrent(null)}>
                <ListChecks aria-hidden />
                {copy.yourAnswers}
              </Button>
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrent(items[(index + 1) % items.length].id)}
                >
                  {copy.skip}
                  <ArrowRight aria-hidden />
                </Button>
              )}
            </div>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          {done === items.length && <p className="text-sm text-muted-foreground">{copy.allDone}</p>}
          <ul className="flex flex-col gap-1.5">
            {items.map((i) => {
              const answer = mine[i.id];
              const meta = answer ? ANSWER_META[answer.answer] : null;
              return (
                <li key={i.id} className="flex items-start gap-2 rounded-lg px-1.5 py-1 text-sm">
                  <span
                    className={cn("mt-[0.45rem] size-1.5 shrink-0 rounded-full", CATEGORY_META[i.category].dot)}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words">{i.title}</span>
                    {answer?.comment && (
                      <span className="block text-xs break-words text-muted-foreground">«{answer.comment}»</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 shrink-0 rounded-full px-1.5 py-px text-[0.7rem] font-medium",
                      meta ? meta.chip : "bg-muted text-muted-foreground",
                    )}
                  >
                    {answer ? copy.answers[answer.answer] : copy.groups.pending}
                  </span>
                  <Button type="button" variant="ghost" size="xs" onClick={() => setCurrent(i.id)}>
                    {answer ? copy.change : copy.continue}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

/** The three answers; only the one being sent shows the spinner. */
function AnswerButtons({ selected, copy }: { selected: RoundAnswerValue | null; copy: Copy }) {
  const { pending, data } = useFormStatus();
  const sending = pending ? data?.get("answer") : null;
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {ROUND_ANSWERS.map((answer) => {
        const meta = ANSWER_META[answer];
        const Icon = meta.icon;
        return (
          <Button
            key={answer}
            type="submit"
            name="answer"
            value={answer}
            variant="outline"
            disabled={pending}
            aria-pressed={selected === answer}
            className={cn("h-auto justify-center py-2.5", meta.button, selected === answer && meta.selected)}
          >
            {sending === answer ? <Loader2 className="animate-spin" aria-hidden /> : <Icon aria-hidden />}
            {copy.answers[answer]}
          </Button>
        );
      })}
    </div>
  );
}
