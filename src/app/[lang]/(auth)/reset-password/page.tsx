import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getI18n } from "@/i18n/server";
import { getSession, hasRecentEmailLinkLogin } from "@/lib/dal";
import { cn } from "@/lib/utils";

/** Landing page of the recovery email link (via /auth/callback). */
export default async function ResetPasswordPage() {
  const { lang, dict } = await getI18n();

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">{dict.password.resetTitle}</CardTitle>
        <CardDescription>{dict.password.resetSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted" />}>
          <ResetPassword lang={lang} dict={dict} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function ResetPassword({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { userId } = await getSession();
  const allowed = userId !== null && (await hasRecentEmailLinkLogin());

  if (!allowed) {
    return (
      <div className="flex flex-col gap-4">
        <p className="flex gap-2 rounded-xl border border-rb-yellow-200 bg-rb-yellow-50 p-4 text-sm text-pretty text-rb-yellow-800" role="alert">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {dict.password.invalidLink}
        </p>
        <Link href={`/${lang}/forgot-password`} className={cn(buttonVariants(), "h-10")}>
          {dict.password.requestNew}
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm lang={lang} copy={{ auth: dict.auth, password: dict.password }} />;
}
