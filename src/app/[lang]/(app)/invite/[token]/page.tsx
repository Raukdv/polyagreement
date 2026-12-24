import { MailOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InvitationAnswer } from "@/components/invitations/invitation-answer";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getInviteLink } from "@/lib/dal";
import { INVITE_TOKEN_RE } from "@/lib/invitations";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  // The token is in the URL: never send it to other sites as a referrer.
  return { title: `${dict.invitations.linkTitle} · ${dict.common.appName}`, referrer: "no-referrer" };
}

export default async function InviteLinkPage({ params }: PageProps<"/[lang]/invite/[token]">) {
  const { lang, dict } = await getI18n();

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 pt-6">
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-sm">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-rb-violet-100 text-rb-violet-700">
          <MailOpen className="size-6" aria-hidden />
        </span>
        <h1 className="text-xl font-semibold tracking-tight">{dict.invitations.linkTitle}</h1>
        <Suspense fallback={<div className="h-20 animate-pulse rounded-xl bg-muted" />}>
          <InviteLink lang={lang} dict={dict} params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function InviteLink({
  lang,
  dict,
  params,
}: {
  lang: Locale;
  dict: Dictionary;
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const copy = dict.invitations;
  const info = INVITE_TOKEN_RE.test(token) ? await getInviteLink(lang, token) : ({ status: "not_found" } as const);

  if (info.status === "valid") {
    const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });
    return (
      <>
        <p className="text-pretty">
          {(info.inviterName ? copy.linkValid.replace("{name}", info.inviterName) : copy.linkValidSomeone).replace(
            "{space}",
            info.spaceName,
          )}
        </p>
        <p className="text-sm text-pretty text-muted-foreground">
          {dict.spaces.kinds[info.spaceKind]} · {copy.expires.replace("{date}", date.format(new Date(info.expiresAt)))}
        </p>
        <p className="text-sm text-pretty text-muted-foreground">{copy.joinPrivacy}</p>
        <InvitationAnswer lang={lang} copy={copy} target={{ token }} />
      </>
    );
  }

  if (info.status === "already_member") {
    return (
      <>
        <p className="text-sm text-muted-foreground">{copy.linkAlreadyMember}</p>
        <Link href={`/${lang}/spaces/${info.spaceId}`} className={buttonVariants({ className: "w-fit" })}>
          {copy.openSpace}
        </Link>
      </>
    );
  }

  const message = {
    expired: copy.linkExpired,
    used: copy.linkUsed,
    cancelled: copy.linkCancelled,
    not_found: copy.linkNotFound,
    not_authenticated: copy.linkNotFound,
  }[info.status];

  return (
    <>
      <p className="text-sm text-pretty text-muted-foreground">{message}</p>
      <Link href={`/${lang}/spaces`} className={buttonVariants({ variant: "outline", className: "w-fit" })}>
        {copy.goSpaces}
      </Link>
    </>
  );
}
