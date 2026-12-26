"use client";

import { CircleCheck, Waypoints, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useMemo, useSyncExternalStore } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { addLink } from "@/lib/actions/links";
import { RAINBOW } from "@/lib/rainbow";
import { initialActionState, type AgreementCategory, type LinkRelation } from "@/lib/types";
import { cn } from "@/lib/utils";

type End = { id: string; title: string; category: AgreementCategory; href: string };

export type LinkSuggestionView = {
  /** "fromId:toId", stable across renders (what gets dismissed). */
  key: string;
  from: End;
  to: End;
  /** How "from" relates to "to", as the links section words it. */
  relation: LinkRelation;
  reason: string;
  /** The two agreements are linked now (by this suggestion or by hand). */
  linked: boolean;
  /** UI hint only (RLS decides): the person manages one of the two. */
  allowed: boolean;
};

type Copy = { review: Dictionary["review"]; links: Dictionary["links"] };

/* Dismissed suggestions live in this browser only, per review. */
const CHANGE_EVENT = "polyagreement:dismissed-links";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readStorage(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function useDismissed(reviewId: string) {
  const storageKey = `polyagreement:dismissed-links:${reviewId}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => readStorage(storageKey),
    () => "",
  );
  const dismissed = useMemo(() => {
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []);
    } catch {
      return new Set<string>();
    }
  }, [raw]);

  const save = (next: Set<string>) => {
    try {
      if (next.size) window.localStorage.setItem(storageKey, JSON.stringify([...next]));
      else window.localStorage.removeItem(storageKey);
    } catch {
      // Private mode or storage full: the choice lasts until the page reloads at most.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return {
    dismissed,
    dismiss: (key: string) => save(new Set([...dismissed, key])),
    restore: () => save(new Set()),
  };
}

/**
 * Links the AI review proposes between agreements: link each one that makes
 * sense (the usual link rules apply) or dismiss it.
 */
export function LinkSuggestions({
  lang,
  reviewId,
  suggestions,
  copy,
}: {
  lang: Locale;
  reviewId: string;
  suggestions: LinkSuggestionView[];
  copy: Copy;
}) {
  const t = copy.review;
  const { dismissed, dismiss, restore } = useDismissed(reviewId);
  const visible = suggestions.filter((s) => s.linked || !dismissed.has(s.key));
  const hidden = suggestions.length - visible.length;
  const pending = visible.filter((s) => !s.linked).length;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <span className={cn("size-2 rounded-full", RAINBOW.green.dot)} aria-hidden />
        {t.linksTitle} <span className="text-muted-foreground">· {suggestions.length}</span>
      </h2>
      <p className="text-xs text-muted-foreground">{t.linksHint}</p>
      {visible.length > 0 && (
        <ul className="flex flex-col gap-2">
          {visible.map((suggestion) => (
            <SuggestionRow
              key={suggestion.key}
              lang={lang}
              suggestion={suggestion}
              onDismiss={() => dismiss(suggestion.key)}
              copy={copy}
            />
          ))}
        </ul>
      )}
      {pending === 0 && hidden > 0 && <p className="text-sm text-muted-foreground">{t.linksAllDone}</p>}
      {hidden > 0 && (
        <Button type="button" variant="ghost" size="sm" className="w-fit text-muted-foreground" onClick={restore}>
          {t.linksRestore.replace("{count}", String(hidden))}
        </Button>
      )}
    </section>
  );
}

function SuggestionRow({
  lang,
  suggestion,
  onDismiss,
  copy,
}: {
  lang: Locale;
  suggestion: LinkSuggestionView;
  onDismiss: () => void;
  copy: Copy;
}) {
  const t = copy.review;
  const [state, action] = useActionState(addLink, initialActionState);
  useActionToast(state);

  return (
    <li className={cn("flex flex-col gap-2 rounded-2xl border border-l-4 bg-card p-4 shadow-sm", RAINBOW.green.accent)}>
      <div className="flex flex-wrap items-center gap-1.5">
        <EndChip end={suggestion.from} />
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Waypoints className="size-3" aria-hidden />
          {copy.links.relations[suggestion.relation].toLocaleLowerCase(lang)}
        </span>
        <EndChip end={suggestion.to} />
      </div>
      {suggestion.reason && <p className="text-sm break-words">{suggestion.reason}</p>}
      {suggestion.linked ? (
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-rb-green-100 px-2 py-0.5 text-xs font-medium text-rb-green-800">
          <CircleCheck className="size-3.5" aria-hidden />
          {t.linkDone}
        </span>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {suggestion.allowed ? (
            <form action={action}>
              <input type="hidden" name="lang" value={lang} />
              <input type="hidden" name="agreementId" value={suggestion.from.id} />
              <input type="hidden" name="targetId" value={suggestion.to.id} />
              <input type="hidden" name="relation" value={suggestion.relation} />
              <SubmitButton size="sm">
                <Waypoints aria-hidden />
                {t.linkAdd}
              </SubmitButton>
            </form>
          ) : (
            <p className="text-xs text-muted-foreground">{t.linkCannot}</p>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
            <X aria-hidden />
            {t.linkDismiss}
          </Button>
        </div>
      )}
    </li>
  );
}

function EndChip({ end }: { end: End }) {
  const meta = CATEGORY_META[end.category];
  return (
    <Link
      href={end.href}
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium underline-offset-4 hover:underline",
        meta.chip,
      )}
    >
      <meta.icon className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{end.title}</span>
    </Link>
  );
}
