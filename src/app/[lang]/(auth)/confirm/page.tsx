import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { confirmEmailLink } from "@/lib/actions/auth";
import { defaultNext, isEmailLinkType, isTokenHash, langOf, nextFromLink, withLang } from "@/lib/auth/email-links";
import { cn } from "@/lib/utils";

// The token is in the URL: don't send it to anyone in a Referer header, and keep the page out of search engines.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false, follow: false } };

type Query = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default async function ConfirmPage({ searchParams }: PageProps<"/[lang]/confirm">) {
  const { lang, dict } = await getI18n();

  return (
    <Suspense fallback={<div className="h-56 animate-pulse rounded-2xl bg-muted" />}>
      <ConfirmCard lang={lang} dict={dict} searchParams={searchParams} />
    </Suspense>
  );
}

async function ConfirmCard({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Query> }) {
  const query = await searchParams;
  const tokenHash = one(query.token_hash);
  const type = one(query.type);
  const t = dict.confirm;

  if (!isTokenHash(tokenHash) || !isEmailLinkType(type)) {
    return (
      <Card className="rounded-2xl shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">{t.invalidTitle}</CardTitle>
          <CardDescription>{t.invalidText}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href={`/${lang}/login`} className={cn(buttonVariants(), "h-10 w-full")}>
            {t.toLogin}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const linked = nextFromLink(one(query.next) ?? one(query.redirect_to)) ?? defaultNext(type, lang);
  // Straight from the email (`redirect_to`): show the page in the language the
  // link was requested in. After that, the language picked here wins.
  if (one(query.next) === undefined && langOf(linked) !== lang) {
    redirect(`/${langOf(linked)}/confirm?${new URLSearchParams({ token_hash: tokenHash, type, next: linked })}`);
  }
  const next = withLang(linked, lang);

  const copy = t.types[type];
  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">{copy.title}</CardTitle>
        <CardDescription>{copy.text}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={confirmEmailLink} className="flex flex-col gap-4">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="next" value={next} />
          <SubmitButton className="h-10">{copy.button}</SubmitButton>
          <p className="text-xs text-muted-foreground">{t.why}</p>
        </form>
      </CardContent>
    </Card>
  );
}
