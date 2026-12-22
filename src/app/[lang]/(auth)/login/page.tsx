import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/i18n/server";

export default async function LoginPage() {
  const {
    lang,
    dict: { auth, password },
  } = await getI18n();

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">{auth.loginTitle}</CardTitle>
        <CardDescription>{auth.loginSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* useSearchParams reads the URL at request time. */}
        <Suspense>
          <LoginForm lang={lang} auth={auth} forgotLabel={password.forgotLink} />
        </Suspense>
      </CardContent>
    </Card>
  );
}
