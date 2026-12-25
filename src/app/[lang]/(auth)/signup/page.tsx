import { Suspense } from "react";
import { SignupForm } from "@/components/auth/auth-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/i18n/server";

export default async function SignupPage() {
  const {
    lang,
    dict: { auth, legal },
  } = await getI18n();

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">{auth.signupTitle}</CardTitle>
        <CardDescription>{auth.signupSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* useSearchParams reads the URL at request time (invitation links). */}
        <Suspense>
          <SignupForm lang={lang} auth={auth} legal={legal} />
        </Suspense>
      </CardContent>
    </Card>
  );
}
