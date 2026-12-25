"use client";

import { MailOpen } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { ConsentCheckbox } from "@/components/legal/consent-checkbox";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { login, requestPasswordReset, resetPassword, signup } from "@/lib/actions/auth";
import { inviteNext } from "@/lib/invitations";
import { initialActionState } from "@/lib/types";

type Props = { lang: Locale; auth: Dictionary["auth"] };

/** Keeps an invitation link across the login and signup pages. */
function withNext(path: string, next: string | null): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

/** Hidden "come back here" field plus a short note, when arriving from an invitation link. */
function InviteNext({ next, hint }: { next: string; hint: string }) {
  return (
    <>
      <input type="hidden" name="next" value={next} />
      <p className="flex items-start gap-2 rounded-xl bg-rb-violet-50 px-3 py-2 text-sm text-rb-violet-800" role="status">
        <MailOpen className="mt-0.5 size-4 shrink-0" aria-hidden />
        {hint}
      </p>
    </>
  );
}

function Field({ id, label, ...input }: { id: string; label: string } & React.ComponentProps<"input">) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} className="h-10" {...input} />
    </div>
  );
}

export function LoginForm({ lang, auth, forgotLabel }: Props & { forgotLabel: string }) {
  const [state, action] = useActionState(login, initialActionState);
  useActionToast(state);

  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  // "callback": /auth/callback failed; "link" / "expired": the confirm page button;
  // "oauth": back from Google without a session.
  const callbackError =
    errorParam === "callback" || errorParam === "link" || errorParam === "expired" || errorParam === "oauth";
  const next = inviteNext(searchParams.get("next"));
  // Back from "Delete my account" in Profile.
  const accountDeleted = searchParams.get("deleted") === "1";
  const linkHandled = useRef(false);
  useEffect(() => {
    if (linkHandled.current) return;
    // Supabase puts the outcome of an email link in the URL hash (#error_code=… or
    // #message=…); the callback route can't see it, so it lands here.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const errorCode = errorParam === "expired" ? "otp_expired" : (hash.get("error_code") ?? hash.get("error"));
    if (!callbackError && !errorCode && !accountDeleted) return;
    linkHandled.current = true;
    if (accountDeleted) {
      toast.success(auth.accountDeleted, { duration: 8000 });
    } else if (errorParam === "oauth") {
      toast.error(auth.googleError);
    } else if (errorCode === "otp_expired") {
      toast.error(auth.linkExpired, { description: auth.linkExpiredHint, duration: 12000 });
    } else if (!errorCode && hash.get("message")) {
      toast.success(auth.emailChangeHalf, { duration: 12000 });
    } else {
      toast.error(auth.callbackError);
    }
    // Drop the error from the address bar so a reload doesn't show it again.
    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    url.searchParams.delete("deleted");
    url.hash = "";
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [callbackError, errorParam, accountDeleted, auth]);

  return (
    <div className="flex flex-col gap-4">
      <GoogleSignIn lang={lang} next={next} label={auth.googleButton} divider={auth.orEmail} />
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="lang" value={lang} />
        {next && <InviteNext next={next} hint={auth.inviteHint} />}
        <Field id="email" label={auth.email} type="email" autoComplete="email" required />
        <div className="flex flex-col gap-1.5">
          <Field id="password" label={auth.password} type="password" autoComplete="current-password" required />
          <Link
            href={`/${lang}/forgot-password`}
            className="w-fit self-end py-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            {forgotLabel}
          </Link>
        </div>
        <SubmitButton className="mt-2 h-10">{auth.loginButton}</SubmitButton>
        <p className="text-center text-sm text-muted-foreground">
          {auth.noAccount}{" "}
          <Link href={withNext(`/${lang}/signup`, next)} className="font-medium text-primary hover:underline">
            {auth.goSignup}
          </Link>
        </p>
      </form>
    </div>
  );
}

export function SignupForm({ lang, auth, legal }: Props & { legal: Dictionary["legal"] }) {
  const [state, action] = useActionState(signup, initialActionState);
  useActionToast(state);
  const next = inviteNext(useSearchParams().get("next"));

  if (state.status === "success") {
    return (
      <div className="rounded-xl border bg-primary/5 p-4 text-sm text-pretty" role="status">
        {state.message}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <GoogleSignIn lang={lang} next={next} label={auth.googleButton} divider={auth.orEmail} />
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="lang" value={lang} />
        {next && <InviteNext next={next} hint={auth.inviteHint} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="first_name" label={auth.firstName} autoComplete="given-name" required maxLength={80} />
          <Field id="last_name" label={auth.lastName} autoComplete="family-name" maxLength={80} />
        </div>
        <Field id="email" label={auth.email} type="email" autoComplete="email" required />
        <Field
          id="password"
          label={auth.password}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
        />
        <ConsentCheckbox lang={lang} copy={legal} />
        <SubmitButton className="mt-2 h-10">{auth.signupButton}</SubmitButton>
        <p className="text-center text-sm text-muted-foreground">
          {auth.haveAccount}{" "}
          <Link href={withNext(`/${lang}/login`, next)} className="font-medium text-primary hover:underline">
            {auth.goLogin}
          </Link>
        </p>
      </form>
    </div>
  );
}

type PasswordCopy = { auth: Dictionary["auth"]; password: Dictionary["password"] };

export function ForgotPasswordForm({ lang, copy }: { lang: Locale; copy: PasswordCopy }) {
  const [state, action] = useActionState(requestPasswordReset, initialActionState);
  useActionToast(state.status === "error" ? state : initialActionState);

  const back = (
    <Link href={`/${lang}/login`} className="py-0.5 text-center text-sm font-medium text-primary hover:underline">
      {copy.password.backToLogin}
    </Link>
  );

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border bg-primary/5 p-4 text-sm text-pretty" role="status">
          {state.message}
        </div>
        {back}
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <Field id="email" label={copy.auth.email} type="email" autoComplete="email" required />
      <SubmitButton className="mt-2 h-10">{copy.password.sendLink}</SubmitButton>
      {back}
    </form>
  );
}

export function ResetPasswordForm({ lang, copy }: { lang: Locale; copy: PasswordCopy }) {
  const [state, action] = useActionState(resetPassword, initialActionState);
  useActionToast(state);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <div className="flex flex-col gap-1.5">
        <Field
          id="password"
          label={copy.password.new}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
        />
        <p className="text-xs text-muted-foreground">{copy.password.hint}</p>
      </div>
      <Field
        id="confirm"
        label={copy.password.confirm}
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        maxLength={72}
      />
      <SubmitButton className="mt-2 h-10">{copy.password.save}</SubmitButton>
    </form>
  );
}
