"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionToast } from "@/hooks/use-action-toast";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { login, requestPasswordReset, resetPassword, signup } from "@/lib/actions/auth";
import { initialActionState } from "@/lib/types";

type Props = { lang: Locale; auth: Dictionary["auth"] };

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
  const callbackError = searchParams.get("error") === "callback";
  useEffect(() => {
    if (callbackError) toast.error(auth.callbackError);
  }, [callbackError, auth.callbackError]);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <Field id="email" label={auth.email} type="email" autoComplete="email" required />
      <div className="flex flex-col gap-1.5">
        <Field id="password" label={auth.password} type="password" autoComplete="current-password" required />
        <Link
          href={`/${lang}/forgot-password`}
          className="w-fit self-end text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          {forgotLabel}
        </Link>
      </div>
      <SubmitButton className="mt-2 h-10">{auth.loginButton}</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {auth.noAccount}{" "}
        <Link href={`/${lang}/signup`} className="font-medium text-primary hover:underline">
          {auth.goSignup}
        </Link>
      </p>
    </form>
  );
}

export function SignupForm({ lang, auth }: Props) {
  const [state, action] = useActionState(signup, initialActionState);
  useActionToast(state);

  if (state.status === "success") {
    return (
      <div className="rounded-xl border bg-primary/5 p-4 text-sm text-pretty" role="status">
        {state.message}
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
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
      <SubmitButton className="mt-2 h-10">{auth.signupButton}</SubmitButton>
      <p className="text-center text-sm text-muted-foreground">
        {auth.haveAccount}{" "}
        <Link href={`/${lang}/login`} className="font-medium text-primary hover:underline">
          {auth.goLogin}
        </Link>
      </p>
    </form>
  );
}

type PasswordCopy = { auth: Dictionary["auth"]; password: Dictionary["password"] };

export function ForgotPasswordForm({ lang, copy }: { lang: Locale; copy: PasswordCopy }) {
  const [state, action] = useActionState(requestPasswordReset, initialActionState);
  useActionToast(state.status === "error" ? state : initialActionState);

  const back = (
    <Link href={`/${lang}/login`} className="text-center text-sm font-medium text-primary hover:underline">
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
