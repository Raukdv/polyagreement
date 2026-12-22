import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/i18n/server";

export default async function ForgotPasswordPage() {
  const { lang, dict } = await getI18n();

  return (
    <Card className="rounded-2xl shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">{dict.password.forgotTitle}</CardTitle>
        <CardDescription>{dict.password.forgotSubtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        <ForgotPasswordForm lang={lang} copy={{ auth: dict.auth, password: dict.password }} />
      </CardContent>
    </Card>
  );
}
