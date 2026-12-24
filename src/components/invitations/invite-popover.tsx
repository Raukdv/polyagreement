"use client";

import { Check, Copy, Link2, Mail, UserPlus } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { toast } from "sonner";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { createInviteLink, inviteByEmail, type InviteLinkState } from "@/lib/actions/invitations";
import { initialActionState } from "@/lib/types";

type InviteCopy = Dictionary["invitations"];

/** "Invite" button for any member: by email or with a single-use link. */
export function InvitePopover({ lang, spaceId, copy }: { lang: Locale; spaceId: string; copy: InviteCopy }) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button size="sm">
            <UserPlus aria-hidden />
            {copy.invite}
          </Button>
        }
      />
      <PopoverContent align="end" className="flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-4">
        <PopoverTitle className="text-sm">{copy.inviteTitle}</PopoverTitle>
        <EmailInvite lang={lang} spaceId={spaceId} copy={copy} />
        <div aria-hidden className="h-px bg-border" />
        <LinkInvite lang={lang} spaceId={spaceId} copy={copy} />
      </PopoverContent>
    </Popover>
  );
}

function EmailInvite({ lang, spaceId, copy }: { lang: Locale; spaceId: string; copy: InviteCopy }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(inviteByEmail, initialActionState);
  useActionToast(state, () => formRef.current?.reset());

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <Label htmlFor="invite-email" className="flex items-center gap-1.5">
        <Mail className="size-3.5 text-muted-foreground" aria-hidden />
        {copy.byEmail}
      </Label>
      <div className="flex gap-2">
        <Input
          id="invite-email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="off"
          placeholder={copy.emailPlaceholder}
          aria-label={copy.emailLabel}
          className="h-9"
        />
        <SubmitButton className="h-9">{copy.send}</SubmitButton>
      </div>
      <p className="text-xs text-pretty text-muted-foreground">{copy.emailHint}</p>
    </form>
  );
}

function LinkInvite({ lang, spaceId, copy }: { lang: Locale; spaceId: string; copy: InviteCopy }) {
  const [state, action] = useActionState<InviteLinkState, FormData>(createInviteLink, initialActionState);
  const [copied, setCopied] = useState<string | null>(null);
  useActionToast(state);

  const link = state.status === "success" ? state.link : undefined;
  const expires =
    link && state.expiresAt
      ? copy.linkExpires.replace("{date}", new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(new Date(state.expiresAt)))
      : null;

  async function copyLink(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      toast.success(copy.copied);
    } catch {
      toast.error(copy.copyFailed);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex items-center gap-1.5 text-sm font-medium">
        <Link2 className="size-3.5 text-muted-foreground" aria-hidden />
        {copy.byLink}
      </p>
      {link ? (
        <div className="flex flex-col gap-2 rounded-xl bg-rb-violet-50 p-3">
          <Input
            readOnly
            value={link}
            aria-label={copy.linkLabel}
            onFocus={(event) => event.currentTarget.select()}
            className="h-9 bg-background font-mono text-xs"
          />
          <Button type="button" size="sm" onClick={() => copyLink(link)}>
            {copied === link ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copy.copy}
          </Button>
          <p className="text-xs text-pretty text-rb-violet-800">
            {copy.linkOnce} {expires}
          </p>
        </div>
      ) : (
        <p className="text-xs text-pretty text-muted-foreground">{copy.linkHint}</p>
      )}
      <form action={action}>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="spaceId" value={spaceId} />
        <SubmitButton variant="outline" size="sm" className="w-full">
          <Link2 aria-hidden />
          {copy.createLink}
        </SubmitButton>
      </form>
    </div>
  );
}
