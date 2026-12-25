import { Check } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ConsentForm } from "@/components/legal/consent-form";
import { DeleteAccount } from "@/components/profile/delete-account";
import { PublicHeader } from "@/components/public-header";
import { SubmitButton } from "@/components/submit-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getI18n } from "@/i18n/server";
import { logout } from "@/lib/actions/auth";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: `${dict.legal.consentMetaTitle} · ${dict.common.appName}`, robots: { index: false, follow: false } };
}

/**
 * Asked once to people signed in who have not accepted the current terms and
 * privacy policy (Google sign-ups, accounts from before, a new version of the
 * texts). Signed-out visitors are sent to log in by the proxy.
 */
export default async function ConsentPage() {
  const { lang, dict } = await getI18n();
  const { legal } = dict;

  return (
    <>
      <PublicHeader lang={lang} dict={dict} />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 pt-6 pb-16 sm:pt-12">
        <Card className="rounded-2xl shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{legal.consentTitle}</CardTitle>
            <CardDescription>{legal.consentIntro}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <ul className="flex flex-col gap-2 text-sm text-pretty">
              {legal.consentPoints.map((point) => (
                <li key={point} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {point}
                </li>
              ))}
            </ul>
            {/* useSearchParams reads `next` at request time. */}
            <Suspense>
              <ConsentForm lang={lang} copy={legal} />
            </Suspense>
          </CardContent>
        </Card>

        <section className="flex flex-col gap-3" aria-labelledby="consent-decline">
          <div>
            <h2 id="consent-decline" className="text-sm font-medium">
              {legal.declineTitle}
            </h2>
            <p className="text-sm text-muted-foreground">{legal.declineHint}</p>
          </div>
          <form action={logout}>
            <input type="hidden" name="lang" value={lang} />
            <SubmitButton variant="outline">{dict.auth.logout}</SubmitButton>
          </form>
          <DeleteAccount lang={lang} copy={dict.profile.deleteAccount} cancelLabel={dict.common.cancel} />
        </section>
      </main>
    </>
  );
}
