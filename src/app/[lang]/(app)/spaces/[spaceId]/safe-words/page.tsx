import { ArrowLeft, OctagonPause, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CATEGORY_META } from "@/components/agreements/category-meta";
import { ConfirmAction } from "@/components/confirm-action";
import { AddSafeWordForm, EditSafeWordForm } from "@/components/safe-words/safe-word-forms";
import { ModuleOff } from "@/components/spaces/module-off";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { deleteSafeWord } from "@/lib/actions/safe-words";
import { getSession, getSpace } from "@/lib/dal";
import { SAFE_WORDS_MAX, agreementHref, displayName } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export default async function SafeWordsPage({ params }: PageProps<"/[lang]/spaces/[spaceId]/safe-words">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<SafeWordsSkeleton />}>
        <SafeWordsView lang={lang} dict={dict} params={params} />
        <SectionTour id="safeWords" steps={dict.tours.sections.safeWords} />
      </Suspense>
    </div>
  );
}

async function SafeWordsView({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ spaceId: string }>;
}) {
  const { spaceId } = await params;
  const [space, { userId }] = await Promise.all([getSpace(lang, spaceId), getSession()]);
  if (!userId) notFound();

  const t = dict.safeWords;
  const isOwner = space.owner_id === userId;
  const spaceHref = `/${lang}/spaces/${space.id}`;
  if (!space.safeWordsEnabled) {
    return (
      <ModuleOff
        spaceHref={spaceHref}
        spaceName={space.name}
        title={dict.spaces.modules.offSafeWords}
        isOwner={isOwner}
        copy={dict.spaces.modules}
      />
    );
  }
  const words = space.safeWords;
  const full = words.length >= SAFE_WORDS_MAX;
  const nameOf = (id: string) => {
    const member = space.members.find((m) => m.user_id === id);
    return member ? displayName(member.profile) : dict.history.someone;
  };

  return (
    <>
      <Link
        href={spaceHref}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit max-w-full text-muted-foreground")}
      >
        <ArrowLeft aria-hidden />
        <span className="truncate">{space.name}</span>
      </Link>

      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-teal-100 text-rb-teal-700">
          <OctagonPause className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.title} <span className="text-muted-foreground">· {words.length}</span>
          </h1>
          <p className="text-sm text-muted-foreground">{t.hint}</p>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label={t.title} data-tour="safeWordsList" className="flex flex-col gap-3">
          {words.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card px-4 py-10 text-center text-sm text-muted-foreground">
              {t.empty}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {words.map((w) => {
                const usedIn = space.agreements.filter((a) => a.safeWords.some((s) => s.safeWordId === w.id));
                const isAuthor = w.created_by === userId;
                return (
                  <li
                    key={w.id}
                    id={`safe-word-${w.id}`}
                    className="scroll-mt-24 rounded-2xl border border-l-4 border-l-rb-teal-400 bg-card p-4 shadow-sm transition-shadow target:ring-3 target:ring-ring/50"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <h2 className="font-medium text-pretty break-words">{w.word}</h2>
                        <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{w.detail}</p>
                      </div>
                      <div className="flex shrink-0 items-center">
                        {isAuthor && <EditSafeWordForm lang={lang} safeWord={w} copy={t} />}
                        {(isAuthor || isOwner) && (
                          <ConfirmAction
                            action={deleteSafeWord}
                            fields={{ lang, safeWordId: w.id }}
                            title={t.deleteTitle.replace("{word}", w.word)}
                            description={t.deleteDescription}
                            confirmLabel={t.delete}
                            cancelLabel={dict.common.cancel}
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`${t.delete}: ${w.word}`}
                                title={t.delete}
                              >
                                <Trash2 aria-hidden />
                              </Button>
                            }
                          />
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-medium text-muted-foreground">{t.usedIn}</span>
                      {usedIn.length === 0 ? (
                        <span className="text-muted-foreground">{t.notUsed}</span>
                      ) : (
                        usedIn.map((a) => (
                          <Link
                            key={a.id}
                            href={agreementHref(spaceHref, a.category, a.id)}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-full border bg-background px-2 py-0.5 underline-offset-4 hover:underline"
                          >
                            <span className={cn("size-2 shrink-0 rounded-full", CATEGORY_META[a.category].dot)} aria-hidden />
                            <span className="sr-only">{dict.agreements.categories[a.category].label}:</span>
                            <span className="max-w-[16rem] truncate">{a.title}</span>
                          </Link>
                        ))
                      )}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{t.addedBy.replace("{name}", nameOf(w.created_by))}</p>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">{t.linkHint}</p>
        </section>

        <aside
          id="new-safe-word"
          data-tour="safeWordsNew"
          aria-labelledby="new-safe-word-title"
          className="scroll-mt-24 rounded-2xl border bg-card p-5 shadow-sm lg:sticky lg:top-20"
        >
          <div className="mb-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="new-safe-word-title" className="font-medium">
                {t.newTitle}
              </h2>
              <span className="shrink-0 text-xs text-muted-foreground">
                {t.count.replace("{n}", String(words.length)).replace("{max}", String(SAFE_WORDS_MAX))}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">{t.newHint}</p>
          </div>
          {full ? (
            <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{t.full}</p>
          ) : (
            <AddSafeWordForm lang={lang} spaceId={space.id} copy={t} />
          )}
          <p className="mt-4 flex gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-rb-teal-700" aria-hidden />
            {t.privacy}
          </p>
        </aside>
      </div>
    </>
  );
}

function SafeWordsSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      <div className="h-12 w-64 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}
