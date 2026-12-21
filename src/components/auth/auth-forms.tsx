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
import { login, signup } from "@/lib/actions/auth";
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

export function LoginForm({ lang, auth }: Props) {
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
      <Field id="password" label={auth.password} type="password" autoComplete="current-password" required />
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
