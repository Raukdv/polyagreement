import { MailOpen } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { InvitationAnswer } from "@/components/invitations/invitation-answer";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getMyInvitations } from "@/lib/dal";
import { hueFor, RAINBOW } from "@/lib/rainbow";
import { cn } from "@/lib/utils";
import { SectionTour } from "@/components/tours/tour-provider";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: `${dict.invitations.pageTitle} · ${dict.common.appName}` };
}

export default async function InvitationsPage() {
  const { lang, dict } = await getI18n();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rb-violet-100 text-rb-violet-700">
          <MailOpen className="size-6" aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{dict.invitations.pageTitle}</h1>
          <p className="text-sm text-muted-foreground">{dict.invitations.pageHint}</p>
        </div>
      </header>
      <Suspense fallback={<div className="h-32 animate-pulse rounded-2xl bg-muted" />}>
        <InvitationList lang={lang} dict={dict} />
        <SectionTour id="invitations" steps={dict.tours.sections.invitations} />
      </Suspense>
    </div>
  );
}

async function InvitationList({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const invitations = await getMyInvitations(lang);
  const copy = dict.invitations;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeZone: "UTC" });

  if (invitations.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
        {copy.empty}
      </p>
    );
  }

  return (
    <ul data-tour="invitationsList" className="flex flex-col gap-3">
      {invitations.map((invitation) => {
        const tone = RAINBOW[hueFor(invitation.spaceId)];
        return (
          <li key={invitation.id} className={cn("flex flex-col gap-3 rounded-2xl border border-l-4 bg-card p-5 shadow-sm", tone.accent)}>
            <div>
              <p className="text-xs text-muted-foreground">
                {invitation.inviterName ? copy.from.replace("{name}", invitation.inviterName) : copy.fromSomeone} ·{" "}
                {dict.spaces.kinds[invitation.spaceKind]}
              </p>
              <h2 className="text-lg font-medium text-balance">{invitation.spaceName}</h2>
              <p className="text-xs text-muted-foreground">
                {copy.expires.replace("{date}", date.format(new Date(invitation.expiresAt)))}
              </p>
            </div>
            <p className="text-sm text-pretty text-muted-foreground">{copy.joinPrivacy}</p>
            <InvitationAnswer lang={lang} copy={copy} target={{ invitationId: invitation.id }} />
          </li>
        );
      })}
    </ul>
  );
}
